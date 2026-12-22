(()=>{
'use strict';
let records=[],startedOn=null,page=0,busy=false,cloudReady=false;
const validNums=a=>Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=39);
const reward=[0,0,5300,80000,1000000,10000000];
const validCar=c=>c&&Number.isInteger(c.number)&&c.number>=1&&c.number<=39&&typeof c.play==='boolean';
function zhPoints(value){let n=BigInt(value),sign=n<0n?'-':'';if(n<0n)n=-n;if(!n)return '0';let parts=[],units=['','萬','億','兆','京'];let i=0;while(n){const part=n%10000n;if(part)parts.unshift(String(part)+(units[i]??('×10^'+4*i)));n/=10000n;i++;}return sign+parts.join('');}
const signed=n=>n>0?'+'+zhPoints(n):zhPoints(n);
const points=r=>r.hits===null?null:reward[r.hits]-2000+(validCar(r.car)&&r.car.play?(r.actual.includes(r.car.number)?15000:-3000):0);
$('exportLegacyAI')?.remove();
const scoreBox=$('legacyAIInfo');scoreBox.className='z-score-total';scoreBox.setAttribute('aria-live','polite');
const carBox=document.createElement('div');carBox.className='z-car-box';$('aiBalls').after(carBox);const homeCar=document.createElement('div');homeCar.className='z-car-box';$('home-ai-balls').after(homeCar);
const oldDescription=$('aiSource').nextElementSibling;if(oldDescription)oldDescription.textContent='AI 2.3：依過去100／300／1000期逐期回測選擇計分模型；坐車需通過保守門檻。僅為虛擬分數研究，無法保證預測或正分。';
function setupRecordLayout(){
 const body=$('aiHistoryRows'), table=body.closest('table'), panel=table.closest('[data-zpage="record"]');
 table.classList.add('z-ai-compact'); table.parentElement.classList.add('z-ai-compact-wrap');
 table.tHead.rows[0].replaceChildren(...['日期','預測與開獎','命中'].map(v=>{const th=document.createElement('th');th.textContent=v;th.scope='col';return th;}));
 const style=document.createElement('style');style.textContent=`
 [data-zpage="record"]{min-width:0!important;box-sizing:border-box!important;max-width:100%!important}
 .z-ai-compact-wrap{width:100%!important;min-width:0!important;overflow:visible!important}
 table.z-ai-compact{width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed!important;font-size:14px!important;border-collapse:collapse!important}
 table.z-ai-compact th,table.z-ai-compact td{padding:8px 2px!important;text-align:center!important;white-space:nowrap!important;box-sizing:border-box!important;font-size:inherit!important}
 table.z-ai-compact th:first-child{width:52px!important}table.z-ai-compact th:last-child{width:42px!important}
 .z-ai-compact .z-ai-balls{display:flex;justify-content:center;align-items:center;gap:3px;min-width:0}
 .z-ai-compact .z-ai-num{display:flex;align-items:center;justify-content:center;flex:0 1 30px;min-width:0;max-width:30px;aspect-ratio:1;border-radius:50%;background:#fff0d5;color:#795020;font-size:clamp(11px,3.5vw,14px);font-weight:700;line-height:1;box-sizing:border-box}
 .z-ai-compact .z-ai-num.hit{background:#b91c1c;color:white}
 .z-score-total{background:#fff0d5;border:1px solid #d7a346;border-radius:12px;padding:10px;text-align:center;overflow-wrap:anywhere;color:#795020;font-weight:700;font-size:clamp(17px,5vw,25px)!important}
 .z-car-box{margin:12px 0;padding:10px;border:1px solid #d7a346;border-radius:12px;overflow-wrap:anywhere;line-height:1.6}
 .z-ai-compact td.z-score-detail{white-space:normal!important;padding:3px 2px 10px!important;border-bottom:1px solid #e6d7b5!important}
 .z-score-line{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 8px;align-items:center;text-align:left;font-size:12px;overflow-wrap:anywhere}
 .z-score-line strong{max-width:100%;overflow-wrap:anywhere}.z-score-positive{color:#17663a}.z-score-negative{color:#b91c1c}

 @media(max-width:480px){[data-zpage="record"]{padding:10px!important;margin-left:0!important;margin-right:0!important}table.z-ai-compact{font-size:13px!important}table.z-ai-compact th:first-child{width:44px!important}table.z-ai-compact th:last-child{width:38px!important}.z-ai-compact .z-ai-balls{gap:2px}}
 `;document.head.append(style);
 const intro=panel?.querySelector('h2 + p');if(intro)intro.textContent='紅球表示預測命中，亮黃球為當期開獎號碼。';
}
setupRecordLayout();
function renderRecord(){
 const lookup=new Map(data.map(r=>[r.date,r.nums]));
 const rows=records.slice().sort((a,b)=>b.target.localeCompare(a.target)).map(r=>({...r,actual:lookup.get(r.target)||r.actual,hits:(lookup.get(r.target)||r.actual)?r.chosen.filter(n=>(lookup.get(r.target)||r.actual).includes(n)).length:null}));
 const settled=rows.filter(r=>r.hits!==null);const total=settled.reduce((v,r)=>v+BigInt(points(r)),0n);scoreBox.textContent=cloudReady?'戰積分數：'+zhPoints(total):'戰積分數：等待雲端同步';scoreBox.style.color=total<0n?'#b91c1c':'#795020';
 const done=rows.filter(r=>r.hits!==null&&r.excludeFromStats!==true);
 $('aiHistorySummary').textContent=`雲端紀錄 ${rows.length} 期｜正式已開獎 ${done.length} 期｜平均命中 ${done.length?(done.reduce((s,r)=>s+r.hits,0)/done.length).toFixed(2):'—'} 顆｜最高命中 ${done.length?Math.max(...done.map(r=>r.hits)):'—'} 顆`;
 const missing=cloudReady&&startedOn?data.filter(d=>d.date>=startedOn&&!records.some(r=>r.target===d.date)).map(d=>({target:d.date,missing:true})):[];const display=rows.concat(missing).sort((a,b)=>b.target.localeCompare(a.target));const pages=Math.max(1,Math.ceil(display.length/10));page=Math.max(0,Math.min(page,pages-1));
 $('aiHistoryRows').replaceChildren(...display.slice(page*10,page*10+10).flatMap(r=>{
   if(r.missing){const tr=document.createElement("tr"),d=document.createElement("td"),m=document.createElement("td");d.textContent=r.target.slice(5).replace("-","/");m.colSpan=2;m.textContent="未建立預測（不計分）";m.style.color="#a70f19";window.drawUI?.attach(m,r.target,lookup.get(r.target),true);tr.append(d,m);return [tr];}
  const tr=document.createElement('tr'), date=document.createElement('td'), nums=document.createElement('td'), hit=document.createElement('td');
  date.textContent=r.target.slice(5).replace('-','/');date.title=r.target;date.setAttribute('aria-label',r.target);
  const group=document.createElement('div');group.className='z-ai-balls';
  for(const n of r.chosen){const span=document.createElement('span');span.className='z-ai-num';span.textContent=fmt(n);if(r.actual?.includes(n)){span.classList.add('hit');span.setAttribute('aria-label',fmt(n)+' 命中');}group.append(span);}
  if(r.ranked===true){group.classList.add('rank-line');Array.from(group.children).forEach((ball,i)=>ball.dataset.place=i+1);}
 else{const note=document.createElement('small');note.textContent='未存排名';note.style.cssText='display:block;font-size:11px;color:#72695e';nums.append(note);}
 nums.append(group);window.drawUI?.attach(nums,r.target,r.actual);hit.textContent=r.hits===null?'—':r.hits+'顆';tr.append(date,nums,hit);
  const detail=document.createElement('tr'), cell=document.createElement('td'), line=document.createElement('div'), car=document.createElement('span'), amount=document.createElement('strong');cell.colSpan=3;cell.className='z-score-detail';line.className='z-score-line';
  car.textContent=validCar(r.car)?'坐車 '+fmt(r.car.number)+'｜'+(!r.car.play?'不參加':r.hits===null?'待開獎':r.actual.includes(r.car.number)?'命中':'未中'):'坐車：無紀錄';const v=points(r);amount.textContent=v===null?'待計分':signed(v)+'分';amount.className=v<0?'z-score-negative':v>0?'z-score-positive':'';line.append(car,amount);cell.append(line);detail.append(cell);return [tr,detail];
 }));
 $('aiHistoryPage').textContent=`第 ${page+1} / ${pages} 頁`;$('aiHistoryPrev').disabled=page===0;$('aiHistoryNext').disabled=$('aiHistoryLast').disabled=page===pages-1;
 $('aiHistoryNotice').textContent=cloudReady?'戰積分數含所有已開獎紀錄；正式命中統計仍僅計入原始預測。舊期無坐車紀錄不扣分。':'尚未取得雲端戰績，請重新同步。';

}
$('aiHistoryPrev').onclick=()=>{page--;renderRecord()};$('aiHistoryNext').onclick=()=>{page++;renderRecord()};$('aiHistoryLast').onclick=()=>{page=Number.MAX_SAFE_INTEGER;renderRecord()};
function show(id,ns,meta){const b=$('home-'+id+'-balls');if(!b)return;b.replaceChildren(...ns.slice(0,5).map(n=>{const e=document.createElement('span');e.textContent=fmt(n);return e;}));if(!ns.length)b.textContent='目前無符合條件的號碼';$('home-'+id+'-meta').textContent=meta;}
function home(){const p=aiPick(data);if(!p)return;const frozen=records.find(r=>r.target===p.target);const chosen=frozen?.chosen||p.chosen;const label=`${p.target}｜${frozen?'雲端已保存':'即時計算，尚未雲端保存'}｜資料截至 ${p.source}`;$('aiBalls').innerHTML=balls(chosen,true);$('aiDate').textContent=label;show('ai',chosen,label);
 const ranked=!frozen||frozen.ranked===true;
 for(const id of ['home-ai-balls','aiBalls']){
   const group=id==='aiBalls'?$(id).firstElementChild:$(id);
   group.classList.toggle('rank-line',ranked);
   if(ranked)Array.from(group.children).forEach((ball,i)=>ball.dataset.place=i+1);
 }
 if(!ranked)for(const id of ['aiDate','home-ai-meta'])$(id).textContent+='｜未存排名';
 carBox.replaceChildren();const title=document.createElement('strong');title.textContent='🚗 坐車';const desc=document.createElement('div');if(validCar(frozen?.car)){desc.textContent=fmt(frozen.car.number)+'｜AI決策：'+(frozen.car.play?'參加（扣3000分）':'不參加（0分）');$('aiSource').textContent='AI 2.3｜'+(frozen.strategy||'計分模型')+'｜雲端已保存；開獎後自動計分。';}else{desc.textContent=frozen?'本期沒有坐車紀錄':'等待開獎前雲端AI 2.3預測；目前五顆為舊模型即時計算參考。';}carBox.append(title,desc);homeCar.replaceChildren(title.cloneNode(true),desc.cloneNode(true));if(validCar(frozen?.car)){for(const el of [desc,homeCar.lastChild]){el.replaceChildren();const n=document.createElement('span');n.className='ball core';n.textContent=fmt(frozen.car.number);n.style.cssText='width:44px;height:44px;font-size:24px';const status=document.createElement('strong');status.textContent=frozen.car.play?' 參加':' 不參加';status.style.color=frozen.car.play?'#17663a':'#b91c1c';el.append(n,status);}}try{const day=new Date(p.target+'T12:00:00Z').getUTCDay(),rows=sliceWindow($('weekdayWindow').value).filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day),c=counts(rows);show('weekday',Array.from({length:39},(_,i)=>i+1).filter(n=>c[n]).sort((a,b)=>c[b]-c[a]||a-b),p.target+' 星期'+'日一二三四五六'[day]+'｜資料截至 '+p.source);}catch(e){$('home-weekday-meta').textContent='周公分析失敗，保留上次顯示';}try{renderAutoChase();show('chase',Array.from($('autoChaseResults').querySelectorAll('.chase-item .ball')).map(e=>Number(e.textContent)),p.target+'｜資料截至 '+p.source);}catch(e){$('home-chase-meta').textContent='追號分析失敗，保留上次顯示';}}
async function get(path){const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch('https://raw.githubusercontent.com/jason2222db/zhaixingguai539/main/'+path+'?v='+Date.now(),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error(path+' HTTP '+r.status);return await r.json();}finally{clearTimeout(timer);}}
async function sync(){if(busy)return;busy=true;const status=$('cloudStatus');$('checkOfficialNow').disabled=true;try{const [d,h,a]=await Promise.allSettled(['draws.json','ai_history.json','sync_status.json'].map(get));let errors=[];if(d.status==='fulfilled'){const rows=d.value;if(!Array.isArray(rows)||rows.length<6000||!rows.every((r,i)=>validNums(r.nums)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&(!i||rows[i-1].date<r.date)))throw Error('雲端開獎資料驗證失敗');data=rows;try{updateStats();renderHistory();renderSkewer();renderWeekday();renderChase();}catch(e){errors.push('部分分析重新整理失敗：'+e.message);}}else errors.push('開獎資料同步失敗，保留舊資料');if(h.status==='fulfilled'&&Array.isArray(h.value.records)&&h.value.records.every(r=>validNums(r.chosen)&&/^\d{4}-\d{2}-\d{2}$/.test(r.target))){records=h.value.records;startedOn=h.value.startedOn;cloudReady=true;}else{cloudReady=false;errors.push('AI戰績同步失敗');}renderRecord();home();const audit=a.status==='fulfilled'?a.value:null;status.textContent=`🛡️ 系統更新狀態\n開獎資料截至：${data.at(-1)?.date}｜${data.length}期\nAI雲端紀錄：${records.length}期\n最近同步檢查：${audit?.checkedAt?new Date(audit.checkedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'尚未執行'}\n${audit?.checkedAt?(audit.ok?'檢查通過':'檢查有異常：請核對資料'):'尚無完整性檢查結果'}\n${audit?.officialObserved?.[audit.latest]?'資料來源首次取得：'+new Date(audit.officialObserved[audit.latest]).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+'\n':''}${audit?.missingPredictions?.length?'缺漏預測：'+audit.missingPredictions.join('、')+'\n':''}${audit?.issueGaps?.length?'期別缺口：'+audit.issueGaps.length+'處\n':''}${errors.join('\n')}`;status.style.color=errors.length||!audit?.ok?'#a70f19':'#1766a5';$('officialStatus').textContent=errors.length?errors.join('；'):'雲端資料讀取完成';}catch(e){status.textContent='同步異常：'+e.message+'；保留上次資料。';status.style.color='#a70f19';}finally{busy=false;$('checkOfficialNow').disabled=false;}}
$('checkOfficialNow').onclick=sync;try{home();renderRecord()}catch(e){console.warn(e)};if(/^https?:$/.test(location.protocol)){sync();setInterval(sync,60000);window.addEventListener('pageshow',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});}else $('cloudStatus').textContent='離線預覽：雲端戰績與最新開獎需正式網站連線。';
})();
