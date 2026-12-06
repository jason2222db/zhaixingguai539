(()=>{
'use strict';
let records=[],page=0,busy=false,cloudReady=false;const legacyKey='zhaixingguai-ai-history-v1';
const validNums=a=>Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=39);
const legacy=()=>{try{return JSON.parse(localStorage.getItem(legacyKey)||'[]').filter(r=>r&&validNums(r.chosen));}catch{return [];}};
$('exportLegacyAI').onclick=()=>download(JSON.stringify(legacy(),null,2),'AI舊戰績備份.json','application/json');
function setupRecordLayout(){
 const body=$('aiHistoryRows'), table=body.closest('table'), panel=table.closest('[data-zpage="record"]');
 table.classList.add('z-ai-compact'); table.parentElement.classList.add('z-ai-compact-wrap');
 table.tHead.rows[0].replaceChildren(...['日期','AI選號','命中'].map(v=>{const th=document.createElement('th');th.textContent=v;th.scope='col';return th;}));
 const style=document.createElement('style');style.textContent=`
 [data-zpage="record"]{min-width:0!important;box-sizing:border-box!important;max-width:100%!important}
 .z-ai-compact-wrap{width:100%!important;min-width:0!important;overflow:visible!important}
 table.z-ai-compact{width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed!important;font-size:14px!important;border-collapse:collapse!important}
 table.z-ai-compact th,table.z-ai-compact td{padding:8px 2px!important;text-align:center!important;white-space:nowrap!important;box-sizing:border-box!important;font-size:inherit!important}
 table.z-ai-compact th:first-child{width:52px!important}table.z-ai-compact th:last-child{width:42px!important}
 .z-ai-compact .z-ai-balls{display:flex;justify-content:center;align-items:center;gap:3px;min-width:0}
 .z-ai-compact .z-ai-num{display:flex;align-items:center;justify-content:center;flex:0 1 30px;min-width:0;max-width:30px;aspect-ratio:1;border-radius:50%;background:#fff0d5;color:#795020;font-size:clamp(11px,3.5vw,14px);font-weight:700;line-height:1;box-sizing:border-box}
 .z-ai-compact .z-ai-num.hit{background:#b91c1c;color:white}
 @media(max-width:480px){[data-zpage="record"]{padding:10px!important;margin-left:0!important;margin-right:0!important}table.z-ai-compact{font-size:13px!important}table.z-ai-compact th:first-child{width:44px!important}table.z-ai-compact th:last-child{width:38px!important}.z-ai-compact .z-ai-balls{gap:2px}}
 `;document.head.append(style);
 const intro=panel?.querySelector('h2 + p');if(intro)intro.textContent='雲端歷史紀錄｜紅色球號為命中號碼。';
}
setupRecordLayout();
function renderRecord(){
 const lookup=new Map(data.map(r=>[r.date,r.nums]));
 const rows=records.slice().sort((a,b)=>b.target.localeCompare(a.target)).map(r=>({...r,actual:lookup.get(r.target),hits:lookup.has(r.target)?r.chosen.filter(n=>lookup.get(r.target).includes(n)).length:null}));
 const done=rows.filter(r=>r.hits!==null&&r.excludeFromStats!==true);
 $('aiHistorySummary').textContent=`雲端紀錄 ${rows.length} 期｜正式已開獎 ${done.length} 期｜平均命中 ${done.length?(done.reduce((s,r)=>s+r.hits,0)/done.length).toFixed(2):'—'} 顆｜最高命中 ${done.length?Math.max(...done.map(r=>r.hits)):'—'} 顆`;
 const pages=Math.max(1,Math.ceil(rows.length/10));page=Math.max(0,Math.min(page,pages-1));
 $('aiHistoryRows').replaceChildren(...rows.slice(page*10,page*10+10).map(r=>{
  const tr=document.createElement('tr'), date=document.createElement('td'), nums=document.createElement('td'), hit=document.createElement('td');
  date.textContent=r.target.slice(5).replace('-','/');date.title=r.target;date.setAttribute('aria-label',r.target);
  const group=document.createElement('div');group.className='z-ai-balls';
  for(const n of r.chosen){const span=document.createElement('span');span.className='z-ai-num';span.textContent=fmt(n);if(r.actual?.includes(n)){span.classList.add('hit');span.setAttribute('aria-label',fmt(n)+' 命中');}group.append(span);}
  nums.append(group);hit.textContent=r.hits===null?'—':r.hits+'顆';tr.append(date,nums,hit);return tr;
 }));
 $('aiHistoryPage').textContent=`第 ${page+1} / ${pages} 頁`;$('aiHistoryPrev').disabled=page===0;$('aiHistoryNext').disabled=$('aiHistoryLast').disabled=page===pages-1;
 $('aiHistoryNotice').textContent=cloudReady?'正式命中統計僅計入符合原始預測條件的紀錄。':'尚未取得雲端戰績，請重新同步。';
 $('legacyAIInfo').textContent=`本機舊紀錄 ${legacy().length} 筆，仍保留在原瀏覽器，可下載備份供人工核對。`;
}
$('aiHistoryPrev').onclick=()=>{page--;renderRecord()};$('aiHistoryNext').onclick=()=>{page++;renderRecord()};$('aiHistoryLast').onclick=()=>{page=Math.ceil(records.length/10)-1;renderRecord()};
function show(id,ns,meta){const b=$('home-'+id+'-balls');if(!b)return;b.replaceChildren(...ns.slice(0,5).map(n=>{const e=document.createElement('span');e.textContent=fmt(n);return e;}));if(!ns.length)b.textContent='目前無符合條件的號碼';$('home-'+id+'-meta').textContent=meta;}
function home(){const p=aiPick(data);if(!p)return;const frozen=records.find(r=>r.target===p.target);const chosen=frozen?.chosen||p.chosen;const label=`${p.target}｜${frozen?'雲端已保存':'即時計算，尚未雲端保存'}｜資料截至 ${p.source}`;$('aiBalls').innerHTML=balls(chosen,true);$('aiDate').textContent=label;show('ai',chosen,label);try{const day=new Date(p.target+'T12:00:00Z').getUTCDay(),rows=sliceWindow($('weekdayWindow').value).filter(r=>new Date(r.date+'T12:00:00Z').getUTCDay()===day),c=counts(rows);show('weekday',Array.from({length:39},(_,i)=>i+1).filter(n=>c[n]).sort((a,b)=>c[b]-c[a]||a-b),p.target+' 星期'+'日一二三四五六'[day]+'｜資料截至 '+p.source);}catch(e){$('home-weekday-meta').textContent='周公分析失敗，保留上次顯示';}try{renderAutoChase();show('chase',Array.from($('autoChaseResults').querySelectorAll('.chase-item .ball')).map(e=>Number(e.textContent)),p.target+'｜資料截至 '+p.source);}catch(e){$('home-chase-meta').textContent='追號分析失敗，保留上次顯示';}}
async function get(path){const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch('https://raw.githubusercontent.com/jason2222db/zhaixingguai539/main/'+path+'?v='+Date.now(),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error(path+' HTTP '+r.status);return await r.json();}finally{clearTimeout(timer);}}
async function sync(){if(busy)return;busy=true;const status=$('cloudStatus');$('checkOfficialNow').disabled=true;try{const [d,h,a]=await Promise.allSettled(['draws.json','ai_history.json','sync_status.json'].map(get));let errors=[];if(d.status==='fulfilled'){const rows=d.value;if(!Array.isArray(rows)||rows.length<6000||!rows.every((r,i)=>validNums(r.nums)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&(!i||rows[i-1].date<r.date)))throw Error('雲端開獎資料驗證失敗');data=rows;try{updateStats();renderHistory();renderSkewer();renderWeekday();renderChase();}catch(e){errors.push('部分分析重新整理失敗：'+e.message);}}else errors.push('開獎資料同步失敗，保留舊資料');if(h.status==='fulfilled'&&Array.isArray(h.value.records)&&h.value.records.every(r=>validNums(r.chosen)&&/^\d{4}-\d{2}-\d{2}$/.test(r.target))){records=h.value.records;cloudReady=true;}else{cloudReady=false;errors.push('AI戰績同步失敗');}renderRecord();home();const audit=a.status==='fulfilled'?a.value:null;status.textContent=`🛡️ 系統更新狀態\n開獎資料截至：${data.at(-1)?.date}｜${data.length}期\nAI雲端紀錄：${records.length}期\n21:35檢查：${audit?.checkedAt?new Date(audit.checkedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'尚未執行'}\n${audit?.checkedAt?(audit.ok?'檢查通過':'檢查有異常：請核對資料'):'尚無完整性檢查結果'}\n${audit?.missingPredictions?.length?'缺漏預測：'+audit.missingPredictions.join('、')+'\n':''}${audit?.issueGaps?.length?'期別缺口：'+audit.issueGaps.length+'處\n':''}${errors.join('\n')}`;status.style.color=errors.length||!audit?.ok?'#a70f19':'#1766a5';$('officialStatus').textContent=errors.length?errors.join('；'):'雲端資料讀取完成';}catch(e){status.textContent='同步異常：'+e.message+'；保留上次資料。';status.style.color='#a70f19';}finally{busy=false;$('checkOfficialNow').disabled=false;}}
$('checkOfficialNow').onclick=sync;try{home();renderRecord()}catch(e){console.warn(e)};if(/^https?:$/.test(location.protocol)){sync();setInterval(sync,60000);window.addEventListener('pageshow',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});}else $('cloudStatus').textContent='離線預覽：雲端戰績與最新開獎需正式網站連線。';
})();
