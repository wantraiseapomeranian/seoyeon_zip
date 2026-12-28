// Official icon SVGs; licenses and sources: docs/icon-licenses/README.md
const $=s=>document.querySelector(s);
let manualTimer,manualController,manualVersion=0,manualOffset=0,manualNext=null;
const manualStates=new Map();
// Public support address. Set only to an address approved for publication.
const contactEmail='wantraiseapomeranian9@gmail.com';
function openAbout(originalUrl=''){
 const target=$('#contact-target');target.hidden=!originalUrl;target.textContent=originalUrl?`대상 원문: ${originalUrl}`:'';
 $('#contact-feedback').textContent=contactEmail?'':'문의 이메일을 준비 중입니다.';
 $('#contact-actions').hidden=!contactEmail;
 if(contactEmail){
  $('#contact-address').textContent=contactEmail;
  const body=`대상 게시물 원문 링크: ${originalUrl}\n\n요청 내용 (게시 중단 / 출처 수정 / 기타):\n\n콘텐츠와의 관계:\n`;
  $('#contact-email').href=`mailto:${contactEmail}?subject=${encodeURIComponent('[서연모음.zip] 게시 중단·출처 수정 요청')}&body=${encodeURIComponent(body)}`;
 }
 $('#about-dialog').showModal();
}
$('#open-about').addEventListener('click',()=>openAbout());
$('#close-about').addEventListener('click',()=>$('#about-dialog').close());
$('#copy-contact').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(contactEmail);$('#contact-feedback').textContent='이메일 주소를 복사했어요.';}
 catch{$('#contact-feedback').textContent='복사하지 못했어요. 표시된 이메일 주소를 직접 복사해 주세요.';}
});
const kinds={cosmo:'COSMO',fansite:'직찍',official:'공식',other:'기타'};
const params=new URLSearchParams(location.search);
const mood='zine';
// The YouTube tab keeps its existing media=youtube address; the other tabs combine platform and media.
let platform='all',media='image',youtubeFormat='all',youtubeCategory='all',shownQuery='';
let posts=[],states=[],collectedAt=null,loaded=false,role='visitor',roleGeneration=0;
const live=!['127.0.0.1','localhost'].includes(location.hostname)||params.get('data')==='live';
let nextCursor=null,total=0,requestVersion=0;
const sourceEndpoint=()=>role==='owner'?'/api/sources':'/api/collection-status';
const more=node('button',null,'더 보기');more.id='load-more';more.hidden=true;$('#gallery').after(more);
more.addEventListener('click',()=>{if(more.getAttribute('aria-disabled')!=='true')loadLive(true);});
const appendStatus=node('p','sr-only');appendStatus.setAttribute('role','status');more.after(appendStatus);
if(live){$('#range').textContent='저장된 게시물을 표시해요. 목록 새로고침은 수집을 실행하지 않아요.';$('#count').title='선택한 조건에 맞는 전체 저장 게시물 수';$('#updated').title='수집 데이터가 마지막으로 저장된 시각입니다.';}
const stamp=value=>value?new Date(value).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}):'아직 저장 기록 없음';
function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!=null)e.textContent=text;return e;}
function applyRole(){
 const owner=role==='owner';$('#youtube-collection').hidden=!owner;if(!owner)$('#youtube-status').textContent='';$('.review-entry').hidden=!owner;$('#login-link').hidden=owner;$('.management-tabs').hidden=!owner;$('#tools-tab').hidden=!owner;$('#manual-form').hidden=!owner;
 $('#status-title').textContent=owner?'수집 및 관리':'수집 현황';$('.collection-note').hidden=!owner;
 if(owner){$('#collection-panel').setAttribute('role','tabpanel');$('#collection-panel').setAttribute('aria-labelledby','collection-tab');}
 else{$('#collection-panel').setAttribute('role','region');$('#collection-panel').setAttribute('aria-labelledby','status-title');$('#tools-panel').hidden=true;$('#manual-url').value='';$('#management-message').textContent='';$('#manual-list').replaceChildren();stopManualRefresh();selectManagementTab($('#collection-tab'));}
}
function setRole(next){if(next===role)return false;role=next;roleGeneration++;states=[];applyRole();renderSources();return true;}
function demote(){setRole('visitor');$('#status-message').textContent='관리자 로그인이 필요해요.';refreshSources({preserveMessage:true});}
async function detectRole(){
 const generation=roleGeneration;
 try{const response=await fetch('/api/session');if(!response.ok)throw Error('session');const data=await response.json();if(generation!==roleGeneration)return;if(data.role==='owner'&&setRole('owner'))refreshSources();}
 catch{setRole('visitor');}
}
async function fetchSourceState(){
 const generation=roleGeneration,endpoint=sourceEndpoint(),admin=role==='owner';const response=await fetch(endpoint);
 if(admin&&(response.status===401||response.status===403)){if(generation===roleGeneration)demote();throw Error('auth');}
 if(!response.ok)throw Error('status');const data=await response.json();if(!Array.isArray(data.sources))throw Error('shape');
 if(generation!==roleGeneration||endpoint!==sourceEndpoint())throw Error('stale');return data.sources;
}
function syncUrl(push=false){const q=new URLSearchParams();if(['127.0.0.1','localhost'].includes(location.hostname)&&params.get('data')==='live')q.set('data','live');if($("#month").value)q.set("date",$("#month").value);if($("#sort").value==="oldest")q.set("sort","oldest");q.set('media',platform==='youtube'?'youtube':media);if(platform==='youtube'&&youtubeFormat!=='all')q.set('youtubeFormat',youtubeFormat);if(platform==='youtube'&&youtubeCategory!=='all')q.set('youtubeCategory',youtubeCategory);if($('#kind').value!=='all')q.set('kind',$('#kind').value);if(platform!=='youtube'){if(platform!=='all')q.set('platform',platform);if($('#author').value!=='all')q.set('author',$('#author').value);}const query='?'+q;if(push&&query!==location.search){history.scrollRestoration='manual';history.pushState(null,'','/'+query);}else history.replaceState(null,'',`/${query}${location.hash}`);shownQuery=location.search;}
function displayCaption(text){
 const repeated=new Set();const contextTags=new Set(['triples','트리플에스','윤서연','seoyeon','서연','ソヨン']);
 return text.replace(/(^|\s)#([\p{L}\p{N}_]+)/gu,(match,space,tag)=>{
  const key=tag.normalize('NFKC').toLowerCase();
  if(contextTags.has(key)||repeated.has(key))return space;
  repeated.add(key);return match;
 }).replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
let feedViewers=[];const photoPositions=new Map();
function clearViewers(){for(const v of feedViewers)v.destroy();feedViewers=[];}
function smallPreview(value){try{const u=new URL(value);if(u.origin==='https://pbs.twimg.com'){u.searchParams.set('name','small');return u.href;}}catch{}return value;}
function feedAction(tag,className,label,path){
 const control=node(tag,`${className} icon-button`);control.setAttribute('aria-label',label);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 256 256');svg.setAttribute('fill','currentColor');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 const shape=document.createElementNS(svg.namespaceURI,'path');shape.setAttribute('d',path);svg.append(shape);
 const tooltip=node('span','icon-tooltip',label);tooltip.setAttribute('aria-hidden','true');control.append(svg,tooltip);return control;
}
function card(post,priority=false){
 const article=node('article','card');article.dataset.id=post.id;article.dataset.date=post.publishedAt;
 const video=post.media.some(m=>m.kind==='video'||m.kind==='gif');const photos=post.media.filter(m=>m.kind==='image').length;
 const first=post.media[0]??{};
 if(!post.media.some(m=>m.previewUrl)){const link=node('a','manual-preview',post.platform==='youtube'?'YouTube에서 보기 ↗':post.platform==='instagram'?'Instagram 원문 보기 ↗':'X 원문 보기 ↗');link.href=post.canonicalUrl;link.target='_blank';link.rel='noopener noreferrer';article.append(link);}else{
 const viewer=window.reviewGallery(post.media.map(m=>({src:smallPreview(m.previewUrl),originalSrc:m.previewUrl,url:post.canonicalUrl,kind:m.kind,alt:post.authorHandle+(m.kind==='image'?' 사진':m.kind==='unknown'?' 미리보기':' 영상 미리보기')})),{label:'피드 사진',managed:true,priority,fitToImage:!video&&post.platform!=='youtube',onChange:i=>photoPositions.set(post.id,i)});
 viewer.element.classList.add('feed-gallery');viewer.element.classList.toggle('youtube-thumbnail',post.platform==='youtube');if(!viewer.element.style.getPropertyValue('--photo-ratio'))viewer.element.style.setProperty('--photo-ratio',first.width&&first.height?String(first.width/first.height):post.platform==='youtube'?'1.7778':'0.75');viewer.select(photoPositions.get(post.id)??0,false);feedViewers.push(viewer);article.append(viewer.element);
 if(post.platform==='youtube'&&Number.isFinite(post.durationSeconds)){const duration=node('span','photo-count video-duration');duration.append(node('span','sr-only','영상 길이 '),document.createTextNode(Math.floor(post.durationSeconds/60)+':'+String(Math.floor(post.durationSeconds%60)).padStart(2,'0')));viewer.element.append(duration);}}

 const actions=node('div','feed-actions');
 if(video){const hint=node('span','via');hint.append(node('span','video-hint-prefix','영상은 '),document.createTextNode('원문에서 재생'));actions.append(hint);}
 const controls=node('div','feed-action-controls');
 const original=feedAction('a','feed-original','원문 보기','M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z');original.href=post.canonicalUrl;original.target='_blank';original.rel='noopener noreferrer';controls.append(original);
 const request=feedAction('button','rights-request','수정·삭제 요청','M168,112a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,112Zm-8,24H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Zm72-8A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-16,0A88,88,0,1,0,51.81,172.06a8,8,0,0,1,.66,6.54L40,216,77.4,203.53a7.85,7.85,0,0,1,2.53-.42,8,8,0,0,1,4,1.08A88,88,0,0,0,216,128Z');request.type='button';request.setAttribute('aria-haspopup','dialog');request.setAttribute('aria-controls','about-dialog');request.addEventListener('click',()=>openAbout(post.canonicalUrl));controls.append(request);actions.append(controls);article.append(actions);
 const meta=node('div','card-meta');meta.append(node('span','author',post.platform==='youtube'?post.channelTitle:post.authorHandle?`@${post.authorHandle}`:'직접 등록'),node('span','category',(post.platform==='youtube'?'YouTube':post.platform==='instagram'?'Instagram':'X')+(post.contentKind!=='other'&&kinds[post.contentKind]?' · '+(post.platform==='youtube'&&post.contentKind==='fansite'?'직캠':kinds[post.contentKind]):'')));article.append(meta);const time=node('time',null,(post.dateEstimated?(post.manual?'등록일 · ':'가져온 날짜 · '):'')+stamp(post.publishedAt));time.dateTime=post.publishedAt;article.append(time);
 const caption=post.platform==='youtube'?post.title:displayCaption(post.caption);if(caption)article.append(node('p','caption',caption));
 if(!post.manual&&post.platform!=='youtube'&&post.platform!=='instagram'&&post.authorHandle.toLowerCase()!==post.observedViaSource.toLowerCase())article.append(node('span','via',`발견 출처 @${post.observedViaSource}`));for(const source of post.duplicateSources||[]){const a=node('a','via',(video?'같은 영상 출처 @':'같은 사진 출처 @')+source.author);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';article.append(a);}return article;
}
let authorChoicesReady=false;
function updateAuthorChoices(authors){
 const select=$('#author'),current=select.value;
 const choices=Array.isArray(authors)?authors.filter(a=>a&&['x','instagram'].includes(a.platform)&&typeof a.handle==='string'&&a.value===a.platform+':'+a.handle.toLowerCase()&&(platform==='all'||a.platform===platform)):[];
 const options=list=>list.map(a=>new Option('@'+a.handle+(platform==='all'?' · '+(a.platform==='x'?'X':'Instagram'):'')+(Number.isInteger(a.count)?` (${a.count})`:''),a.value));
 const main=choices.filter(a=>a.count>=10),rest=choices.filter(a=>!(a.count>=10));
 const grouped=main.length&&rest.length?[['주요 계정',main],['그 외 계정',rest]].map(([label,list])=>{const group=node('optgroup');group.label=label;group.append(...options(list));return group;}):options(choices);
 select.replaceChildren(new Option('모든 계정','all'),...grouped);
 if(current!=='all'&&!choices.some(a=>a.value===current))select.append(new Option('@'+current.split(':')[1]+(Array.isArray(authors)?' (0)':''),current));
 select.value=current;authorChoicesReady=Array.isArray(authors);select.disabled=platform==='youtube'||!authorChoicesReady;
}
function localAuthors(){return [...new Map(posts.filter(p=>p.platform!=='youtube'&&p.authorHandle).map(p=>{const platform=p.platform||'x',handle=p.authorHandle,value=platform+':'+handle.toLowerCase();return [value,{platform,handle,value}];})).values()].sort((a,b)=>a.value.localeCompare(b.value));}
function updateLocalAuthors(){updateAuthorChoices(localAuthors());}
const kindChoices=()=>platform==='youtube'?[]:platform==='instagram'?['cosmo','official']:['cosmo','fansite','official'];
const keepKind=()=>{if(!kindChoices().includes($('#kind').value))$('#kind').value='all';};
function renderFilterControls(){
 const youtube=platform==='youtube';
 // Instagram reposts cannot be told apart from direct shots, so only its reliable kinds are offered.
 $('#kind').disabled=youtube;for(const o of $('#kind').options)o.hidden=o.disabled=o.value!=='all'&&!kindChoices().includes(o.value);$('#author').disabled=youtube||!authorChoicesReady;
 $('#aux-filters').hidden=$('.media-kinds').hidden=youtube;
 $('#filter-toggle').setAttribute('aria-controls',youtube?'youtube-formats':'aux-filters');
 $('#youtube-formats').hidden=!youtube;
 $('#youtube-feed-format').value=youtubeFormat;$('#youtube-feed-category').value=youtubeCategory;
 const activeFilters=youtube?Number(youtubeFormat!=='all')+Number(youtubeCategory!=='all'):Number($('#kind').value!=='all')+Number($('#author').value!=='all');
 $('#filter-toggle').textContent=activeFilters?`필터 · ${activeFilters}`:'필터';
 document.querySelectorAll('[data-sort]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sort===$('#sort').value)));
 document.querySelectorAll('[data-media]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.media===media)));
 document.querySelectorAll('[data-platform]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.platform===platform)));
}
function render(addedPosts=null){
 const append=addedPosts!==null;
 if(!append)clearViewers();
 renderFilterControls();
 const month=$('#month').value;
 $('#clear-month').hidden=!month;
 const monthDescription=month?`${month.slice(0,4)}년 ${Number(month.slice(5,7))}월 ${Number(month.slice(8))}일 선택됨`:'전체 기간';
 $('#month-trigger').setAttribute('aria-label',`게시일 선택 · ${monthDescription}`);
 $('#month-trigger').dataset.active=String(Boolean(month));
 $('#month-trigger .icon-tooltip').textContent=`게시일 선택 · ${monthDescription}`;
 const selected=live?[...(addedPosts??posts)]:posts.filter(p=>(!month||new Date(p.publishedAt).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})===month)&&(platform==='all'||(p.platform||'x')===platform)&&(platform==='youtube'||media==='all'||p.media.some(m=>media==='video'?['video','gif'].includes(m.kind):m.kind==='image'))&&(platform!=='youtube'||youtubeFormat==='all'||p.format===youtubeFormat)&&(platform!=='youtube'||youtubeCategory==='all'||p.category===youtubeCategory)&&($('#kind').value==='all'||p.contentKind===$('#kind').value)&&($('#author').value==='all'||`${p.platform||'x'}:${(p.authorHandle||'').toLowerCase()}`===$('#author').value));
 const direction=$('#sort').value==='oldest'?1:-1;
 selected.sort((a,b)=>direction*(Date.parse(a.publishedAt)-Date.parse(b.publishedAt))||a.id.localeCompare(b.id));
 const elements=[];const previousDate=append?$('#gallery').lastElementChild?.dataset.date:null;
 let previousDay=previousDate?new Date(previousDate).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}):null;
 for(const [index,post] of selected.entries()){
  const day=new Date(post.publishedAt).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
  if(mood==='zine'&&day!==previousDay){const heading=node('h2','day-heading');heading.append(node('span',null,day.replaceAll('-','.')),node('span','day-note','게시일'));elements.push(heading);previousDay=day;}
  const item=card(post,!append&&index<(matchMedia('(max-width:600px)').matches?2:3));
  if(mood==='album'||mood==='archive'){
   const time=item.querySelector('time');time.textContent=new Date(post.publishedAt).toLocaleDateString('ko-KR',{year:'numeric',month:'2-digit',day:'2-digit'});
  }
  elements.push(item);
 }
 if(append)$('#gallery').append(...elements);else $('#gallery').replaceChildren(...elements);
 $('#empty').hidden=(live?posts.length:selected.length)>0||!loaded;$('#count').textContent=`${selected.length}개 게시물`;
 $('#empty h2').textContent=posts.length?'이 조건에 맞는 게시물이 없어요.':'아직 모인 게시물이 없어요.';$('#empty p').textContent=posts.length?'다른 플랫폼이나 종류, 작성 계정을 골라보세요.':'수집 상태에서 연결된 출처를 확인해 주세요.';
 $('#updated').textContent=`마지막 갱신 · ${stamp(collectedAt)}`;
 $('#gallery').setAttribute('aria-label',$('#sort').value==='oldest'?'오래된순 게시물':'최신순 게시물');
 if(live){$('#count').textContent=`${total}개 게시물`;more.hidden=!nextCursor;$('#empty h2').textContent='이 조건에 맞는 게시물이 없어요.';$('#empty p').textContent='다른 조건을 선택하거나 수집 상태를 확인해 주세요.';}
}
async function loadLive(append=false){
 const version=++requestVersion;renderFilterControls();syncUrl();const query=new URLSearchParams(location.search);
 if(append&&nextCursor)query.set('cursor',nextCursor);
 $('#refresh').disabled=true;more.setAttribute('aria-disabled','true');appendStatus.textContent='';$('#notice').textContent='';$('#gallery').setAttribute('aria-busy','true');
 if(!append){clearViewers();photoPositions.clear();posts=[];loaded=false;nextCursor=null;more.hidden=true;$('#empty').hidden=true;$('#count').textContent='불러오는 중…';$('#gallery').replaceChildren(...Array.from({length:6},()=>{const e=node('div','skeleton');e.setAttribute('aria-hidden','true');return e;}));}
 try{
  const response=await fetch(`/api/feed?${query}`);if(!response.ok)throw Error(response.status===401||response.status===403?'auth':'feed');
  const data=await response.json();if(!Array.isArray(data.posts))throw Error('shape');if(version!==requestVersion)return;
  const known=new Set(posts.map(p=>p.id)),added=data.posts.filter(p=>!known.has(p.id));
  const continueFromMore=append&&document.activeElement===more;
  updateAuthorChoices(data.authors);posts.push(...added);total=data.total;nextCursor=data.nextCursor;collectedAt=data.collectedAt;loaded=true;render(append?added:null);
  if(append){
   appendStatus.textContent=`게시물 ${added.length}개를 추가로 불러왔어요.${nextCursor?'':' 마지막 게시물이에요.'}`;
   if(continueFromMore){
    const cards=[...$('#gallery').querySelectorAll('.card')];
    const target=cards.find(e=>!known.has(e.dataset.id))||(more.hidden?cards.at(-1):more);
    if(target){if(target!==more)target.tabIndex=-1;target.focus();}
   }
  }
  try{const nextStates=await fetchSourceState();if(version!==requestVersion)return;states=nextStates;
   renderSources();
  }catch(error){if(version===requestVersion&&error.message!=='stale'&&error.message!=='auth'){states=[];renderSources();$('#notice').textContent='게시물은 불러왔지만 수집 상태는 확인하지 못했어요.';}}
 }catch(error){if(version!==requestVersion)return;if(!append){$('#gallery').replaceChildren();$('#count').textContent='목록 조회 실패';}$('#notice').textContent=error.message==='auth'?'로그인이 만료됐어요. 페이지를 새로고침해 로그인해 주세요.':'목록을 불러오지 못했어요. 다시 시도해 주세요.';}
  finally{if(version===requestVersion){$('#refresh').disabled=false;more.removeAttribute('aria-disabled');$('#gallery').setAttribute('aria-busy','false');}}
}
// With the tab row pinned, a different list must not open halfway down.
function scrollToList(){const top=$('main').offsetTop;if(scrollY>top)scrollTo(0,top);}
function changeFilters(){syncUrl(true);scrollToList();if(live){posts=[];loaded=false;render();loadLive();}else{updateLocalAuthors();render();}}
const historyNotes=new Set(['history_window_unverified','unverified_exhaustion','repeated_cursor']);
const sourceHasError=s=>['attention','retry'].includes(s.state)||['needs_attention','retry'].includes(s.catchup_status)||!!s.last_error_code&&!historyNotes.has(s.last_error_code);
const sourceLabels={paused:'일시 중지',waiting:'첫 수집 대기',ok:'수집 정상',retry:'재시도 대기',attention:'수집 중단'};
const sourceReasons={not_found:'게시물 목록을 가져오지 못했어요.',rate_limit:'외부 서비스의 요청 한도에 도달했어요.',timeout:'외부 서비스의 응답이 늦어 조회를 마치지 못했어요.',network:'외부 서비스에 연결하지 못했어요.',provider_unavailable:'외부 서비스에서 서버 오류가 발생했어요.',access_denied:'외부 서비스가 접근을 거부했어요.',storage:'가져온 게시물을 저장하지 못했어요.',invalid_response:'가져온 데이터의 형식을 확인하지 못했어요.',unknown:'수집 중 오류가 발생했어요.'};
function sourceMessage(status){
 if(!['retry','attention'].includes(status?.state))return '';
 return (sourceReasons[status.reason]||sourceReasons.unknown)+(status.state==='retry'?' 자동으로 다시 시도해요.':' 자동 재시도가 멈췄어요. 운영자 확인이 필요해요.');
}
function renderSources(){
 const host=$('#source-status');const focused=document.activeElement?.dataset.source;const expanded=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.source));host.replaceChildren();
 if(!states.length){host.append(node('p','muted','수집 상태를 확인하지 못했어요. 상태 새로고침으로 다시 시도해 주세요.'));return;}
 for(const s of states){
  if(role!=='owner'){
   const row=node('section','source-row'),heading=node('div','source-heading');
   heading.append(node('strong',null,`@${s.source}`),node('span',['attention','retry'].includes(s.state)?'source-state warning':'source-state',sourceLabels[s.state]||'상태 확인'));row.append(heading,node('p','source-last',s.lastSuccessAt?'마지막 성공 · '+stamp(s.lastSuccessAt):'아직 수집 기록 없음'));const message=sourceMessage(s);if(message)row.append(node('p','source-error',message));host.append(row);continue;
  }
  const paused=!s.enabled||s.collection_enabled===false||s.collection_enabled===0;
  const attention=s.catchup_status==='needs_attention';
  const historyNote=historyNotes.has(s.last_error_code)||['gap','limited'].includes(s.catchup_status),error=sourceHasError(s);
  const status=s.collectionStatus||{state:paused?'paused':attention?'attention':error?'retry':s.last_success_at==null?'waiting':'ok',reason:'unknown'};
  const text=status.state==='ok'&&historyNote?'최신 수집 정상':sourceLabels[status.state]||'상태 확인';
  const row=node('section','source-row'),heading=node('div','source-heading');
  heading.append(node('strong',null,`@${s.source}`),node('span',!paused&&error?'source-state warning':'source-state',text));row.append(heading);
  const toggle=node('button','source-toggle',s.enabled?'중지':'켜기');toggle.dataset.source=s.source;toggle.setAttribute('aria-label',s.source+' '+(s.enabled?'수집 중지':'수집 켜기'));toggle.disabled=!live||(!s.enabled&&!s.collection_enabled);heading.append(toggle);
  const feedback=node('p','source-feedback');feedback.setAttribute('role','status');
  const message=sourceMessage(status);if(message)row.append(node('p','source-error',message));
  toggle.onclick=async()=>{const hadFocus=document.activeElement===toggle;toggle.disabled=true;let message;try{await management('/api/sources/'+s.source,{enabled:!s.enabled,revision:s.revision},'PATCH');message=s.enabled?'수집 중지 · 저장된 글은 유지됩니다.':'수집 재개 · 기존 대기 순서로 진행합니다.';}catch(e){message=e.message;}finally{toggle.disabled=false;}const restore=hadFocus&&(document.activeElement===toggle||document.activeElement===document.body);await refreshSources();const current=[...host.querySelectorAll('.source-toggle')].find(b=>b.dataset.source===s.source);if(current){current.closest('.source-row').querySelector('.source-feedback').textContent=message;if(restore&&(document.activeElement===document.body||document.activeElement===toggle))current.focus({preventScroll:true});}};
  const detail=node('details','source-detail');detail.dataset.source=s.source;detail.open=expanded.has(s.source);detail.append(node('summary',null,'상세'));row.append(node('p','source-last',s.last_success_at?'마지막 성공 · '+stamp(s.last_success_at*1000):'아직 수집 기록 없음'),feedback,detail);
  if(s.last_success_at){
   detail.append(node('p',null,`마지막 성공 · ${stamp(s.last_success_at*1000)}`));
   if(Number.isInteger(s.last_received_count)&&Number.isInteger(s.last_matched_count)){
    detail.append(node('p','source-result',`마지막 성공 페이지 · 응답 ${s.last_received_count}개 / 조건 통과 ${s.last_matched_count}개`));
    if(s.last_review_count>0)detail.append(node('p',null,`공식 검토 보류 ${s.last_review_count}개 · 피드에는 표시되지 않아요.`));
    else if(s.last_matched_count===0)detail.append(node('p',null,'이 페이지에는 수집 조건과 기간에 맞는 게시물이 없었어요.'));
   }else detail.append(node('p',null,'상세 건수는 다음 수집 성공부터 표시해요.'));
  }else detail.append(node('p',null,'아직 수집 성공 기록이 없어요.'));
  if(historyNote&&!error){
   row.append(node('p','source-last','과거 수집 범위 미확인'));
   detail.append(node('p',null,'과거 자료를 모두 가져왔는지 확인되지 않아 과거 조회를 멈췄어요.'+(paused?'':' 최신 글은 계속 확인해요.')));
  }else if(s.last_error_code){
   const code=s.last_error_code;
   const details=node('details');details.append(node('summary',null,'오류 상세'),node('code',null,code));detail.append(details);
  }
  if(!paused&&!attention&&s.next_due_at)detail.append(node('p',null,(s.next_due_at*1000<=Date.now()?'실행 순서 대기 · ':'다음 조회 가능 · ')+stamp(s.next_due_at*1000)));
  host.append(row);if(focused===s.source)toggle.focus({preventScroll:true});
 }
}
async function refreshSources(options={}){
 if(role==='owner')refreshYouTubeStatus();
 const button=$('#refresh-status');button.disabled=true;if(!options.preserveMessage)$('#status-message').textContent='상태를 불러오는 중…';
 try{
  states=await fetchSourceState();renderSources();if(!options.preserveMessage)$('#status-message').textContent=live?'갱신 '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}):'로컬 저장본이에요. 실제 운영 상태와 다를 수 있어요.';
 }catch(error){if(error.message!=='auth'&&error.message!=='stale')$('#status-message').textContent='상태 조회에 실패했어요. 다시 시도해 주세요. 아래는 이전 조회 결과예요.';}
 finally{button.disabled=false;}
}
async function load(){
 if(live)return loadLive();
 $('#refresh').disabled=true;$('#notice').textContent='';
 if(!loaded)$('#gallery').replaceChildren(...Array.from({length:6},()=>{const e=node('div','skeleton');e.setAttribute('aria-hidden','true');return e;}));
 try{const response=await fetch('/api/samples');if(!response.ok)throw Error('feed');const data=await response.json();if(!Array.isArray(data.posts))throw Error('shape');posts=[...data.posts].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||a.id.localeCompare(b.id));collectedAt=data.collectedAt;loaded=true;
 updateLocalAuthors();
 try{states=await fetchSourceState();}catch{states=[];$('#notice').textContent='게시물은 불러왔지만 수집 상태는 확인하지 못했어요.';}
 render();renderSources();syncUrl();
 }catch{if(!loaded){$('#gallery').replaceChildren();$('#count').textContent='목록 조회 실패';}$('#notice').textContent='목록을 불러오지 못했어요. 목록 새로고침으로 다시 시도해 주세요.';}finally{$('#refresh').disabled=false;$('#gallery').setAttribute('aria-busy','false');}
}
// Restore every filter from an address: first load and browser history.
function applyQuery(q){
 const pick=(name,values,fallback='all')=>values.includes(q.get(name))?q.get(name):fallback;
 platform=q.get('media')==='youtube'?'youtube':pick('platform',['x','instagram']);const youtube=platform==='youtube';
 if(!youtube)media=pick('media',['all','video'],'image');
 youtubeFormat=youtube?pick('youtubeFormat',['shorts','regular']):'all';
 youtubeCategory=youtube?pick('youtubeCategory',['fancam','appearance','cosmo_live','official','fan_edit','other']):'all';
 $('#kind').value=pick('kind',kindChoices());
 $('#sort').value=pick('sort',['oldest'],'newest');
 $('#month').value=/^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(q.get('date')||'')?q.get('date'):'';
 const wanted=(q.get('author')||'').toLowerCase(),valid=!youtube&&/^(x:[a-z0-9_]{1,15}|instagram:[a-z0-9_.]{1,30})$/.test(wanted)&&(platform==='all'||wanted.startsWith(platform+':'));
 if(valid&&![...$('#author').options].some(o=>o.value===wanted))$('#author').append(new Option('@'+wanted.split(':')[1],wanted));
 $('#author').value=valid?wanted:'all';
}
applyQuery(params);
$('#filter-toggle').addEventListener('click',()=>{const open=$('#filter-toggle').getAttribute('aria-expanded')!=='true';$('#filter-toggle').setAttribute('aria-expanded',String(open));$('.filters').dataset.open=String(open);});
document.querySelectorAll('[data-sort]').forEach(b=>b.addEventListener('click',()=>{$('#sort').value=b.dataset.sort;changeFilters();}));
$('#month').addEventListener('change',()=>{changeFilters();});
$('#clear-month').addEventListener('click',()=>{$('#month').value='';changeFilters();$('#month').focus();});
function closeMonth(focus=false){$('#month-panel').hidden=true;$('#month-trigger').setAttribute('aria-expanded','false');if(focus)$('#month-trigger').focus();}
$('#month-trigger').addEventListener('click',()=>{const open=$('#month-panel').hidden;$('#month-panel').hidden=!open;$('#month-trigger').setAttribute('aria-expanded',String(open));if(open)$('#month').focus();});
document.addEventListener('click',event=>{if(!event.target.closest('.month-filter'))closeMonth();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('#month-panel').hidden){event.preventDefault();closeMonth(true);}});
$('.month-filter').addEventListener('focusout',event=>{if(!event.currentTarget.contains(event.relatedTarget))closeMonth();});
$('#youtube-feed-category').addEventListener('change',()=>{youtubeCategory=$('#youtube-feed-category').value;changeFilters();});
$('#youtube-feed-format').addEventListener('change',()=>{youtubeFormat=$('#youtube-feed-format').value;changeFilters();});
document.querySelectorAll('[data-media]').forEach(b=>b.addEventListener('click',()=>{media=b.dataset.media;changeFilters();}));
document.querySelectorAll('[data-platform]').forEach(b=>b.addEventListener('click',()=>{if(platform===b.dataset.platform)return;platform=b.dataset.platform;keepKind();$('#author').value='all';updateAuthorChoices(live?undefined:localAuthors());changeFilters();}));
for(const id of ['#kind','#author'])$(id).addEventListener('change',()=>{changeFilters();});$('#reset').addEventListener('click',()=>{media='image';youtubeFormat=youtubeCategory='all';$("#month").value='';$('#kind').value=$('#author').value='all';changeFilters();});$('#refresh').addEventListener('click',load);$('#open-status').addEventListener('click',()=>{$('#source-dialog').showModal();refreshSources();});$('#refresh-status').addEventListener('click',refreshSources);$('#close-status').addEventListener('click',()=>$('#source-dialog').close());
load();

async function management(path,body,method='POST'){const response=await fetch(path,{method,headers:{'Content-Type':'application/json','X-Management-Action':'manage'},body:JSON.stringify(body)});if(!response.ok){if(response.status===401||response.status===403){demote();throw Error('관리자 로그인이 필요해요.');}const messages={400:'게시물 URL과 확인 항목을 확인해 주세요.',422:'공개된 영상인지 확인해 주세요.',429:'요청이 많아요. 1분 뒤 다시 시도해 주세요.',503:'연결 설정이나 API 할당량을 확인해 주세요.',409:'수집 상태가 바뀌었거나 전체 수집이 중지돼 있어요. 상태를 확인하고 다시 시도해 주세요.'};throw Error(messages[response.status]||'저장하지 못했어요. 잠시 후 다시 시도해 주세요.');}return response.json();}
$('#manual-form').addEventListener('submit',async e=>{e.preventDefault();const button=$('#manual-submit'),generation=roleGeneration;button.disabled=true;$('#management-message').textContent='등록하고 있어요…';try{if(await submitYouTube(generation))return;const result=await management('/api/manual-posts',{url:$('#manual-url').value});if(generation!==roleGeneration)return;$('#management-message').textContent=result.state?(result.enabled?'링크를 저장했어요. 아래에서 사진 조회 상태를 확인할 수 있어요.':'원문 링크를 등록했어요.'):'이미 저장된 게시물이에요. 검토 상태와 필터에 따라 피드에 표시돼요.';$('#manual-url').value='';manualOffset=0;if($('#manual-records').open)await refreshManual();else $('#manual-records').open=true;await load();}catch(error){if(generation===roleGeneration)$('#management-message').textContent=error.message;}finally{button.disabled=false;}});

const managementTabs=[...document.querySelectorAll('.management-tabs [role=tab]')];
function selectManagementTab(tab){stopManualRefresh();managementTabs.forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!active;});$('.management-body').scrollTop=0;if(manualVisible())refreshManual();}
managementTabs.forEach((tab,index)=>{tab.addEventListener('click',()=>selectManagementTab(tab));tab.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight'||event.key==='ArrowLeft')next=managementTabs[1-index];if(event.key==='Home')next=managementTabs[0];if(event.key==='End')next=managementTabs[1];if(next){event.preventDefault();selectManagementTab(next);next.focus();}});});
applyRole();detectRole().then(()=>{const target=params.get('manage');if(role==='owner'&&['collection','tools'].includes(target)){$('#source-dialog').showModal();selectManagementTab($(target==='tools'?'#tools-tab':'#collection-tab'));refreshSources();}});
const manualMessages={youtube_kept:'유튜브 탭에 표시 중이에요.',youtube_pending:'유튜브 검토함에서 확인해 주세요.',youtube_held:'보류한 영상이에요.',youtube_excluded:'제외한 영상이에요.',pending:'사진 조회를 기다리고 있어요.',starting:'사진을 불러오고 있어요.',waiting:'사진을 불러오고 있어요.',ready:'사진을 불러왔어요.',no_media:'가져올 수 있는 사진·썸네일이 없어요.',existing:'이미 수집된 자료예요. 기존 검토 상태를 따릅니다.'};
const manualErrors={not_configured:'사진 조회 연결을 확인해야 해요.',provider_access:'사진 조회 서비스의 접근 권한을 확인해야 해요.',not_found:'게시물을 찾을 수 없어요.',unavailable:'비공개이거나 접근할 수 없는 게시물이에요.',rate_limited:'조회 요청이 많아요. 잠시 후 다시 시도해 주세요.',start_uncertain:'조회 요청 결과를 확인하지 못했어요. 다시 시도하면 새 조회가 실행됩니다.',run_timeout:'사진 조회가 지연되고 있어요. 다시 시도해 주세요.',invalid_response:'게시물의 사진 정보를 확인하지 못했어요.'};
function manualVisible(){return role==='owner'&&$('#source-dialog').open&&!$('#tools-panel').hidden&&$('#manual-records').open;}
function stopManualRefresh(){clearTimeout(manualTimer);manualVersion++;manualController?.abort();manualController=null;}
async function refreshManual(){
 stopManualRefresh();if(!manualVisible())return;const version=manualVersion,generation=roleGeneration;manualController=new AbortController();
 try{
  const response=await fetch('/api/manual-posts?offset='+manualOffset,{signal:manualController.signal});if(response.status===401||response.status===403){demote();return;}if(!response.ok)throw Error();const data=await response.json();
  if(version!==manualVersion||generation!==roleGeneration||!manualVisible())return;
  const focused=document.activeElement?.closest('[data-manual-id]')?.dataset.manualId;let changed=false;
  const rows=data.posts.map(p=>{
   if(manualStates.has(p.id)&&manualStates.get(p.id)!==p.state+':'+p.updatedAt&&['ready','no_media','existing'].includes(p.state))changed=true;manualStates.set(p.id,p.state+':'+p.updatedAt);
   const row=node('div','manual-row'),info=node('div','manual-info'),link=node('a','manual-link',p.url);link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';info.append(link,node('p','muted',p.state==='failed'?(manualErrors[p.error]||'사진을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.'):manualMessages[p.state]));row.append(info);
   if(p.platform!=='youtube'&&['ready','no_media','failed'].includes(p.state)){
    const button=node('button','manual-retry',p.state==='ready'?'사진 새로고침':'다시 시도');button.type='button';button.dataset.manualId=p.id;if(p.state==='ready'){button.classList.add('modal-icon');button.setAttribute('aria-label','사진 새로고침');button.title='사진 새로고침';button.replaceChildren($('#manual-refresh svg').cloneNode(true));}button.disabled=!data.enabled||p.retryAfter>0;if(p.retryAfter>0)button.title='잠시 후 다시 시도할 수 있어요.';
    button.addEventListener('click',async()=>{button.disabled=true;const generation=roleGeneration;try{await management('/api/manual-posts',{url:p.url,retry:true});if(generation===roleGeneration)await refreshManual();}catch(error){if(generation===roleGeneration)$('#manual-notice').textContent=error.message;}finally{if(button.isConnected)button.disabled=false;}});row.append(button);
   }return row;
  });
  $('#manual-list').replaceChildren(...rows);$('#manual-notice').textContent=!data.enabled?'사진 자동 조회가 중지되어 있어요.':!rows.length?'등록한 자료가 없어요. 위에 게시물 URL을 넣어 주세요.':'';
  manualNext=data.nextOffset;$('#manual-prev').hidden=manualOffset===0;$('#manual-next').hidden=manualNext===null;
  if(focused){const next=[...$('#manual-list').querySelectorAll('[data-manual-id]')].find(b=>b.dataset.manualId===focused&&!b.disabled);(next??$('#manual-refresh')).focus();}
  if(changed)await load();
  if(data.enabled&&data.posts.some(p=>['pending','starting','waiting'].includes(p.state)||p.retryAfter>0)&&version===manualVersion&&manualVisible())manualTimer=setTimeout(refreshManual,5000);
 }catch{if(version===manualVersion&&generation===roleGeneration)$('#manual-notice').textContent='등록 상태를 불러오지 못했어요. 상태 새로고침을 눌러 주세요.';}
}
$('#manual-refresh').addEventListener('click',refreshManual);
$('#manual-prev').addEventListener('click',()=>{manualOffset=Math.max(0,manualOffset-5);refreshManual();});
$('#manual-next').addEventListener('click',()=>{if(manualNext!==null){manualOffset=manualNext;refreshManual();}});
$('#source-dialog').addEventListener('close',stopManualRefresh);

$('#manual-records').addEventListener('toggle',()=>{if(manualVisible())refreshManual();else stopManualRefresh();});
$('#open-status').addEventListener('click',()=>{if(manualVisible())refreshManual();});

let youtubeDraft=null;
$('#manual-url').addEventListener('input',()=>{youtubeDraft=null;$('#youtube-preview').replaceChildren();$('#youtube-preview').hidden=true;$('#manual-submit').textContent='게시물 등록';});
async function submitYouTube(generation){
 const url=$('#manual-url').value.trim();let host;try{host=new URL(url).hostname;}catch{return false;}
 if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(host))return false;
 if(!youtubeDraft||youtubeDraft.url!==url){
  const data=await management('/api/youtube/preview',{url});if(generation!==roleGeneration||url!==$('#manual-url').value.trim())return true;
  const box=$('#youtube-preview');box.replaceChildren();box.hidden=false;
  if(data.thumbnailUrl){const img=node('img');img.src=data.thumbnailUrl;img.alt=data.title;img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove());box.append(img);}
  box.append(node('p','youtube-title',data.title),node('p','muted',data.channelTitle+' · '+stamp(data.publishedAt)+' · '+Math.floor(data.durationSeconds/60)+':'+String(data.durationSeconds%60).padStart(2,'0')));
  if(data.existing){const a=node('a','metadata-export','유튜브 검토함에서 확인');a.href='/admin/youtube';box.append(a);$('#management-message').textContent='이미 저장된 영상이에요. 기존 검토 상태를 유지합니다.';return true;}
  const label=node('label',null,'영상 종류'),select=node('select');select.id='youtube-category';select.append(new Option('개인 직캠','fancam'),new Option('외부 출연','appearance'),new Option('COSMO 라이브','cosmo_live'),new Option('공식 콘텐츠','official'),new Option('기타','other'));label.append(select);
  const formatLabel=node('label',null,'영상 형식'),format=node('select');format.id='youtube-format';format.append(new Option('일반 영상','regular'),new Option('Shorts','shorts'));format.value=new URL(url).pathname.startsWith('/shorts/')?'shorts':'regular';formatLabel.append(format);
  const confirm=node('label','youtube-confirm'),check=node('input');check.type='checkbox';check.id='youtube-confirm';confirm.append(check,document.createTextNode('서연이 출연한 영상이며 선택한 종류와 형식이 맞습니다.'));box.append(label,formatLabel,confirm);
  youtubeDraft={url,requestId:crypto.randomUUID()};$('#manual-submit').textContent='유튜브에 등록';$('#management-message').textContent='내용을 확인한 뒤 등록해 주세요.';select.focus();return true;
 }
 if(!$('#youtube-confirm').checked){$('#management-message').textContent='서연 출연과 영상 형식을 확인해 주세요.';$('#youtube-confirm').focus();return true;}
 const result=await management('/api/youtube/posts',{...youtubeDraft,category:$('#youtube-category').value,format:$('#youtube-format').value,confirmedAppearance:true});if(generation!==roleGeneration)return true;
 $('#management-message').textContent=result.existing?'이미 저장된 영상이에요. 유튜브 검토함에서 확인해 주세요.':'유튜브에 등록했어요.';
 $('#manual-url').value='';youtubeDraft=null;$('#youtube-preview').replaceChildren();$('#youtube-preview').hidden=true;$('#manual-submit').textContent='게시물 등록';manualOffset=0;if($('#manual-records').open)await refreshManual();else $('#manual-records').open=true;await load();return true;
}
// The date text overlay listens for input. A hash-only step (skip link) keeps the current list.
window.addEventListener('popstate',()=>{if(location.search===shownQuery)return;applyQuery(new URLSearchParams(location.search));$('#month').dispatchEvent(new Event('input',{bubbles:true}));scrollToList();load();});

async function refreshYouTubeStatus(){
 const generation=roleGeneration;if(role!=='owner')return;
 try{const response=await fetch('/api/youtube/status');if(response.status===401||response.status===403){demote();return;}if(!response.ok)throw Error();const s=await response.json();if(role!=='owner'||generation!==roleGeneration)return;
 const backfill=(s.sources||[]).filter(source=>source.backfill_handle);
 const history=backfill.length?' · 과거 직캠 '+backfill.filter(source=>!source.enabled&&source.window_start>=source.backfill_until).length+'/'+backfill.length+'채널 완료'+(s.pending>=20?' (검토 후 계속)':''):'';
 const issue=s.last_error_code?' · 수집 연결 확인이 필요해요.':'';
 $('#youtube-status').textContent=(s.collectionEnabled?'자동 수집 사용':'자동 수집 중지')+' · 미검토 '+s.pending+'건'+history+issue+' · 마지막 정보 갱신 '+(s.last_refresh_at?stamp(s.last_refresh_at*1000):'기록 없음');
 }catch{if(role==='owner'&&generation===roleGeneration)$('#youtube-status').textContent='수집 상태를 불러오지 못했어요. 새로고침해 주세요.';}
}
$('#youtube-channel-form').addEventListener('submit',async e=>{e.preventDefault();if(role!=='owner')return;const b=e.submitter,generation=roleGeneration;b.disabled=true;try{const r=await management('/api/youtube/channels',{channel:$('#youtube-channel').value.trim()});if(role!=='owner'||generation!==roleGeneration)return;$('#youtube-channel').value='';await refreshYouTubeStatus();$('#youtube-status').textContent=r.title+' 채널을 추가했어요.';}catch(e){if(role==='owner'&&generation===roleGeneration)$('#youtube-status').textContent=e.message;}finally{b.disabled=false;}});
$('#youtube-retry').addEventListener('click',async()=>{if(role!=='owner')return;const b=$('#youtube-retry'),generation=roleGeneration;b.disabled=true;try{await management('/api/youtube/resume',{});if(role!=='owner'||generation!==roleGeneration)return;await refreshYouTubeStatus();$('#youtube-status').textContent='다음 예약 실행에서 연결을 다시 확인해요.';}catch(e){if(role==='owner'&&generation===roleGeneration)$('#youtube-status').textContent=e.message;}finally{b.disabled=false;}});
