
function aiPick(rows){
 const base=5/39; const latest=rows.at(-1); if(!latest)return null;
 const date=new Date(latest.date+'T12:00:00Z'); do{date.setUTCDate(date.getUTCDate()+1)}while(date.getUTCDay()===0); const target=date.toISOString().slice(0,10),day=date.getUTCDay();
 const recent=rows.slice(-78),year=rows.slice(-313),week=year.filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day),short=recent.filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day);
 const rate=(rs,n)=>(rs.filter(r=>r.nums.includes(n)).length+20*base)/(rs.length+20);
 const hist=rows.slice(-626), scores=[];
 for(let n=1;n<=39;n++){
 let hits=0,den=0,repeat=0,repeatDen=0;
 for(let i=1;i<hist.length;i++){const prev=hist[i-1].nums,cur=hist[i].nums;for(const a of latest.nums)if(prev.includes(a)){den++;if(cur.includes(n))hits++;}if(prev.includes(n)){repeatDen++;if(cur.includes(n))repeat++;}}
 const chase=(hits+40*base)/(den+40),streak=(repeat+20*base)/(repeatDen+20);
 const score=.35*rate(recent,n)+.25*rate(week,n)+.15*(base+rate(short,n)-rate(week,n))+.20*chase+.05*(latest.nums.includes(n)?streak:base);
 scores.push({n,score}); }
 const pairs=new Map();for(const r of year)for(const a of r.nums)for(const b of r.nums)if(a<b){const k=a*40+b;pairs.set(k,(pairs.get(k)||0)+1);}
 const chosen=[];while(chosen.length<5){const ranked=scores.filter(r=>!chosen.includes(r.n)).map(r=>({...r,total:r.score+(chosen.length? .015*chosen.reduce((s,a)=>s+(pairs.get(Math.min(a,r.n)*40+Math.max(a,r.n))||0)/Math.max(1,year.length),0)/chosen.length:0)})).sort((a,b)=>b.total-a.total||a.n-b.n);chosen.push(ranked[0].n);}
 return {target,source:latest.date,chosen:chosen.sort((a,b)=>a-b)};
}


const base=5/39, N=()=>Array.from({length:39},(_,i)=>i+1), pct=x=>(100*x).toFixed(2)+'%';
function range(rows,m){if(m==='all')return rows;const d=new Date(rows.at(-1).date+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-Number(m));return rows.filter(r=>r.date>=d.toISOString().slice(0,10));}
function scan(rows,kind,max=100,selected=0){const out=[];for(let k=1;k<=Math.min(max,rows.length-1);k++){const map=new Map();for(let i=0;i+k<rows.length;i++){const ns=rows[i].nums, dest=rows[i+k];let keys=kind==='double'?ns.flatMap((a,j)=>ns.slice(j+1).map(b=>[Math.min(a,b),Math.max(a,b)])):ns.map(a=>[a]);for(const a of keys){if(selected&&!a.includes(selected))continue;const key=a.join(',');let v=map.get(key);if(!v){v={a,k,d:0,h:new Uint32Array(40),last:[]};map.set(key,v);}v.d++;for(const b of dest.nums){v.h[b]++;v.last[b]=dest.date;}}}for(const v of map.values())for(const b of (kind==='cycle'?[v.a[0]]:N())){if(kind==='add'&&b===v.a[0])continue;out.push({a:v.a,k,b,d:v.d,h:v.h[b],last:v.last[b],p:v.h[b]/v.d});}}return out;}
function test(rows,r){let d=0,h=0;for(let i=0;i+r.k<rows.length;i++)if(r.a.every(a=>rows[i].nums.includes(a))){d++;if(rows[i+r.k].nums.includes(r.b))h++;}return {d,h,p:d?h/d:0};}
function model(rows){const cut=Math.floor(rows.length*.6), mid=Math.floor(rows.length*.8);if(cut<100)return [];let rules=scan(rows.slice(0,cut),'add',30).concat(scan(rows.slice(0,cut),'cycle',30),scan(rows.slice(0,cut),'double',10));rules=rules.filter(r=>r.d>=50).sort((a,b)=>b.p-a.p).slice(0,30);return rules.map(r=>({...r,v:test(rows.slice(cut,mid),r),t:test(rows.slice(mid),r)}));}
let cachedRows,cachedLast,cachedLen,cachedModel;function getModel(rows){if(cachedRows!==rows||cachedLast!==rows.at(-1)?.date||cachedLen!==rows.length){cachedRows=rows;cachedLast=rows.at(-1)?.date;cachedLen=rows.length;cachedModel=model(rows);}return cachedModel;}
// Conservative gate: Bonferroni Hoeffding bound for 30 held-out candidates, plus validation support.
function accepted(r){return r.v.d>=30&&r.v.p>base&&r.t.d>=30&&r.t.p>base&&Math.exp(-2*r.t.d*(r.t.p-base)**2)<.05/30;}
function signals(rows,rules,k){return rules.filter(r=>r.k>=k&&rows.length+k-1-r.k>=0&&r.a.every(a=>rows[rows.length+k-1-r.k].nums.includes(a)));}
function forecast(rows,k,rules){const recent=rows.slice(-78),scores=N().map(n=>({n,s:(recent.filter(r=>r.nums.includes(n)).length+20*base)/(recent.length+20)}));for(const r of signals(rows,rules.filter(accepted),k))scores[r.b-1].s+=Math.min(.03,(r.t.p-base)*.15);return scores.sort((a,b)=>b.s-a.s||a.n-b.n).slice(0,5).map(r=>r.n).sort((a,b)=>a-b);}
function dateAt(rows,k){let d=new Date(rows.at(-1).date+'T12:00:00Z');while(k){d.setUTCDate(d.getUTCDate()+1);if(d.getUTCDay())k--;}return d.toISOString().slice(0,10);}

export {aiPick,scan,signals,forecast,getModel,dateAt,accepted};
