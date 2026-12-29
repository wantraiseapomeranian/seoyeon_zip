import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { testDatabase } from '../tests/helpers/d1.mjs';
import { handleApi } from '../src/worker.mjs';

async function confirmDecision(page){await page.locator('.decision-dialog[open]').waitFor();const saved=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().includes('/api/admin/'));await page.getByRole('button',{name:'판단 저장',exact:true}).click();assert.equal((await saved).status(),200);await page.locator('.decision-dialog').waitFor({state:'detached'});}
const {sqlite,DB}=testDatabase();

// Local-only harness: exercises the real router/SQL; production Access is tested separately.
const server=createServer(async(req,res)=>{
  if(req.headers.host!=='127.0.0.1:4178'){res.writeHead(403).end();return;}
  const path=new URL(req.url,'http://127.0.0.1:4178').pathname;
  try{
    if(path.startsWith('/api/')){const chunks=[];for await(const chunk of req)chunks.push(chunk);const response=await handleApi(new Request('http://127.0.0.1:4178'+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}),{DB},{actor:{id:'owner@example.test'}});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;}
    const file=path==='/admin/instagram'?'instagram.html':path.slice(1);
    if(!['instagram.html','instagram.js','instagram.css','feed.css','review-gallery.js','review-filters.js','review-decision.js','review-focus.js','review-history.css','feed.html','feed.js'].includes(file)){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'});res.end(readFileSync('validation/'+file));
  }catch(error){res.writeHead(500).end(error.message);}
});
await new Promise(resolve=>server.listen(4178,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({headless:true,channel:'chrome'});
  // The sample photo addresses do not exist, so serve a picture instead of depending on the network.
  const context=await browser.newContext(),picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
  await context.route(/cdninstagram\.com|pbs\.twimg\.com/,route=>route.fulfill({contentType:'image/png',body:picture}));
  const page=await context.newPage();const errors=[];page.setDefaultTimeout(10_000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4178/admin/instagram');await page.waitForSelector('#empty:not([hidden])');
  await page.click('#open-import');await page.fill('#json',JSON.stringify([{shortCode:'Example_123',ownerUsername:'sample_author',caption:'윤서연 tripleS · 미리보기 검증용 예시\n<script>alert(1)</script>',timestamp:'2026-09-10T00:00:00Z',childPosts:[{type:'Image',displayUrl:'https://scontent.cdninstagram.com/one.jpg'},{type:'Image',displayUrl:'https://scontent.cdninstagram.com/two.jpg'}]}]));await page.click('#import-submit');await page.waitForSelector('.review-card');
  assert.equal(await page.locator('.review-caption script').count(),0);await page.getByRole('button',{name:'게시물 사진 다음',exact:true}).click();assert.equal(await page.locator('.photo-count').textContent(),'2 / 2');await page.getByRole('button',{name:'게시물 사진 확대',exact:true}).click();await page.waitForSelector('.photo-dialog[open]');await page.keyboard.press('Escape');
  for(const width of [1440,390]){await page.setViewportSize({width,height:950});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:`.local/instagram-${width}.png`});}
  {
   const post=JSON.parse(sqlite.prepare("SELECT data FROM instagram_review WHERE code='Example_123' AND status='pending'").get().data);
   const image=post.images[0],xImage='https://pbs.twimg.com/media/crop-check.jpg';
   sqlite.prepare("INSERT OR REPLACE INTO x_fingerprints(url,hash,dhash,width,height) VALUES(?,'crop-ig','0000000000000000',510,680)").run(image);
   sqlite.prepare('INSERT INTO posts VALUES(?,?)').run('x:990001',JSON.stringify({id:'x:990001',platformPostId:'990001',authorHandle:'cropcheck',canonicalUrl:'https://x.com/cropcheck/status/990001',publishedAt:post.publishedAt,media:[{kind:'image',previewUrl:xImage}]}));
   sqlite.prepare("INSERT INTO x_fingerprints(url,hash,dhash,width,height,crop_3_4,crop_4_5) VALUES(?,'crop-x','ffffffffffffffff',400,600,NULL,NULL)").run(xImage);
     sqlite.prepare("INSERT INTO x_fingerprints(url,hash,dhash,width,height) VALUES(?,'crop-ig2','00000000ffffffff',510,680)").run(post.images[1]);
     sqlite.prepare("UPDATE posts SET data=json_set(data,'$.publishedAt','2020-01-01T00:00:00Z') WHERE id='x:990001'").run();await page.reload();await page.getByText(/전후 3일에 모은 X 사진 없음/).waitFor();
     sqlite.prepare("UPDATE posts SET data=json_set(data,'$.publishedAt',?) WHERE id='x:990001'").run(post.publishedAt);
     sqlite.prepare("UPDATE x_fingerprints SET crop_3_4='ffffffffffffffff',crop_4_5='ffffffffffffffff' WHERE url=?").run(xImage);
     await page.reload();await page.getByText(/사진 2장을 X 사진 1장과 비교 · 일치 없음/).waitFor();
     sqlite.prepare('DELETE FROM x_fingerprints WHERE url=?').run(post.images[1]);sqlite.prepare('UPDATE x_fingerprints SET crop_3_4=NULL,crop_4_5=NULL WHERE url=?').run(xImage);
     await page.reload();const waiting=page.locator('[data-review-id="Example_123"]');await waiting.getByText(/X 사진 1장 아직 비교 전/).waitFor();assert.doesNotMatch(await waiting.innerText(),/일치 없음/);
     sqlite.prepare("UPDATE instagram_review SET data=json_remove(data,'$.publishedAt')").run();await page.reload();await waiting.getByText(/잘린 사진 비교 제외 1장/).waitFor();assert.doesNotMatch(await waiting.innerText(),/일치 없음/);
     sqlite.prepare("UPDATE instagram_review SET data=json_set(data,'$.publishedAt',?)").run(post.publishedAt);
     sqlite.prepare("UPDATE x_fingerprints SET crop_3_4='0000000000000001',crop_4_5='ffffffffffffffff' WHERE url=?").run(xImage);
   await page.reload();const card=page.locator(`[data-review-id="Example_123"]`);
   await card.getByText('X 같은 사진 후보',{exact:true}).waitFor();
   assert.match(await card.innerText(),/X 같은 사진 후보 1장/);assert.match(await card.innerText(),/@cropcheck/);assert.match(await card.innerText(),/직접 비교해 주세요/);assert.doesNotMatch(await card.innerText(),/일치 없음/);
   sqlite.prepare("DELETE FROM x_fingerprints WHERE url IN (?,?)").run(image,xImage);sqlite.prepare("DELETE FROM posts WHERE id='x:990001'").run();await page.reload();await page.waitForSelector('.review-card');
  }
  await page.getByRole('button',{name:'피드에 표시',exact:true}).click();await confirmDecision(page);await page.waitForSelector('#empty:not([hidden])');const feed=await context.newPage();await feed.goto('http://127.0.0.1:4178/feed.html?data=live&source=instagram');await feed.waitForSelector('.card');assert.equal(await feed.locator('.card').count(),1);assert.equal(await feed.locator('.category').first().textContent(),'Instagram');await feed.getByRole('button',{name:'피드 사진 다음',exact:true}).click();assert.equal(await feed.locator('.photo-count').textContent(),'2 / 2');await feed.close();await page.click('[data-status=kept]');await page.waitForSelector('.review-card');
  await page.reload();await page.click('[data-status=kept]');await page.waitForSelector('.review-card');
  await page.getByRole('button',{name:'보류',exact:true}).click();await confirmDecision(page);await page.waitForSelector('#empty:not([hidden])');await page.click('[data-status=held]');await page.waitForSelector('.review-card');
  assert.deepEqual(sqlite.prepare('SELECT action FROM review_audit_log ORDER BY rowid').all().map(r=>r.action),['KEEP','HOLD']);assert.deepEqual(errors,[]);assert.equal(sqlite.prepare('SELECT status FROM instagram_review').get().status,'held');
  console.log('PASS: import, literal untrusted caption, keep, hold, reload persistence, empty state, desktop/mobile overflow.');
}finally{await browser?.close();server.close();sqlite.close();}
