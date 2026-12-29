const $=s=>document.querySelector(s);
let status='pending',offset=0,busy=false;
const filters=window.reviewFilters(()=>{offset=0;reload();});
const labels={pending:'미검토',kept:'표시 중',held:'보류',excluded:'제외'};
const errors={review_conflict:'다른 화면에서 수정된 글이에요. 새로고침 후 다시 확인해 주세요.',invalid_import:'JSON 배열 형식과 게시물 정보를 확인해 주세요. 한 번에 100개, 2MB까지 가져올 수 있어요.'};
async function api(path='',body){
  const response=await fetch('/api/admin/instagram'+path,{headers:body?{'Content-Type':'application/json','X-Review-Action':'review'}:{},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
  if(!response.ok){let data;try{data=await response.json();}catch{}const error=new Error(errors[data?.error]??([401,403].includes(response.status)?'로그인을 확인하고 페이지를 다시 열어 주세요.':'요청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.'));error.status=response.status;error.code=data?.error;throw error;}
  return response.json();
}
function el(tag,text,className){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(className)n.className=className;return n;}
function link(url,text,className){const n=el('a',text,className);n.href=url;n.target='_blank';n.rel='noopener noreferrer';return n;}
// Maintenance compares photos with X before review; videos are not compared.
function xSummary(x){
  if(!x?.photos)return null;
  return [x.matches.length?`X 같은 사진 ${x.matches.length}장`:null,x.candidates?.length?`X 같은 사진 후보 ${x.candidates.length}장`:null,x.candidatesFailed?'X 후보 확인 실패':null,x.matches.length||x.candidates?.length||x.candidatesFailed||x.xWaiting||x.cropSkipped||x.waiting||x.failed?null:x.xCompared?`사진 ${x.photos}장을 X 사진 ${x.xCompared}장과 비교 · 일치 없음`:'게시일 전후 3일에 모은 X 사진 없음',x.xWaiting?`X 사진 ${x.xWaiting}장 아직 비교 전`:null,x.cropSkipped?`잘린 사진 비교 제외 ${x.cropSkipped}장`:null,x.waiting?`X 비교 대기 ${x.waiting}/${x.photos}장`:null,x.failed?`X 비교 실패 ${x.failed}장`:null].filter(Boolean).join(' · ');
}
function card(p){
  const article=el('article',null,'review-card');article.dataset.reviewId=p.code;
  const images=p.images?.length?p.images:(p.image?[p.image]:[]),matches=[...(p.xComparison?.matches??[]),...(p.xComparison?.candidates??[]).map(c=>({...c,candidate:true}))];
  const pictures=el('div',null,'review-pictures'),comparison=el('section',null,'photo-comparison');comparison.setAttribute('aria-label','X 같은 사진 비교');
  const gallery=window.reviewGallery(images.map((src,i)=>({src,url:p.url,kind:p.media?.find(m=>m.previewUrl===src)?.kind,alt:(p.author||'인스타그램')+' 사진 '+(i+1)})),{label:'게시물 사진',onChange:()=>renderComparison()});
  pictures.append(gallery.element,comparison);
  function renderComparison(){
    const current=matches.filter(m=>m.position===gallery.index);
    pictures.classList.toggle('has-comparison',current.length>0);comparison.hidden=!current.length;comparison.replaceChildren();if(!current.length)return;
    const info=el('div',null,'comparison-info'),other=window.reviewGallery(current.map(m=>({src:m.image,url:m.url??m.image,alt:'@'+(m.author||'X')+' 같은 사진'})),{label:'X 사진',onChange:show});
    comparison.append(el('p',current[0].candidate?'X 같은 사진 후보':'X 같은 사진','comparison-heading'),other.element,info);show(0);
    function show(i){const m=current[i];info.replaceChildren(el('strong','@'+(m.author||'작성자 미상')),...(m.publishedAt?[el('span',new Date(m.publishedAt).toLocaleDateString('ko-KR'))]:[]),
      el('span',m.candidate?(m.shown?'X 쪽 사진이 피드에 표시 중 · 자동으로 숨기지 않으니 직접 비교해 주세요':'X 쪽 사진은 피드에서 숨겨져 있어요 · 직접 비교해 주세요'):m.shown?(p.status==='kept'?'X 글이 피드에 표시 중 · 이 사진은 자동으로 숨겨져요':'X 글이 피드에 표시 중 · 표시해도 이 사진은 자동으로 숨겨져요'):'X 글이 피드에서 숨겨져 있어 이 사진은 표시돼요'),
      el('span','차이값 '+m.distance),...(m.url?[link(m.url,'원문 보기','review-link')]:[]));}
  }
  if(matches.length)gallery.select(matches[0].position,false);renderComparison();
  const body=el('div',null,'review-body'),meta=el('div',null,'review-meta');
  const time=el('time',p.publishedAt?new Date(p.publishedAt).toLocaleDateString('ko-KR'):'게시일 미상');if(p.publishedAt)time.dateTime=p.publishedAt;
  meta.append(el('h2',p.author?`@${p.author}`:'작성자 미상'),time);
  const tags=el('div',null,'review-tags');tags.append(el('span',labels[p.status]),el('span',p.media?.some(m=>m.kind==='video')?(p.media.some(m=>m.kind==='image')?'사진·영상':'영상'):p.media?.every(m=>m.kind==='image')?'사진':'유형 미확인'),el('span',`미디어 ${p.mediaCount}개`));
  if(p.firstSeenInTrial!==null)tags.append(el('span',p.firstSeenInTrial?'시험 중 처음 발견':'기존 발견 글'));
  if(p.newlyPublished===true)tags.append(el('span','시험 시작 후 게시'));
  const summary=xSummary(p.xComparison);if(summary)tags.append(el('span',summary));
  const reasons=el('ul',null,'review-reasons');p.reasons.filter(r=>r!=='그룹·인물 문맥 일치 · 사진은 직접 확인').forEach(r=>reasons.append(el('li',r)));reasons.hidden=!reasons.childElementCount;
  if(images.length<p.mediaCount)tags.append(el('span','저장된 미리보기 '+images.length+'장 · 전체는 원문에서 확인'));
  body.append(meta,tags,reasons,el('p',p.caption||'본문이 없는 게시물이에요.','review-caption'),link(p.url,'원문 보기','review-link'));
  const actions=el('div',null,'review-buttons');
  for(const value of ['kept','excluded','held','pending']){const button=el('button',value==='pending'?'판단 취소':value==='kept'?'피드에 표시':labels[value]);button.setAttribute('aria-pressed',String(p.status===value));button.disabled=p.status===value;button.addEventListener('click',async()=>{
    if(busy)return;const focus=window.reviewFocus(button);busy=true;actions.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{if(await window.reviewDecision({action:value,label:button.textContent,submit:details=>api('/'+p.code,{status:value,revision:p.revision,...details})})){await load();focus.restore();$('#message').textContent=`${labels[value]} 상태로 저장했어요.`;}else actions.querySelectorAll('button').forEach(b=>b.disabled=b.getAttribute('aria-pressed')==='true');}catch(e){$('#message').textContent=e.message;actions.querySelectorAll('button').forEach(b=>b.disabled=b.getAttribute('aria-pressed')==='true');}finally{focus.stop();busy=false;}
  });actions.append(button);}body.append(actions);article.append(pictures,body);return article;
}
let generation=0;
async function load(){
  const current=++generation;$('#items').setAttribute('aria-busy','true');
  try{const data=await api(`?status=${status}&offset=${offset}${filters.query()}`);if(current!==generation)return;
    filters.updateAuthors(data.authors);const total=Object.values(data.counts).reduce((a,b)=>a+b,0),count=status==='all'?total:(data.counts[status]??0);
    if(offset&&offset>=count){offset=Math.max(0,offset-25);return load();}
    $('#items').replaceChildren(...data.items.map(card));
    $('#empty').hidden=data.items.length>0;$('#empty h2').textContent={pending:'지금 검토할 글이 없어요.',kept:'표시 중인 글이 없어요.',held:'보류한 글이 없어요.',excluded:'제외한 글이 없어요.',all:'아직 가져온 게시물이 없어요.'}[status];if(filters.hasFilters())$('#empty h2').textContent='조건에 맞는 게시물이 없어요.';$('#empty p').hidden=total>0||filters.hasFilters();$('#empty p').textContent='상단의 결과 가져오기로 게시물을 추가할 수 있어요.';$('.pagination').hidden=count<=25;
    $('#tabs').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.status===status));b.querySelector('span').textContent=b.dataset.status==='all'?total:(data.counts[b.dataset.status]??0);});
    $('#previous').disabled=offset===0;$('#next').disabled=offset+25>=count;$('#page').textContent=`${Math.floor(offset/25)+1}페이지`;
  }finally{if(current===generation)$('#items').setAttribute('aria-busy','false');}
}
function reload(){load().catch(e=>$('#message').textContent=e.message);}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;status=b.dataset.status;offset=0;$('#message').textContent='';reload();});
$('#refresh').addEventListener('click',reload);
$('#previous').addEventListener('click',()=>{offset=Math.max(0,offset-25);reload();});$('#next').addEventListener('click',()=>{offset+=25;reload();});
$('#open-import').addEventListener('click',()=>$('#import-dialog').showModal());
$('#close-import').addEventListener('click',()=>$('#import-dialog').close());
function clearImportError(){for(const id of ['json','file'])$('#'+id).removeAttribute('aria-invalid');$('#import-error').textContent='';}
for(const id of ['json','file'])$('#'+id).setAttribute('aria-describedby','import-error');
$('#json').addEventListener('input',clearImportError);
$('#file').addEventListener('change',async()=>{clearImportError();const file=$('#file').files[0];if(!file)return;if(file.size>2_000_000){$('#file').setAttribute('aria-invalid','true');$('#import-error').textContent='파일은 2MB까지 가져올 수 있어요.';return;}$('#json').value=await file.text();});
$('#import-form').addEventListener('submit',async e=>{e.preventDefault();const button=$('#import-submit');button.disabled=true;clearImportError();try{
  let rows;try{rows=JSON.parse($('#json').value);}catch{$('#json').setAttribute('aria-invalid','true');throw new Error('올바른 JSON 내용을 입력해 주세요.');}
  const result=await api('/import',rows);$('#import-dialog').close();$('#json').value='';$('#file').value='';offset=0;await load();$('#message').textContent=`${result.imported}개 게시물 정보를 가져왔어요. 기존 판단은 유지했어요.`;
}catch(error){$('#import-error').textContent=error.message;if($('#json').getAttribute('aria-invalid')==='true')$('#json').focus();}finally{button.disabled=false;}});
reload();

async function loadSyncStatus(){try{const sync=await api('/sync');const text={unconfigured:'자동 가져오기 설정 대기',disabled:'자동 가져오기 중지됨',waiting:'새 수집 결과를 기다리고 있어요.',retry:'자동 가져오기에 실패했어요. 잠시 후 다시 시도해요.',connected:sync.syncedAt?'마지막 자동 가져오기 · '+new Date(sync.syncedAt).toLocaleString('ko-KR'):'자동 가져오기 연결됨'};$('#sync-status').textContent=text[sync.status]||'';}catch{$('#sync-status').textContent='자동 가져오기 상태를 확인하지 못했어요.';}}
loadSyncStatus();$('#refresh').addEventListener('click',loadSyncStatus);
