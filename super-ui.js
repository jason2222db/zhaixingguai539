(()=>{
'use strict';
const el=id=>document.getElementById(id),fmt=n=>String(n).padStart(2,'0');
const nav=el('zmenu'),anchor=el('home-ai-balls').closest('.zsummary');
const card=document.createElement('div');card.className='zsummary super-card';
card.innerHTML='<strong>⭐ AI 3.0 超級分析</strong><div id="super-meta">等待雲端預測</div><div class="zsummary-balls" id="super-balls"></div><div id="super-car"></div><a class="zfollow" href="?view=superrecord#view=superrecord" target="_blank" rel="noopener">🏆 AI 3.0 歷史戰績</a>';
anchor.after(card);
const bottom=document.createElement('section');bottom.className='super-bottom';
bottom.innerHTML='<h2>🏆 AI 巔峰對決</h2><div class="duel"><div class="duel-team team-blue"><span>AI 2.5</span><strong id="duel-old">—</strong></div><span class="duel-vs">VS</span><div class="duel-team team-gold"><span>AI 3.0</span><strong id="duel-new">—</strong></div></div><small>各自累積虛擬研究分數（起始期數不同）</small>';
nav.append(bottom);
const history=document.createElement('section');history.className='panel';history.dataset.zpage='superrecord';
history.innerHTML='<h2>🏆 AI 3.0 歷史戰績</h2><p>紅球表示預測命中，亮黃球為當期開獎號碼。</p><div class="z-score-total" id="super-history-total">等待雲端同步</div><p id="super-history-summary"></p><div class="z-ai-compact-wrap"><table class="z-ai-compact"><thead><tr><th>日期</th><th>預測與開獎</th><th>命中</th></tr></thead><tbody id="super-history"></tbody></table></div><div class="super-controls"><button id="super-prev">上一頁</button><span id="super-page"></span><button id="super-next">下一頁</button><button id="super-last">末頁</button></div><p class="muted" id="super-history-note">等待雲端資料。</p>';
el('zbackBottom').before(history);
const style=document.createElement('style');
style.textContent=`
.super-card,.super-bottom,[data-zpage=superrecord]{min-width:0;max-width:100%;box-sizing:border-box}
.super-bottom{margin-top:18px;background:linear-gradient(145deg,#fff9e9,#fff);border:1px solid #d7a346;border-radius:16px;padding:12px;text-align:center;color:#523716}
.super-bottom h2{margin:5px 0 14px;color:#9e231c;font-size:clamp(20px,6vw,28px)}
.duel{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:5px}
.duel-team{display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px 4px;border-radius:12px;border:1px solid}
.team-blue{background:#eaf3ff;border-color:#b0cbef;color:#174e79}.team-gold{background:#fff0cd;border-color:#e6bb63;color:#94651c}
.duel-team span{font-weight:900;font-size:clamp(15px,4vw,20px)}
.duel-team strong{font-size:clamp(19px,5.4vw,34px);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;line-height:1.15}
.duel-vs{font-weight:900;font-style:italic;color:#ad761e;font-size:clamp(16px,4vw,22px)}
.super-bottom small{display:block;margin-top:10px;font-size:12px;color:#795025}
.super-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;margin:12px 0}
.super-controls button{font-size:14px;padding:6px;color:#174e79}
[data-zpage=superrecord] h2{font-size:clamp(21px,6vw,32px)}
@media(max-width:480px){[data-zpage=superrecord]{padding:10px!important;margin-left:0!important;margin-right:0!important}}
`;document.head.append(style);
let old=null,fresh=null,page=0,busy=false,stale=false;
const signed=n=>(n>0?'+':'')+n.toLocaleString('zh-TW');
const validNums=a=>Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=39);
const validCar=c=>c&&Number.isInteger(c.number)&&c.number>=1&&c.number<=39&&typeof c.play==='boolean';
const settled=a=>(a||[]).filter(r=>Number.isInteger(r.hits)&&validNums(r.actual)&&Number.isFinite(r.score));
const sum=a=>settled(a).reduce((s,r)=>s+r.score,0);
const ball=n=>{const s=document.createElement('span');s.textContent=fmt(n);return s;};
function render(){
 const target=data.length?Z2.dateAt(data,1):new Date(Date.now()+28800000).toISOString().slice(0,10),p=fresh?.find(r=>r.target===target);
 el('super-meta').textContent=p?p.target+'｜雲端已保存'+(stale?'（保留上次同步）':''):target+'｜'+(fresh?'等待雲端建立正式預測':'等待雲端同步');
 el('super-balls').replaceChildren(...(p?.chosen||[]).map(ball));
 const line=el('super-balls');
 line.classList.toggle('rank-line',p?.ranked===true);
 if(p?.ranked===true)Array.from(line.children).forEach((ball,i)=>ball.dataset.place=i+1);
 else if(p)el('super-meta').textContent+='｜未存排名';
 el('super-car').replaceChildren();
 if(validCar(p?.car)){const group=document.createElement('span');group.className='zsummary-balls';group.append(ball(p.car.number));const t=document.createElement('span');t.textContent=p.car.play?'參加':'不參加';t.className=p.car.play?'super-play':'super-skip';el('super-car').append('坐車 ',group,t);}
 for(const [id,rows] of [['duel-old',old],['duel-new',fresh]]){const x=el(id),v=sum(rows);x.textContent=rows?signed(v):'—';x.style.color=v<0?'#b91c1c':v>0?'#17663a':'inherit';}
 renderHistory();
}
function renderHistory(){
 const done=settled(fresh),total=sum(fresh);
 el('super-history-total').textContent=fresh?'戰績分數：'+signed(total):'戰績分數：等待雲端同步';
 el('super-history-total').style.color=total<0?'#b91c1c':'#795020';
 el('super-history-summary').textContent=fresh?`雲端紀錄 ${fresh.length} 期｜已開獎 ${done.length} 期｜平均命中 ${done.length?(done.reduce((s,r)=>s+r.hits,0)/done.length).toFixed(2):'—'} 顆｜最高命中 ${done.length?Math.max(...done.map(r=>r.hits)):'—'} 顆`:'';
 const sorted=(fresh||[]).slice().sort((a,b)=>b.target.localeCompare(a.target));
 const pages=Math.max(1,Math.ceil(sorted.length/10));page=Math.max(0,Math.min(page,pages-1));
 el('super-history').replaceChildren(...sorted.slice(page*10,page*10+10).flatMap(r=>{
 const tr=document.createElement('tr'),date=document.createElement('td'),nums=document.createElement('td'),hit=document.createElement('td');
 date.textContent=r.target.slice(5).replace('-','/');date.title=r.target;
 const group=document.createElement('div');group.className='z-ai-balls';
 for(const n of r.chosen){const b=ball(n);b.className='z-ai-num';if(r.actual?.includes(n)){b.classList.add('hit');b.setAttribute('aria-label',fmt(n)+' 命中');}group.append(b);}
 if(r.ranked===true){group.classList.add('rank-line');Array.from(group.children).forEach((ball,i)=>ball.dataset.place=i+1);}
 else{const note=document.createElement('small');note.textContent='未存排名';note.style.cssText='display:block;font-size:11px;color:#72695e';nums.append(note);}
 nums.append(group);window.drawUI?.attach(nums,r.target,r.actual);hit.textContent=Number.isInteger(r.hits)?r.hits+'顆':'—';tr.append(date,nums,hit);
 const detail=document.createElement('tr'),cell=document.createElement('td'),line=document.createElement('div'),car=document.createElement('span'),amount=document.createElement('strong');
 cell.colSpan=3;cell.className='z-score-detail';line.className='z-score-line';
 car.textContent=validCar(r.car)?'坐車 '+fmt(r.car.number)+'｜'+(!r.car.play?'不參加':!validNums(r.actual)?'待開獎':r.actual.includes(r.car.number)?'命中':'未中'):'坐車：無紀錄';
 const v=settled([r]).length?r.score:null;amount.textContent=v===null?'待計分':signed(v)+'分';amount.className=v<0?'z-score-negative':v>0?'z-score-positive':'';
 line.append(car,amount);cell.append(line);detail.append(cell);return [tr,detail];
 }));
 el('super-page').textContent=`第 ${page+1} / ${pages} 頁`;el('super-prev').disabled=page===0;el('super-next').disabled=el('super-last').disabled=page>=pages-1;
 el('super-history-note').textContent=stale?'部分雲端資料未能同步；已取得的紀錄暫時保留。':fresh?'虛擬研究分數；待開獎期不計分。':'尚未取得雲端戰績。';
}
el('super-prev').onclick=()=>{page--;renderHistory();};el('super-next').onclick=()=>{page++;renderHistory();};el('super-last').onclick=()=>{page=Number.MAX_SAFE_INTEGER;renderHistory();};
async function sync(){
 if(busy)return;busy=true;
 const get=async p=>{const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch('https://raw.githubusercontent.com/jason2222db/zhaixingguai539/main/'+p+'?v='+Date.now(),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error(r.status);const a=(await r.json()).records;if(!Array.isArray(a)||!a.every(r=>validNums(r.chosen)&&/^\d{4}-\d{2}-\d{2}$/.test(r.target)))throw Error('資料格式不符');return a;}finally{clearTimeout(timer);}};
 try{const [a,b]=await Promise.allSettled([get('ai_history.json'),get('ai_super_history.json')]);if(a.status==='fulfilled')old=a.value;if(b.status==='fulfilled')fresh=b.value;stale=a.status!=='fulfilled'||b.status!=='fulfilled';render();}finally{busy=false;}
}
// Calculate only rules active for the next draw. Same historical counts and
// ordering as Z2.scan + Z2.signals, without allocating every inactive rule.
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
let tailSummaryRows=null,tailSummaryDate=null;
function refreshTailSummary(){
 if(document.documentElement.dataset.zview!=='home'||!data.length)return;
 const today=new Date(Date.now()+28800000).toISOString().slice(0,10);
 if(data===tailSummaryRows&&today===tailSummaryDate)return;
 tailSummaryRows=data;tailSummaryDate=today;
 const out=el('home-tails-summary');out.replaceChildren();
 for(const size of [5]){
 const {weekday,samples,best}=Z2.weekdayTails(data,size,false,today);
 el('home-tails-meta').textContent=today+' 星期'+'日一二三四五六'[weekday]+'｜全部歷史';
 const row=document.createElement('div');row.className='tail-home-line';
 const title=document.createElement('div');title.className='tail-home-label';title.textContent=size+'尾';
 const group=document.createElement('div');group.className='zsummary-balls';
 if(best){group.replaceChildren(...best.c.map(n=>{const e=document.createElement('span');e.textContent=n;return e;}));}else{group.className='tail-home-empty';group.textContent='無符合組合';}
 row.append(title,group);const count=document.createElement('div');count.className='tail-home-count';count.textContent=best?'共同開出 '+best.count+' 次／'+samples+' 期':'歷史樣本不足';
 out.append(row,count);
 }
}
let summaryLast=null,summaryRows=null;
function refreshSummaries(){
 if(document.documentElement.dataset.zview!=='home'||!data.length)return;
 refreshTailSummary();
 if(summaryRows===data&&summaryLast===data.at(-1).date)return;
 summaryRows=data;summaryLast=data.at(-1).date;
 const target=Z2.dateAt(data,1);
 for(const [kind,max] of [['add',10],['double',10],['cycle',100]]){
 const ns=activeRank(data,kind,max);el('home-'+kind+'-meta').textContent=target+'｜'+(kind==='add'?'間隔1～10期｜':'')+'歷史規律前五名';
 const out=el('home-'+kind+'-balls');out.replaceChildren(...ns.map(ball));if(!ns.length)out.textContent='目前無符合條件的號碼';
 }
 const gaps=Array.from({length:39},(_,i)=>({n:i+1,gap:data.length-1-data.findLastIndex(r=>r.nums.includes(i+1))})).sort((a,b)=>b.gap-a.gap||a.n-b.n).slice(0,5);
 el('home-gap-meta').textContent='截至 '+summaryLast+'｜遺漏最久前五名';
 el('home-gap-balls').replaceChildren(...gaps.map(({n,gap})=>{const item=document.createElement('div');item.className='gap-summary-item';const label=document.createElement('small');label.textContent=gap+'期';item.append(ball(n),label);return item;}));
}
const previousUpdate=updateStats;updateStats=function(){previousUpdate();refreshSummaries();render();};
refreshSummaries();render();sync();setInterval(sync,60000);setInterval(refreshTailSummary,60000);
window.addEventListener('hashchange',refreshSummaries);
window.addEventListener('pageshow',sync);
})();

/* Number sheet: chronological, read-only view of the existing synchronized draws. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const panel=document.createElement('section');panel.className='panel';panel.dataset.zpage='numbersheet';panel.id='number-sheet';
panel.innerHTML=`<div class="ns-tools"><h2>🗒️ 號碼單</h2><div class="ns-controls"><label>起始月份 <input id="ns-start" type="month" min="2007-01"></label><label>統計月數 <select id="ns-months"><option value="1">1個月</option><option value="3" selected>3個月</option><option value="6">6個月</option><option value="12">12個月</option></select></label><button id="ns-print" type="button">🖨️ 列印號碼單</button></div><p id="ns-status" aria-live="polite"></p><p class="ns-note">依開獎日期由舊到新排列，未開獎日期保留空格。未來日期依週一至週六推算。</p></div><div id="ns-content"></div>`;
$('zbackBottom').before(panel);
const css=document.createElement('style');css.textContent=`
html[data-zview=numbersheet] [data-zpage=numbersheet]{display:block!important}
.history-entry{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
#number-sheet{min-width:0;max-width:100%;background:#fff;padding:clamp(8px,2vw,18px)}
#number-sheet h2{font-size:clamp(23px,6vw,32px);margin:0 0 12px}
.ns-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#number-sheet .ns-controls label{margin:0;font-size:14px;font-weight:700;flex-wrap:wrap}
#number-sheet .ns-controls input,#number-sheet .ns-controls select,#number-sheet .ns-controls button{font-size:15px;max-width:100%;min-width:0;padding:7px 9px;color:#1766a5;background:white;border:1px solid #a9c7e8;border-radius:8px}
#ns-status,.ns-note{font-size:13px;color:#596b7c;margin:8px 0}
.ns-sheet{margin:14px 0 22px;break-inside:avoid}
.ns-sheet-title{font-size:15px;font-weight:800;text-align:center;margin:0 0 8px;color:#17283b}
.ns-columns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:start}
#number-sheet table.ns-table{width:100%;min-width:0;max-width:100%;table-layout:fixed;border-collapse:collapse;border:1.5px solid #111!important;background:white!important;color:#111!important;font-variant-numeric:tabular-nums;font-size:clamp(11px,1.4vw,16px)!important}
#number-sheet .ns-table th,#number-sheet .ns-table td{border:1px solid #222!important;padding:3px 0!important;text-align:center!important;white-space:nowrap;line-height:1.25;font-size:inherit!important;background:white;color:#111!important}
#number-sheet .ns-table thead th{font-weight:800;background:#f2f2f2!important}
#number-sheet .ns-table thead .ns-main-title{font-size:1.13em!important;letter-spacing:.02em}
#number-sheet .ns-table .ns-month-start td{border-top:2px solid #111!important}
#number-sheet .ns-table td:nth-child(n+4){font-weight:800}
#number-sheet .ns-table tr.ns-future td{color:#626262!important}
#number-sheet .ns-table tbody tr{height:25px}
@media(max-width:650px){.ns-columns{grid-template-columns:1fr;gap:12px}#number-sheet table.ns-table{font-size:clamp(14px,4.5vw,19px)!important}#number-sheet .ns-table tbody tr{height:26px}}
@page ns-print-page{size:A4 portrait;margin:10mm}
@media print{
 html[data-zview=numbersheet],html[data-zview=numbersheet] body{background:#fff!important;color:#111!important;margin:0!important;padding:0!important}
 html[data-zview=numbersheet] body>header,html[data-zview=numbersheet] main>*:not(#number-sheet),html[data-zview=numbersheet] .ns-tools{display:none!important}
 html[data-zview=numbersheet] main{width:100%!important;max-width:none!important;margin:0!important;padding:0!important}
 #number-sheet{page:ns-print-page;padding:0!important;margin:0!important;box-shadow:none!important;border:none!important}
 .ns-sheet{break-after:page;break-inside:avoid;margin:0!important}
 .ns-sheet:last-child{break-after:auto}
 .ns-columns{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:3mm!important}
 #number-sheet table.ns-table{font-size:10pt!important}
 #number-sheet .ns-table th,#number-sheet .ns-table td{padding:1.5mm 0!important}
 #number-sheet .ns-table tbody tr{height:auto!important}
 .ns-sheet-title{font-size:12pt}
}
`;document.head.append(css);
const taiwanDate=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
function monthShift(month,offset){const d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+offset);return d.toISOString().slice(0,7);}
function numberSheetRows(rows,start,months,today){
 const begin=start+'-01',end=monthShift(start,months)+'-01';
 const existing=rows.filter(r=>r.date>=begin&&r.date<end).map(r=>({date:r.date,nums:r.nums.slice().sort((a,b)=>a-b)}));
 const latest=rows.at(-1)?.date||'',futureStart=latest>=today?latest:today;
 const d=new Date(begin+'T12:00:00Z');
 while(d.toISOString().slice(0,10)<end){const date=d.toISOString().slice(0,10);if(date>=futureStart&&date>latest&&d.getUTCDay()!==0)existing.push({date,nums:[]});d.setUTCDate(d.getUTCDate()+1);}
 return existing.sort((a,b)=>a.date.localeCompare(b.date));
}
function cell(tag,value){const e=document.createElement(tag);e.textContent=value;return e;}
function makeTable(rows){
 const table=document.createElement('table');table.className='ns-table';
 const cols=document.createElement('colgroup');for(const w of [10,10,10,14,14,14,14,14]){const c=document.createElement('col');c.style.width=w+'%';cols.append(c);}table.append(cols);
 const thead=document.createElement('thead'),h1=document.createElement('tr'),h2=document.createElement('tr');
 const date=cell('th','日期');date.colSpan=2;const day=cell('th','星');const title=cell('th','今彩 5/39');title.colSpan=5;title.rowSpan=2;title.className='ns-main-title';h1.append(date,day,title);h2.append(cell('th','月'),cell('th','日'),cell('th','期'));thead.append(h1,h2);table.append(thead);
 const body=document.createElement('tbody');let prev='';
 for(const r of rows){
 const tr=document.createElement('tr'),month=r.date.slice(0,7),changed=month!==prev;
 if(changed)tr.classList.add('ns-month-start');if(!r.nums.length)tr.classList.add('ns-future');
 tr.title=r.date+(r.nums.length?'':'（尚未開獎）');
 tr.append(cell('td',changed?Number(r.date.slice(5,7)):''),cell('td',Number(r.date.slice(8,10))),cell('td','日一二三四五六'[new Date(r.date+'T12:00:00Z').getUTCDay()]));
 for(let i=0;i<5;i++)tr.append(cell('td',r.nums[i]==null?'':String(r.nums[i]).padStart(2,'0')));
 body.append(tr);prev=month;
 }
 table.append(body);return table;
}
const start=$('ns-start'),months=$('ns-months');
start.value=monthShift(taiwanDate().slice(0,7),-2);start.max=monthShift(taiwanDate().slice(0,7),12);
function renderNumberSheet(){
 if(document.documentElement.dataset.zview!=='numbersheet')return;
 const val=start.value,n=Number(months.value),out=$('ns-content');
 if(!/^\d{4}-\d{2}$/.test(val)||!start.checkValidity()||![1,3,6,12].includes(n)){$('ns-status').textContent='請選擇有效月份。';out.replaceChildren();return;}
 const today=taiwanDate(),rows=numberSheetRows(data,val,n,today);
 const end=monthShift(val,n-1);$('ns-status').textContent=val+' ～ '+end+'｜已開獎 '+rows.filter(r=>r.nums.length).length+' 期｜資料截至 '+(data.at(-1)?.date||'尚無資料');
 out.replaceChildren();
 if(!rows.length){out.textContent='此區間尚無開獎資料。';return;}
 // Each page contains at most three months, distributed across three tables.
 for(let i=0;i<n;i+=3){const a=monthShift(val,i),b=monthShift(val,Math.min(n,i+3)),group=rows.filter(r=>r.date>=a+'-01'&&r.date<b+'-01');if(!group.length)continue;
 const sheet=document.createElement('section');sheet.className='ns-sheet';
 const title=document.createElement('h3');title.className='ns-sheet-title';title.textContent='摘星怪｜今彩539 號碼單　'+a+' ～ '+monthShift(b,-1);
 const grid=document.createElement('div');grid.className='ns-columns';const per=Math.ceil(group.length/3);
 for(let offset=0;offset<group.length;offset+=per)grid.append(makeTable(group.slice(offset,offset+per)));sheet.append(title,grid);out.append(sheet);
 }
}
start.addEventListener('change',renderNumberSheet);months.addEventListener('change',renderNumberSheet);
$('ns-print').addEventListener('click',()=>{renderNumberSheet();window.print();});
const previous=updateStats;updateStats=function(){previous();renderNumberSheet();};
window.addEventListener('hashchange',renderNumberSheet);
renderNumberSheet();
})();
