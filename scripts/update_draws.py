#!/usr/bin/env python3
"""Safely append validated Pilio Daily539 draws to existing draws.json."""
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
API = 'https://www.pilio.idv.tw/lto539/list.asp'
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


def fetch_history():
    from html.parser import HTMLParser
    import re
    class Cells(HTMLParser):
        def __init__(self): super().__init__(); self.rows=[]; self.row=None; self.cell=None
        def handle_starttag(self, tag, attrs):
            if tag=='tr': self.row=[]
            elif tag=='td' and self.row is not None: self.cell=[]
        def handle_data(self, data):
            if self.cell is not None: self.cell.append(data)
        def handle_endtag(self, tag):
            if tag=='td' and self.cell is not None:
                if self.row is not None: self.row.append(' '.join(self.cell))
                self.cell=None
            elif tag=='tr' and self.row is not None: self.rows.append(self.row); self.row=None; self.cell=None
    req=urllib.request.Request(API,headers={'User-Agent':'Zhaixingguai539/2.4','Accept':'text/html'})
    with urllib.request.urlopen(req,timeout=25) as response:
        raw=response.read(2000001); charset=response.headers.get_content_charset()
    if len(raw)>2000000: raise ValueError('Page too large')
    for enc in [charset,'utf-8-sig','cp950','big5']:
        if not enc: continue
        try: html=raw.decode(enc); break
        except (UnicodeError,LookupError): continue
    else: raise ValueError('Cannot decode Pilio')
    return parse_history(html,Cells,re)

def parse_history(html,Cells,re):
    p=Cells(); p.feed(html); out={}
    for row in p.rows:
        for a,b in zip(row,row[1:]):
            m=re.fullmatch(r'\s*(\d{1,2})/(\d{1,2})\s*(\d{2})\s*\([一二三四五六日]\)\s*',a)
            if not m: continue
            if not re.fullmatch(r'\s*\d{1,2}(?:\s*[,，]\s*\d{1,2}){4}\s*',b): continue
            month,day,year=map(int,m.groups()); date=dt.date(2000+year,month,day).isoformat(); nums=sorted(map(int,re.findall(r'\d+',b)))
            item={'date':date,'issue':'','nums':nums}
            if not validate(item): raise ValueError('Invalid Pilio row '+date)
            if date in out and out[date]!=item: raise ValueError('Conflicting Pilio row '+date)
            out[date]=item
    if not out: raise ValueError('No Pilio history rows found')
    return out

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
    found=fetch_history()
    if max(found)<target: raise ValueError('Pilio draw not yet available: '+target)
    # Verify overlap and require every scheduled draw since last saved date.
    overlap=[r for r in existing if r['date'] in found]
    if not overlap or any(sorted(r['nums'])!=found[r['date']]['nums'] for r in overlap): raise ValueError('Pilio overlap missing or conflicting')
    combined=list(existing); day=dt.date.fromisoformat(dates[-1]); end=dt.date.fromisoformat(max(found))
    while day<end:
        day+=dt.timedelta(days=1)
        if day.weekday()==6 and day.isoformat() not in found: continue
        if day.isoformat() not in found: raise ValueError('Missing draw '+day.isoformat())
        # Pilio does not publish issue numbers on this page; leave blank, never invent.
        combined.append(found[day.isoformat()])
    source='pilio'
    if combined!=existing:
        temp=PATH.with_suffix('.json.tmp'); temp.write_text(json.dumps(combined,ensure_ascii=False,separators=(',',':')),encoding='utf-8'); temp.replace(PATH)
    print('Pilio observed at:',dt.datetime.now(TZ).isoformat(),flush=True)
    print('Verified source:',source,'Added:',len(combined)-len(existing),'Latest:',combined[-1]['date'])
    pathlib.Path(os.environ.get('RUNNER_TEMP','/tmp'),'539-source.txt').write_text(source)

if __name__=='__main__':
    try: main()
    except Exception as exc:
        print('更新失敗：',exc,file=sys.stderr); sys.exit(1)
