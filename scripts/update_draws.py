#!/usr/bin/env python3
"""Safely append validated official Daily539 draws to existing draws.json."""
import datetime as dt
import json
import pathlib
import sys
import os
import urllib.error
import urllib.parse
import urllib.request


ROOT = pathlib.Path(__file__).resolve().parents[1]
PATH = ROOT / 'draws.json'
API = 'https://api.taiwanlottery.com/TLCAPIWeB/Lottery/Daily539Result'
TZ = dt.timezone(dt.timedelta(hours=8))


def validate(row):
    if not isinstance(row, dict):
        return False
    try:
        date = dt.date.fromisoformat(row['date'])
        nums = row['nums']
        issue = row['issue']
    except (KeyError, TypeError, ValueError):
        return False
    return (dt.date(2007, 1, 1) <= date <= dt.datetime.now(TZ).date()
            and isinstance(nums, list) and len(nums) == 5
            and all(type(n) is int and 1 <= n <= 39 for n in nums)
            and len(set(nums)) == 5
            and isinstance(issue, str) and (issue == '' or (issue.isdigit() and len(issue) in (8, 9))))


def month_shift(y, m, offset):
    n = y * 12 + (m - 1) + offset
    return f'{n // 12:04d}-{n % 12 + 1:02d}'


def fetch_month(month):
    url = API + '?' + urllib.parse.urlencode({'month': month, 'pageSize': 80})
    # Use the standard Python HTTP client identification and JSON negotiation.
    req = urllib.request.Request(url, headers={'Accept': 'application/json'})
    print(f'讀取官方資料：{month}', flush=True)
    try:
        with urllib.request.urlopen(req, timeout=25) as response:
            payload = json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f'官方 API {month}：HTTP {exc.code} {exc.reason}；保留原有資料，不繼續請求') from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f'官方 API {month} 連線失敗：{exc.reason}') from exc
    if not isinstance(payload, dict) or payload.get('rtCode') not in (0, '0'):
        raise ValueError(f'官方 API {month} 未回傳成功狀態')
    rows = payload.get('content', {}).get('daily539Res')
    if not isinstance(rows, list):
        raise ValueError(f'官方回傳格式不符合預期：{month}')
    print(f'官方資料 {month}：取得 {len(rows)} 期', flush=True)
    return rows


def parse(item):
    if not isinstance(item, dict):
        return None
    date = str(item.get('lotteryDate', ''))[:10]
    issue = str(item.get('period', ''))
    raw = item.get('drawNumberAppear')
    if not isinstance(raw, list):
        return None
    try:
        if any(type(n) is not int and not (isinstance(n,str) and n.isdigit()) for n in raw): return None
        nums = sorted(int(n) for n in raw)
    except (TypeError, ValueError):
        return None
    row = {'date': date, 'issue': issue, 'nums': nums}
    return row if validate(row) and row['issue'] != '' else None


def expected(now):
    d=now.date()
    if now.hour<20 or (now.hour==20 and now.minute<31): d-=dt.timedelta(days=1)
    while d.weekday()==6: d-=dt.timedelta(days=1)
    return d.isoformat()

def merge(existing,incoming):
    by_date={r['date']:dict(r) for r in existing}; by_issue={r['issue']:r['date'] for r in existing if r['issue']}
    for r in sorted(incoming,key=lambda r:r['date']):
        if not validate(r) or not r['issue']: raise ValueError('Invalid incoming row')
        d,i=r['date'],r['issue']; old=by_date.get(d)
        if i in by_issue and by_issue[i]!=d: raise ValueError('Issue conflict '+i)
        if old and (sorted(old['nums'])!=r['nums'] or old['issue'] not in ('',i)): raise ValueError('Existing data conflict '+d)
        if not old: by_date[d]=r
        elif not old['issue']: old['issue']=i
        by_issue[i]=d
    combined=sorted(by_date.values(),key=lambda r:r['date'])
    # Never append beyond an unfilled issue gap, including at the year boundary.
    for a,b in zip(combined,combined[1:]):
        if b['date']<=existing[-1]['date']: continue
        x,y=a['issue'],b['issue']
        if not x or not y or (x[:-6]==y[:-6] and int(y)!=int(x)+1) or (x[:-6]!=y[:-6] and int(y[-6:])!=1): raise ValueError('Unfilled issue gap '+b['date'])
    return combined

def main():
    existing=json.loads(PATH.read_text(encoding='utf-8-sig'))
    if not isinstance(existing,list) or len(existing)<6000 or not all(validate(r) for r in existing): raise ValueError('Invalid local history')
    dates=[r['date'] for r in existing]; issues=[r['issue'] for r in existing if r['issue']]
    if dates!=sorted(set(dates)) or len(issues)!=len(set(issues)): raise ValueError('Duplicate or unordered history')
    now=dt.datetime.now(TZ); target=expected(now)
    # Fetch official months from the last saved draw through the expected draw.
    start=dt.date.fromisoformat(dates[-1]); end=dt.date.fromisoformat(target)
    months=(end.year-start.year)*12+end.month-start.month
    incoming=[]
    for offset in range(max(0,months)+1):
        month=month_shift(start.year,start.month,offset)
        parsed=[parse(r) for r in fetch_month(month)]
        if any(r is None or r['date'][:7]!=month for r in parsed): raise ValueError('Invalid official response '+month)
        incoming.extend(parsed)
    if not incoming or max(r['date'] for r in incoming)<target: raise ValueError('Official draw not yet available: '+target)
    combined=merge(existing,incoming)
    if combined[-1]['date']<target: raise ValueError('Missing official draw '+target)
    source='official'
    if combined!=existing:
        temp=PATH.with_suffix('.json.tmp'); temp.write_text(json.dumps(combined,ensure_ascii=False,separators=(',',':')),encoding='utf-8'); temp.replace(PATH)
    print('Official observed at:',dt.datetime.now(TZ).isoformat(),flush=True)
    print('Verified source:',source,'Added:',len(combined)-len(existing),'Latest:',combined[-1]['date'])
    pathlib.Path(os.environ.get('RUNNER_TEMP','/tmp'),'539-source.txt').write_text(source)

if __name__=='__main__':
    try: main()
    except Exception as exc:
        print('更新失敗：',exc,file=sys.stderr); sys.exit(1)
