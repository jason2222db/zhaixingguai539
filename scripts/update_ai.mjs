import fs from 'node:fs';
import {scorePick,settle} from './score_model.mjs';
import {aiPick,scan,signals,dateAt} from './forecast.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,v)=>{fs.writeFileSync(p+'.tmp',JSON.stringify(v,null,2)+'\n');fs.renameSync(p+'.tmp',p)};
const rows=read('draws.json'), history=read('ai_history.json');
const now=new Date(), tw=new Date(+now+8*3600000).toISOString(), today=tw.slice(0,10), time=tw.slice(11,16);
const p=aiPick(rows), lookup=new Map(rows.map(r=>[r.date,r.nums]));
// Freeze only the next unplayed draw, using verified history and its own cutoff.
const target=p.target, cutoffMs=Date.parse(target+'T20:00:00+08:00');
const canSave=()=>process.env.PREDICT==='1'&&process.env.DRAW_OK==='1'&&target>=new Date(Date.now()+8*3600000).toISOString().slice(0,10)&&Date.now()<cutoffMs&&!lookup.has(target)&&!history.records.some(r=>r.target===target);
if(canSave()){
 const scored=scorePick(rows);
 const snapshots={};
 for(const [kind,max] of [['add',100],['double',10],['cycle',100]]){
  const rules=scan(rows,kind,max).filter(r=>r.d>=10&&r.p>=.15).sort((a,b)=>b.p-a.p||b.d-a.d);
  snapshots[kind]=[1,2,3].slice(0,kind==='double'?1:3).map(k=>({target:dateAt(rows,k),rules:signals(rows,rules,k).filter((r,i,a)=>a.findIndex(x=>x.b===r.b)===i).slice(0,5)}));
 }
 const weekday=new Date(target+'T12:00:00Z').getUTCDay();const cutoff=new Date(rows.at(-1).date+'T12:00:00Z');cutoff.setUTCMonth(cutoff.getUTCMonth()-1);const wr=rows.filter(r=>r.date>=cutoff.toISOString().slice(0,10)&&new Date(r.date+'T12:00:00Z').getUTCDay()===weekday);
 snapshots.weekday=Array.from({length:39},(_,i)=>({n:i+1,c:wr.filter(r=>r.nums.includes(i+1)).length})).filter(r=>r.c).sort((a,b)=>b.c-a.c||a.n-b.n).slice(0,5).map(r=>r.n);
 const cr=rows.slice(-626), prior=cr.slice(0,-1), baseline=Array.from({length:40},(_,n)=>prior.filter(r=>r.nums.includes(n)).length/prior.length), events=[];
 for(let lag=1;lag<=10;lag++)for(const a of cr.at(-lag).nums){let d=0,c=Array(40).fill(0);for(let i=0;i+lag<prior.length;i++)if(prior[i].nums.includes(a)){d++;for(const n of prior[i+lag].nums)c[n]++;}if(d>=20)events.push({d,c});}
 snapshots.chase=Array.from({length:39},(_,i)=>i+1).filter(n=>events.some(e=>e.c[n]/e.d>=.15)).map(n=>({n,s:events.reduce((s,e)=>s+(e.c[n]+30*baseline[n])/(e.d+30)-baseline[n],0)/events.length})).sort((a,b)=>b.s-a.s||a.n-b.n).slice(0,5).map(r=>r.n);
 if(scored.target===target&&scored.source===rows.at(-1).date&&canSave()){history.records.push({...scored,savedAt:new Date().toISOString(),model:'AI2.3-score',snapshots});console.log('Saved prediction:',target);}else console.log('Prediction skipped: cutoff reached or inconsistent target');
}
for(const r of history.records){const a=lookup.get(r.target);if(a && !r.actual){r.actual=a;Object.assign(r,settle(r.chosen,a,r.car));console.log("Settled:",r.target);}}
console.log("Next prediction:",target,history.records.some(r=>r.target===target)?"saved":"not saved", "Taipei time:",time);
history.records.sort((a,b)=>a.target.localeCompare(b.target));write('ai_history.json',history);
{
 const gaps=[];for(let i=1;i<rows.length;i++){const a=rows[i-1].issue,b=rows[i].issue;if(a&&b&&a.length===b.length&&a.slice(0,-6)===b.slice(0,-6)&&Number(b)-Number(a)>1)gaps.push([rows[i-1].date,rows[i].date]);}
 const missing=rows.filter(r=>r.date>=history.startedOn&&!history.records.some(p=>p.target===r.date)).map(r=>r.date);
 const expected=new Date(today+'T12:00:00Z');if(time<'20:31')expected.setUTCDate(expected.getUTCDate()-1);while(expected.getUTCDay()===0)expected.setUTCDate(expected.getUTCDate()-1);const expectedDate=expected.toISOString().slice(0,10);
 console.log("Missing predictions:",missing.join(", ")||"none");
 const previous=read('sync_status.json');const observed=previous.officialObserved||{};if(process.env.DRAW_OK==='1'&&!observed[rows.at(-1).date])observed[rows.at(-1).date]=now.toISOString();
 write('sync_status.json',{checkedAt:now.toISOString(),auditAt:process.env.AUDIT==='1'?now.toISOString():previous.auditAt||null,officialObserved:observed,latest:rows.at(-1).date,count:rows.length,officialOK:false,verifiedOK:process.env.DRAW_OK==='1',source:process.env.DRAW_SOURCE||'failed',expectedDate,issueGaps:gaps,missingPredictions:missing,ok:process.env.DRAW_OK==='1'&&rows.at(-1).date>=expectedDate&&!gaps.length&&!missing.length});
}
