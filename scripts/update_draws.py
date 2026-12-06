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
from cross_sources import gemini_latest, parse_history, compare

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
        nums = sorted(int(n) for n in raw)
    except (TypeError, ValueError):
        return None
    row = {'date': date, 'issue': issue, 'nums': nums}
    return row if validate(row) and row['issue'] != '' else None


# These five rows were checked against the user's official API screenshot and cross-site log.
VERIFIED = {f'2026-12-{i:02}': {'date':f'2026-12-{i:02}', 'issue':str(115000289+i), 'nums':n} for i,n in enumerate([[12,13,16,28,35],[17,19,30,38,39],[20,22,27,33,39],[8,9,26,32,38],[1,17,18,22,39]],1)}

def history_rows():
    req=urllib.request.Request('https://miao-cai.com/jcai-539/history',headers={'User-Agent':'Zhaixingguai539-validation/1.0','Accept':'text/html'})
    with urllib.request.urlopen(req,timeout=30) as r:
        raw=r.read(4_000_001); enc=r.headers.get_content_charset() or 'utf-8'
    if len(raw)>4_000_000: raise ValueError('History page too large')
    return parse_history(raw.decode(enc))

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
    # Fetch second source first. If it has no new draw, avoid spending AI quota.
    history=history_rows(); latest=max(history)
    if latest<target: raise ValueError('Second source not yet updated: '+latest+' expected '+target)
    for d,item in history.items():
        if d in VERIFIED and (item['issue']!=VERIFIED[d]['issue'] or item['numbers']!=VERIFIED[d]['nums']): raise ValueError('Historical verification conflict '+d)
    # Check overlap with local data before accepting any additions.
    local={r['date']:r for r in existing}
    for d,item in history.items():
        if d in local and (sorted(local[d]['nums'])!=item['numbers'] or local[d]['issue'] not in ('',item['issue'])): raise ValueError('Second source conflicts with local '+d)
    incoming=list(VERIFIED.values()); source='verified-history'
    if latest>dates[-1] and latest not in VERIFIED:
        try:
            official=[]
            for month in sorted({d[:7] for d in history if d>dates[-1]}):
                official.extend(fetch_month(month))
        except RuntimeError as exc:
            print('Official unavailable:',exc)
            item=gemini_latest(); compare(item,history)
            incoming.append({'date':item['date'],'issue':item['issue'],'nums':item['numbers']}); source='ctbc-gemini+history'
        else:
            parsed=[parse(r) for r in official]
            if not parsed or any(r is None for r in parsed): raise ValueError('Invalid official response')
            for r in parsed:
                d=r['date']
                if d in history:
                    item=history[d]
                    if r['issue']!=item['issue'] or r['nums']!=item['numbers']: raise ValueError('Official vs history mismatch '+d)
                    incoming.append(r)
            if not any(r['date']==latest for r in incoming): raise ValueError('Official latest not cross-verified')
            source='official+history'
    elif latest<=dates[-1]: source='existing+history'
    combined=merge(existing,incoming)
    if combined[-1]['date']<target or combined[-1]['date']<latest: raise ValueError('Still missing verified draws')
    if combined!=existing:
        temp=PATH.with_suffix('.json.tmp'); temp.write_text(json.dumps(combined,ensure_ascii=False,separators=(',',':')),encoding='utf-8'); temp.replace(PATH)
    print('Verified source:',source,'Added:',len(combined)-len(existing),'Latest:',combined[-1]['date'])
    pathlib.Path(os.environ.get('RUNNER_TEMP','/tmp'),'539-source.txt').write_text(source)

if __name__=='__main__':
    try: main()
    except Exception as exc:
        print('更新失敗：',exc,file=sys.stderr); sys.exit(1)
