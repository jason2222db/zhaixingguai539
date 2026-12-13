import {dateAt} from './forecast.mjs';
const B=5/39,N=Array.from({length:39},(_,i)=>i+1),names=['短期','長期','周公','追號','串燒','週期','均衡'];
const rank=a=>N.slice().sort((x,y)=>a[y]-a[x]||x-y);
function features(rows,i,target){
 const h=rows.slice(Math.max(0,i-1000),i), last=h.at(-1).nums, day=new Date(target+'T12:00:00Z').getUTCDay();
 const freq=(rs,k=40)=>{let a=Array(40).fill(k*B);for(const r of rs)for(const n of r.nums)a[n]++;return a.map(x=>x/(rs.length+k));};
 const mix=(as,ws)=>N.reduce((a,n)=>(a[n]=as.reduce((s,v,j)=>s+v[n]*ws[j],0),a),Array(40).fill(0));
 const short=mix([10,20,30,60].map(w=>freq(h.slice(-w))),[.1,.2,.3,.4]),long=mix([100,300,1000].map(w=>freq(h.slice(-w))),[.2,.3,.5]);
 const week=freq(h.filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day));
 const chase=Array(40).fill(80*B),pair=Array(40).fill(80*B),cycle=Array(40).fill(0);let cd=80,pd=80;
 for(let lag=1;lag<=30;lag++){const trigger=h.at(-lag).nums;for(let j=0;j+lag<h.length;j++){const k=h[j].nums.filter(n=>trigger.includes(n)).length;if(k>=2){const w=1/lag;cd+=w;for(const n of h[j+lag].nums)chase[n]+=w;}}}
 for(const r of h){const k=r.nums.filter(n=>last.includes(n)).length;if(k>=2){pd+=k-1;for(const n of r.nums)if(!last.includes(n))pair[n]+=k-1;}}
 for(const n of N){let gap=0;while(gap<h.length&&!h[h.length-1-gap].nums.includes(n))gap++;const bucket=x=>Math.min(5,Math.floor(x/4));let g=999,c=60*B,d=60;for(const r of h){if(bucket(g)===bucket(gap)){d++;if(r.nums.includes(n))c++;}g=r.nums.includes(n)?0:g+1;}cycle[n]=c/d;}
 const a=[short,long,week,chase.map(x=>x/cd),pair.map(x=>x/pd),cycle];a.push(mix(a,[.15,.25,.15,.15,.1,.2]));return a;
}
function lower(h,n){if(!n)return 0;const p=h/n,z=3;return (p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n);}
export function superPick(rows){if(rows.length<2300)throw Error('資料不足');const logs=names.map(()=>[]),weights=()=>{const m=logs.map(l=>[100,300,1000].reduce((s,w,j)=>{const a=l.slice(-w);return s+[.2,.3,.5][j]*(a.reduce((v,r)=>v+r.m,0)+30*.15)/(a.length+30)},0));const e=m.map(x=>Math.exp(Math.max(-2,Math.min(2,(x-.15)*8))));return e.map(x=>x/e.reduce((a,b)=>a+b,0));};
 for(let i=rows.length-1000;i<rows.length;i++){const a=features(rows,i,rows[i].date),actual=rows[i].nums;a.forEach((v,j)=>{const r=rank(v),h=r.slice(0,5).filter(n=>actual.includes(n)).length;logs[j].push({m:Number(h>=2)+2*Number(h>=3),car:Number(actual.includes(r[0]))});});}
 const target=dateAt(rows,1),a=features(rows,rows.length,target),w=weights(),combined=Array(40).fill(0);for(const n of N)combined[n]=a.reduce((s,v,j)=>s+w[j]*v[n],0);const chosen=rank(combined).slice(0,5).sort((a,b)=>a-b);const ci=logs.map((l,j)=>j).sort((x,y)=>lower(logs[y].reduce((s,r)=>s+r.car,0),1000)-lower(logs[x].reduce((s,r)=>s+r.car,0),1000))[0];const validation=[100,300,1000].map(window=>({window,lower:lower(logs[ci].slice(-window).reduce((s,r)=>s+r.car,0),window)}));return {target,source:rows.at(-1).date,chosen,car:{number:rank(a[ci])[0],play:validation.every(r=>r.lower>1/6),validation},weights:Object.fromEntries(names.map((n,j)=>[n,w[j]]))};}
