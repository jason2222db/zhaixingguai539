// Virtual points only. Walk-forward candidate evaluation; no future draws in features.
import {dateAt} from './forecast.mjs';
export const rewards=[0,0,5300,80000,1000000,10000000];
export function settle(chosen,actual,car){const hits=chosen.filter(n=>actual.includes(n)).length;const carHit=car?.play===true&&actual.includes(car.number);return {hits,carHit,score:rewards[hits]-2000+(car?.play===true?(carHit?15000:-3000):0)};}
const B=5/39,N=Array.from({length:39},(_,i)=>i+1),windows=[100,300,1000];
const names=['原AI模型','近期熱度','周公熱度','追號與雙號','週期與搭配'];
function candidates(rows,target){
 const last=rows.at(-1).nums,day=new Date(target+'T12:00:00Z').getUTCDay(),hist=rows.slice(-626),recent=hist.slice(-78),year=hist.slice(-313),week=year.filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day),short=recent.filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day);
 const count=rs=>{const a=Array(40).fill(0);for(const r of rs)for(const n of r.nums)a[n]++;return a.map(v=>(v+20*B)/(rs.length+20));};
 const f=count(recent),w=count(week),s=count(short),long=count(year),ch=Array(40).fill(0),du=Array(40).fill(0),rep=Array(40).fill(0),rd=Array(40).fill(0),pairs=Array.from({length:40},()=>Array(40).fill(0));let cd=0,dd=0;
 for(let i=1;i<hist.length;i++){const prev=hist[i-1].nums,cur=hist[i].nums,k=prev.filter(n=>last.includes(n)).length;cd+=k;dd+=k>=2?1:0;for(const n of prev){rd[n]++;if(cur.includes(n))rep[n]++;}for(const n of cur){ch[n]+=k;if(k>=2)du[n]++;}}
 for(const r of year)for(const a of r.nums)for(const b of r.nums)if(a!==b)pairs[a][b]++;
 const scores=N.map(n=>{const c=(ch[n]+40*B)/(cd+40),d=(du[n]+60*B)/(dd+60),r=last.includes(n)?(rep[n]+20*B)/(rd[n]+20):B;
 // Gap-conditioned empirical next-draw rate, trained on earlier opportunities only.
 let gap=0;while(gap<hist.length&&!hist[hist.length-1-gap].nums.includes(n))gap++;const bucket=x=>Math.min(4,Math.floor(x/4));let g=999,gh=0,gd=0;for(const row of hist){if(bucket(g)===bucket(gap)){gd++;if(row.nums.includes(n))gh++;}g=row.nums.includes(n)?0:g+1;}const cycle=(gh+50*B)/(gd+50);
 return [.35*f[n]+.25*w[n]+.15*(B+s[n]-w[n])+.20*c+.05*r,.75*f[n]+.25*long[n],.55*w[n]+.25*s[n]+.20*f[n],.45*c+.25*d+.20*f[n]+.10*r,.40*cycle+.35*f[n]+.25*long[n]];});
 return names.map((name,j)=>{const rank=N.slice().sort((a,b)=>scores[b-1][j]-scores[a-1][j]||a-b),chosen=[];while(chosen.length<5){const total=n=>scores[n-1][j]+(chosen.length&&(j===0||j===4)?(j===0?.015:.12)*chosen.reduce((v,a)=>v+pairs[a][n]/year.length,0)/chosen.length:0);chosen.push(N.filter(n=>!chosen.includes(n)).sort((a,b)=>total(b)-total(a)||a-b)[0]);}return {name,chosen:chosen.sort((a,b)=>a-b),number:rank[0]};});
}
function lower(h,n){if(!n)return 0;const p=h/n,z=3;return (p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n);}
function stats(log){return windows.map(w=>{const a=log.slice(-w),n=a.length,h=a.reduce((s,r)=>s+r.carHit,0);return {window:w,n,points:a.reduce((s,r)=>s+r.score,0),carHits:h,carLower:lower(h,n)};});}
function select(logs){const all=logs.map(stats);const weight=[.2,.3,.5];const merit=a=>a.reduce((s,r,i)=>s+weight[i]*(r.n?r.points/r.n:0),0);const main=all.map((a,i)=>i).sort((a,b)=>merit(all[b])-merit(all[a])||a-b)[0];const car=all.map((a,i)=>i).sort((a,b)=>all[b][2].carLower-all[a][2].carLower||a-b)[0];const play=all[car].every(r=>r.n===r.window&&r.carLower>1/6);return {main,car,play,all};}
export function scorePick(rows){if(rows.length<2626)throw Error('回測資料不足');const logs=names.map(()=>[]),policy=[];for(let i=rows.length-2000;i<rows.length;i++){const cs=candidates(rows.slice(Math.max(0,i-626),i),rows[i].date),a=rows[i].nums;const sel=select(logs);policy.push(settle(cs[sel.main].chosen,a,{number:cs[sel.car].number,play:sel.play}).score);cs.forEach((c,j)=>logs[j].push({score:settle(c.chosen,a).score,carHit:Number(a.includes(c.number))}));}const sel=select(logs),target=dateAt(rows,1),cs=candidates(rows,target);const main=cs[sel.main],car=cs[sel.car];return {target,source:rows.at(-1).date,chosen:main.chosen,car:{number:car.number,play:sel.play,model:car.name,validation:sel.all[sel.car]},strategy:main.name,backtest:{windows:sel.all[sel.main],adaptivePoints:windows.map(w=>({window:w,points:policy.slice(-w).reduce((a,b)=>a+b,0)}))}};}
