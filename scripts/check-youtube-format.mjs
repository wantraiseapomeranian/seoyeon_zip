import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {testDatabase} from '../tests/helpers/d1.mjs';
import {readFeed} from '../src/feed.mjs';
const {DB,sqlite}=testDatabase();
for(let n=0;n<53;n++){
 const format=n<3?'shorts':'regular',id=String(n).padStart(11,'0');
 sqlite.prepare("INSERT INTO youtube_videos(video_id,metadata_json,metadata_fetched_at,decision,category,format) VALUES(?,?,unixepoch(),'kept',?,?)").run(id,JSON.stringify({title:(n===0?'서연 직캠':n===1?'Official MV':n===2?'261017 출국':n===52?'서연 코스모 라이브':format==='shorts'?'짧게 보는 무대':'무대 전체 영상')+' '+n,channelTitle:'검증용 채널',publishedAt:'2026-09-20T00:00:00.000Z',durationSeconds:format==='shorts'?200:30,thumbnailUrl:'https://i.ytimg.com/fixture.jpg'}),n===0?'fancam':n===1?'official':n===2?'other':n===52?'cosmo_live':'appearance',format);
}
let failShorts=false,delayShorts=false;
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://local');
 if(url.pathname==='/api/feed'){
  if(url.searchParams.get('youtubeFormat')==='shorts'){
   if(delayShorts)await new Promise(r=>setTimeout(r,250));
   if(failShorts){res.writeHead(503).end();return;}
  }
  try{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(await readFeed(DB,url.searchParams)));}catch(e){res.writeHead(e.status??500).end();}return;
 }
 if(url.pathname.startsWith('/api/')){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(url.pathname==='/api/session'?{role:'visitor'}:{sources:[]}));return;}
 const file=url.pathname.slice(1)||'feed.html';
 if(!/^[\w-]+\.(html|css|js)$/.test(file)){res.writeHead(404).end();return;}
 try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(readFileSync('validation/'+file));}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:'chrome',headless:true});
mkdirSync('.local/youtube-format',{recursive:true});
try{for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://i.ytimg.com/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#bcdde9"/></svg>'}));
 const count=async n=>{await page.waitForFunction(n=>document.querySelector('#count').textContent===n+'개 게시물'&&document.querySelector('#gallery').getAttribute('aria-busy')==='false',n);};
 const openFilters=async()=>{if(width<=600){assert.equal(await page.locator('#filter-toggle').isVisible(),true);if(await page.locator('#filter-toggle').getAttribute('aria-expanded')==='false')await page.locator('#filter-toggle').click();}};
 const format=page.getByRole('combobox',{name:'유튜브 영상 형식',exact:true}),category=page.getByRole('combobox',{name:'유튜브 분류',exact:true});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?data=live');await count(0);
 assert.equal(await page.locator('#youtube-formats').isVisible(),false);
 await page.getByRole('button',{name:'유튜브',exact:true}).click();await count(53);
 assert.equal(await page.locator('#youtube-formats').isVisible(),width>600,'mobile YouTube filters start collapsed like photo/video');
 const layout=await page.locator('.card').first().evaluate(card=>({fit:getComputedStyle(card.querySelector('.photo-frame img')).objectFit,card:card.getBoundingClientRect().toJSON(),buttons:[...card.querySelectorAll('.feed-actions .icon-button')].map(e=>e.getBoundingClientRect().toJSON()),hint:card.querySelector('.feed-actions .via').getBoundingClientRect().toJSON(),frame:card.querySelector('.photo-frame').getBoundingClientRect().toJSON()}));
 // The scaled thumbnail paints in the positioned layer, so both halves of the play mark must sit above it.
 assert.deepEqual(await page.locator('.photo-frame').first().evaluate(async e=>{await e.querySelector('img').decode();return ['::before','::after'].map(p=>getComputedStyle(e,p).zIndex);}),['1','1'],'play mark stays above the thumbnail');
 assert.equal(layout.fit,'cover','YouTube thumbnails fill the 16:9 frame');
 if(width<=600){assert.ok(layout.buttons.every(b=>b.width>=44&&b.height>=44),'card actions are 44px on phones: '+JSON.stringify(layout.buttons));assert.ok(layout.buttons[0].right<=layout.buttons[1].left&&layout.hint.right<=layout.buttons[0].left&&layout.buttons[0].top>=layout.frame.bottom&&layout.buttons[1].right<=layout.card.right+10,'card actions do not overlap: '+JSON.stringify(layout));}
 await page.screenshot({path:'.local/youtube-format/cards-'+width+'.png'});
 if(width<=600){assert.equal(await page.locator('#filter-toggle').getAttribute('aria-controls'),'youtube-formats');await openFilters();assert.equal(await page.locator('#youtube-formats').isVisible(),true);await page.locator('#filter-toggle').click();assert.equal(await page.locator('#youtube-formats').isVisible(),false);await openFilters();}else assert.equal(await page.locator('#filter-toggle').isVisible(),false);
 assert.equal(await category.count(),1,'category uses a native select');assert.equal(await format.count(),1,'format uses a native select');assert.equal(await format.inputValue(),'all');
 await format.selectOption('shorts');await count(3);assert.equal(await page.locator('.card').count(),3);assert.ok(new URL(page.url()).searchParams.get('youtubeFormat')==='shorts');
 assert.equal(await page.locator('#load-more').isVisible(),false);
 assert.equal(await page.locator('#aux-filters').isVisible(),false);

 await page.reload();await count(3);await openFilters();assert.equal(await format.inputValue(),'shorts');
 await category.selectOption('fancam');await count(1);assert.equal(await format.inputValue(),'shorts');
 assert.equal(new URL(page.url()).searchParams.get('youtubeCategory'),'fancam');
 await page.reload();await count(1);if(width<=600){assert.equal(await page.locator('#youtube-formats').isVisible(),false);assert.equal(await page.locator('#filter-toggle').textContent(),'필터 · 2');await page.screenshot({path:'.local/youtube-format/collapsed-'+width+'.png',fullPage:true});}await openFilters();assert.equal(await category.inputValue(),'fancam');
 await page.screenshot({path:'.local/youtube-format/category-'+width+'.png',fullPage:true});
 await format.selectOption('regular');await count(0);assert.equal(await page.locator('#empty').isVisible(),true);
 await page.getByRole('button',{name:'필터 초기화',exact:true}).click();await count(53);assert.equal(await category.inputValue(),'all');
 await category.selectOption('appearance');await count(49);assert.equal(await page.locator('.card').count(),48);
 await page.getByRole('button',{name:'더 보기',exact:true}).click();await count(49);assert.equal(await page.locator('.card').count(),49);
 await page.getByRole('button',{name:'전체',exact:true}).click();await count(0);assert.equal(new URL(page.url()).searchParams.has('youtubeCategory'),false);if(width<=600){assert.equal(await page.locator('#aux-filters').isVisible(),true);assert.equal(await page.locator('#filter-toggle').getAttribute('aria-controls'),'aux-filters');assert.equal(await page.locator('#filter-toggle').textContent(),'필터');}
 await page.getByRole('button',{name:'유튜브',exact:true}).click();await count(49);assert.equal(await category.inputValue(),'appearance');
 assert.ok((await category.locator('option').allTextContents()).includes('팬 편집'));await category.selectOption('fan_edit');await count(0);for(const value of ['cosmo_live','official','other']){await category.selectOption(value);await count(1);}
 await category.selectOption('all');await count(53);await format.selectOption('shorts');await count(3);
 await format.focus();
 await format.press('End');await count(50);assert.equal(await page.locator('.card').count(),48);
 await page.getByRole('button',{name:'더 보기',exact:true}).click();await count(50);assert.equal(await page.locator('.card').count(),50);
 assert.equal(await page.locator('#load-more').isVisible(),false);
 await page.getByRole('button',{name:'전체',exact:true}).click();await count(0);
 assert.equal(await page.locator('#youtube-formats').isVisible(),false);assert.equal(new URL(page.url()).searchParams.has('youtubeFormat'),false);
 await page.getByRole('button',{name:'유튜브',exact:true}).click();await count(50);
 delayShorts=true;await format.selectOption('shorts');await format.selectOption('regular');await count(50);await page.waitForTimeout(350);await count(50);delayShorts=false;
 failShorts=true;await format.selectOption('shorts');await page.getByText('목록 조회 실패',{exact:true}).waitFor();assert.equal(await format.inputValue(),'shorts');
 failShorts=false;await page.getByRole('button',{name:'목록 새로고침',exact:true}).click();await count(3);
 await page.getByRole('button',{name:/게시일 선택/}).click();await page.getByLabel('게시일 (한국시간)',{exact:true}).fill('2026-09-21');await count(0);
 assert.equal(await page.locator('#empty').isVisible(),true);
 await page.getByRole('button',{name:'필터 초기화',exact:true}).click();await count(53);
 assert.equal(await page.getByRole('button',{name:'유튜브',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await format.count(),1,'format uses a native select');assert.equal(await format.inputValue(),'all');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);console.log('PASS '+width+': actual SQL, format counts, paging, reload, tab scope, stale response, retry and reset');await page.close();
}}finally{await browser.close();server.closeAllConnections();server.close();sqlite.close();}
