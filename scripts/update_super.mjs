import fs from 'node:fs';import {superPick} from './super_ai.mjs';import {settle} from './score_model.mjs';import {dateAt} from './forecast.mjs';
const path='ai_super_history.json',rows=JSON.parse(fs.readFileSync('draws.json')),h=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{records:[]};if(!Array.isArray(h.records))throw Error('戰績格式錯誤');const tw=()=>new Date(Date.now()+28800000).toISOString(),today=tw().slice(0,10),lookup=new Map(rows.map(r=>[r.date,r.nums]));
const target=dateAt(rows,1),cutoffMs=Date.parse(target+'T20:00:00+08:00');
const canSave=()=>process.env.PREDICT==='1'&&process.env.DRAW_OK==='1'&&target>=tw().slice(0,10)&&Date.now()<cutoffMs&&!lookup.has(target)&&!h.records.some(r=>r.target===target);
if(canSave()){const p=superPick(rows);if(p.target===target&&p.source===rows.at(-1).date&&canSave()){h.records.push({...p,savedAt:new Date().toISOString(),model:'AI3.0'});console.log('Saved AI 3.0 prediction:',target);}else console.log('AI 3.0 prediction skipped: cutoff reached or inconsistent target');}
console.log('Next AI 3.0 prediction:',target,h.records.some(r=>r.target===target)?'saved':'not saved');
function tailPickFor(rows,target){
 const day=new Date(target+'T12:00:00Z').getUTCDay();
 const all=Array(10).fill(0),same=all.slice();
 let total=0,samples=0;
 for(const r of rows){
  if(r.date>=target)continue;
  const match=new Date(r.date+'T12:00:00Z').getUTCDay()===day;
  total++;if(match)samples++;
  for(const t of new Set(r.nums.map(x=>x%10))){all[t]++;if(match)same[t]++;}
 }
 if(!samples||!total)return null;
 const rank=all.map((n,t)=>({t,score:55*same[t]*total+45*n*samples}))
  .sort((a,b)=>b.score-a.score||same[b.t]-same[a.t]||a.t-b.t);
 return {target,source:rows.at(-1).date,chosen:rank.slice(0,5).map(x=>x.t).sort((a,b)=>a-b),samples,total,model:'tails-55-45-v1'};
}
// Separate ledger in the JSON already committed by update-539.yml.
h.tailRecords??=[];
if(!Array.isArray(h.tailRecords))throw Error('尾數紀錄格式錯誤');
if(process.env.DRAW_OK==='1'){
 const tailReady=()=>process.env.PREDICT==='1'&&Date.now()<cutoffMs&&!lookup.has(target)&&!h.tailRecords.some(r=>r.target===target);
 if(tailReady()){
  const pick=tailPickFor(rows,target);
  const stamp=Date.now();
  if(pick&&stamp<cutoffMs&&tailReady())h.tailRecords.push({...pick,savedAt:new Date(stamp).toISOString()});
 }
 for(const r of h.tailRecords){
  const nums=lookup.get(r.target);
  if(!nums)continue;
  r.actual=[...new Set(nums.map(n=>n%10))].sort((a,b)=>a-b);
  r.hits=r.chosen.filter(t=>r.actual.includes(t)).length;
 }
}
console.log('Next tail prediction:',target,h.tailRecords.some(r=>r.target===target)?'saved':'not saved');
function activeRank(rows,kind,max){
 const positions=new Map(),keys=ns=>kind==='double'?ns.flatMap((a,j)=>ns.slice(j+1).map(b=>Math.min(a,b)+','+Math.max(a,b))):ns.map(String);
 for(let i=0;i<rows.length;i++)for(const k of keys(rows[i].nums)){if(!positions.has(k))positions.set(k,[]);positions.get(k).push(i);}
 const rules=[];
 for(let k=1;k<=Math.min(max,rows.length-1);k++){
 const triggers=keys(rows[rows.length-k].nums).sort((a,b)=>positions.get(a)[0]-positions.get(b)[0]);
 for(const key of triggers){const a=Number(key),h=new Uint32Array(40);let d=0;
 for(const i of positions.get(key)){if(i+k>=rows.length)break;d++;for(const b of rows[i+k].nums)h[b]++;}
 if(d<10)continue;
 for(let b=1;b<=39;b++){if((kind==='add'&&b===a)||(kind==='cycle'&&b!==a))continue;if(h[b]/d>=.15)rules.push({b,p:h[b]/d,d});}
 }}
 rules.sort((a,b)=>b.p-a.p||b.d-a.d);
 return [...new Set(rules.map(r=>r.b))].slice(0,5);
}
function methodPicks(rows,target,only){
 const out={},want=k=>!only||k===only;
 const nums=()=>Array.from({length:39},(_,i)=>i+1);
 const day=new Date(target+'T12:00:00Z').getUTCDay();
 const weekday=r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day;
 const since=m=>{
  const d=new Date(rows.at(-1).date+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-m);
  const start=d.toISOString().slice(0,10);
  return rows.filter(r=>r.date>=start&&weekday(r));
 };
 const freq=h=>{const a=Array(40).fill(0);for(const r of h)for(const n of r.nums)a[n]++;return a;};
 if(want('weekday')){
  const c=freq(since(1));
  out.weekday=nums().filter(n=>c[n]).sort((a,b)=>c[b]-c[a]||a-b).slice(0,5);
 }
 if(want('heat')){
  const a=since(3),b=since(12),x=freq(a),y=freq(b);
  const change=n=>100*(x[n]/a.length-y[n]/b.length);
  out.heat=a.length&&b.length?nums().sort((n,m)=>change(m)-change(n)||n-m).slice(0,5):[];
 }
 if(want('skewer')){
  const pairs=new Map();
  for(const r of rows.slice(-626)){
   const ns=r.nums.slice().sort((a,b)=>a-b);
   for(let i=0;i<ns.length;i++)for(const b of ns.slice(i+1)){
    const key=ns[i]*40+b;pairs.set(key,(pairs.get(key)||0)+1);
   }
  }
  const best=[...pairs].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  out.skewer=[...new Set(best.flatMap(([k])=>[Math.floor(k/40),k%40]))].slice(0,5);
 }
 if(want('chase')){
  const cr=rows.slice(-626),prior=cr.slice(0,-1),base=freq(prior).map(v=>v/prior.length),events=[];
  for(let lag=1;lag<=Math.min(10,cr.length);lag++)for(const trigger of cr.at(-lag).nums){
   const c=Array(40).fill(0);let d=0;
   for(let i=0;i+lag<prior.length;i++)if(prior[i].nums.includes(trigger)){d++;for(const n of prior[i+lag].nums)c[n]++;}
   if(d>=20)events.push({d,c});
  }
  out.chase=nums().filter(n=>events.some(e=>e.c[n]/e.d>=.15)).map(n=>({n,s:events.reduce((s,e)=>s+((e.c[n]+30*base[n])/(e.d+30)-base[n]),0)/events.length})).sort((a,b)=>b.s-a.s||a.n-b.n).slice(0,5).map(r=>r.n);
 }
 for(const k of ['add','double','cycle'])if(want(k))out[k]=activeRank(rows,k,k==='cycle'?100:10);
 if(want('gap')){
  const last=Array(40).fill(-1);
  rows.forEach((r,i)=>{for(const n of r.nums)last[n]=i;});
  out.gap=nums().sort((a,b)=>last[a]-last[b]||a-b).slice(0,5);
 }
 if(want('tails')){
  const hits=new Map();
  for(const r of rows)if(weekday(r)){
   const t=[...new Set(r.nums.map(n=>n%10))].sort().join('');
   if(t.length===5)hits.set(t,(hits.get(t)||0)+1);
  }
  const first=[...hits].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  out.tails=first?Array.from(first[0],Number):[];
 }
 return out;
}
h.sectionRecords??=[];
if(!Array.isArray(h.sectionRecords))throw Error('項目戰績格式錯誤');
if(process.env.DRAW_OK==='1'){
 const canFreeze=()=>process.env.PREDICT==='1'&&Date.now()<cutoffMs&&!lookup.has(target)&&!h.sectionRecords.some(r=>r.target===target);
 if(canFreeze()){
  const picks=methodPicks(rows,target);
  for(const [k,chosen] of Object.entries(picks))if(chosen.length!==5||new Set(chosen).size!==5)delete picks[k];
  const stamp=Date.now();
  if(stamp<cutoffMs&&canFreeze()&&Object.keys(picks).length){
   h.sectionRecords.push({target,source:rows.at(-1).date,savedAt:new Date(stamp).toISOString(),picks});
  }
 }
 for(const r of h.sectionRecords){
  const a=lookup.get(r.target);
  if(!a)continue;
  r.actual=a;r.results={};
  for(const [k,chosen] of Object.entries(r.picks)){
   if(k==='tails'){const actual=new Set(a.map(n=>n%10));r.results[k]={hits:chosen.filter(n=>actual.has(n)).length};}
   else{const {hits,score}=settle(chosen,a);r.results[k]={hits,score};}
  }
 }
}
console.log('Section predictions:',target,Object.keys(h.sectionRecords.find(r=>r.target===target)?.picks||{}).join(',')||'not saved');
for(const r of h.records){const a=lookup.get(r.target);if(a){r.actual=a;Object.assign(r,settle(r.chosen,a,r.car));}}h.records.sort((a,b)=>a.target.localeCompare(b.target));fs.writeFileSync(path+'.tmp',JSON.stringify(h,null,2)+'\n');fs.renameSync(path+'.tmp',path);
