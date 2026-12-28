import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
mkdirSync('.local/photo-viewer',{recursive:true});
try{for(const [width,height,review] of [[320,740,false],[390,844,false],[844,390,false],[1280,900,false],[390,844,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width!==1280}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let fail=false,slow=false;const held=[];
 await page.route('https://photos.test/**',async r=>{if(slow&&r.request().url().includes('/original2')){held.push(r);return;}await r.fulfill(fail&&r.request().url().includes('/original2')?{status:404,body:''}:{contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${r.request().url().endsWith('2')?1600:900}" height="${r.request().url().endsWith('2')?900:1400}"><rect width="100%" height="100%" fill="#8cbcd6"/><circle cx="450" cy="430" r="220" fill="#e5f1f8"/></svg>`});});
 await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main style="margin-top:650px;margin-bottom:1100px;max-width:400px"></main>');
 await page.addStyleTag({content:readFileSync('validation/feed.css','utf8')});if(review)await page.addStyleTag({content:readFileSync('validation/instagram.css','utf8')});
 await page.addScriptTag({content:readFileSync('validation/review-gallery.js','utf8')});
 await page.evaluate(review=>{window.viewer=reviewGallery([1,2,3].map(i=>({src:'https://photos.test/thumb'+i,originalSrc:'https://photos.test/original'+i,kind:'image',url:'https://x.com/sample/status/1'})),{label:'사진',fitToImage:true});if(!review)viewer.element.classList.add('feed-gallery');document.querySelector('main').append(viewer.element);},review);
 await page.locator('.photo-frame').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.photo-frame img').naturalWidth>0);await page.locator('.photo-frame').scrollIntoViewIfNeeded();const before=await page.evaluate(()=>scrollY);
 const frame=await page.locator('.photo-frame').boundingBox();await page.mouse.click(frame.x+frame.width/2,frame.y+frame.height/2);await page.locator('.photo-dialog[open]').waitFor();
 const box=await page.locator('.photo-dialog').boundingBox();assert.ok(box.width>=width-2&&box.height>=height-2,'viewer uses the whole viewport');
 const footerArrows=await page.locator('.photo-viewer-arrow').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:innerWidth-r.right,bottom:innerHeight-r.bottom};}));assert.ok(footerArrows.every(r=>r.bottom>=32&&r.left>=24&&r.right>=24),'footer controls stay clear of rounded screen corners even with zero safe-area insets');
 if(width===1280)assert.ok(footerArrows[0].left>width/2-160&&footerArrows[1].right>width/2-160,'desktop arrows sit together under the photo: '+JSON.stringify(footerArrows));if(width===390)assert.ok(footerArrows[0].left<=32&&footerArrows[1].right<=32,'phone arrows stay within thumb reach');
 const ready=()=>page.waitForFunction(()=>{const im=[...document.querySelectorAll('.photo-viewer-stage img')].at(-1);return im&&!im.hidden&&im.complete&&im.naturalWidth>0;});await ready();
 assert.equal(await page.locator('.photo-viewer-count').textContent(),'1 / 3');await page.getByRole('button',{name:'다음 사진',exact:true}).click();await ready();assert.equal(await page.locator('.photo-viewer-count').textContent(),'2 / 3');
 await page.screenshot({path:`.local/photo-viewer/${review?'review-':''}${width}.png`});
 assert.equal(await page.locator('.photo-dialog').evaluate(e=>e.scrollHeight>e.clientHeight+1),false,'no internal vertical scroll');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.ok((await page.locator('.photo-viewer button').evaluateAll(es=>es.filter(e=>!e.hidden).map(e=>e.getBoundingClientRect().height))).every(h=>h>=44));
 await page.keyboard.press('ArrowRight');await ready();assert.equal(await page.locator('.photo-viewer-count').textContent(),'3 / 3');assert.equal(await page.getByRole('button',{name:'다음 사진',exact:true}).isDisabled(),true);
 await page.locator('.photo-viewer-stage').dispatchEvent('pointerdown',{pointerId:1,isPrimary:true,clientX:50,clientY:100});await page.locator('.photo-viewer-stage').dispatchEvent('pointerup',{pointerId:1,isPrimary:true,clientX:180,clientY:110});await ready();assert.equal(await page.locator('.photo-viewer-count').textContent(),'2 / 3');
 if(width===390&&!review){
  const cdp=await page.context().newCDPSession(page),area=await page.locator('.photo-viewer-stage').boundingBox(),y=area.y+area.height/2;
  for(const [type,x] of [['touchStart',280],['touchMove',190],['touchMove',90],['touchEnd',90]])await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await ready();assert.equal(await page.locator('.photo-viewer-count').textContent(),'3 / 3','browser touch swipe advances photo');await cdp.detach();
  await page.keyboard.press('ArrowLeft');await ready();
  await page.locator('.photo-viewer-stage').dispatchEvent('pointerdown',{pointerId:2,isPrimary:true,clientX:50,clientY:100});await page.locator('.photo-viewer-stage').dispatchEvent('pointercancel',{pointerId:2});await page.locator('.photo-viewer-stage').dispatchEvent('pointerup',{pointerId:2,isPrimary:true,clientX:180,clientY:100});assert.equal(await page.locator('.photo-viewer-count').textContent(),'2 / 3');
 }
 await page.keyboard.press('Escape');assert.equal(await page.locator('.photo-dialog').count(),0);assert.equal(await page.locator('.photo-count').textContent(),'2 / 3');assert.equal(await page.evaluate(()=>document.activeElement.className),'photo-frame');const after=await page.evaluate(()=>scrollY);assert.ok(Math.abs(after-before)<=1,`scroll before=${before} after=${after}`);
 {
  // Outside the photo a mouse click closes; the photo, a drag, the arrow row and touch never do.
  const dialog=page.locator('.photo-dialog'),openAgain=async()=>{await page.locator('.photo-frame').click();await dialog.waitFor();await ready();},wide=width===1280;
  await page.setViewportSize({width:wide?1280:width,height:wide?600:height});await openAgain();
  const spots=await page.evaluate(()=>{const s=document.querySelector('.photo-viewer-stage').getBoundingClientRect(),i=[...document.querySelectorAll('.photo-viewer-stage img')].at(-1),k=Math.min(s.width/i.naturalWidth,s.height/i.naturalHeight),f=document.querySelector('.photo-viewer-footer').getBoundingClientRect();return {cx:s.left+s.width/2,cy:s.top+s.height/2,left:s.left+s.width/2-i.naturalWidth*k/2,top:s.top+s.height/2-i.naturalHeight*k/2,stageTop:s.top,footer:f.top+f.height/2};});
  const background=await dialog.evaluate(e=>getComputedStyle(e).backgroundColor);assert.equal(/rgba\(0, 0, 0, 0\.8\)/.test(background),wide,'only mouse screens show the list dimmed behind: '+background);
  if(wide){
   const cursor=async(x,y)=>{await page.mouse.move(x,y);return dialog.evaluate(e=>getComputedStyle(e.querySelector('.photo-viewer-stage')).cursor);};
   assert.equal(await cursor(spots.left-30,spots.cy),'pointer','the closing area shows a hand');await page.screenshot({path:`.local/photo-viewer/${review?'review-':''}dim.png`});assert.notEqual(await cursor(spots.cx,spots.cy),'pointer');assert.notEqual(await cursor(spots.cx-60,spots.footer),'pointer');
   assert.ok(spots.left>60,'fixture leaves room beside the photo');
   await page.mouse.click(spots.left+12,spots.cy);assert.equal(await dialog.count(),1,'photo click keeps the viewer');
   await page.mouse.move(spots.left-30,spots.cy);await page.mouse.down();await page.mouse.move(spots.left-30,spots.cy+30);await page.mouse.up();assert.equal(await dialog.count(),1,'drag keeps the viewer');
   await page.mouse.click(spots.cx-60,spots.footer);assert.equal(await dialog.count(),1,'near miss beside an arrow keeps the viewer');
   await page.mouse.click(spots.left-30,spots.cy);assert.equal(await dialog.count(),0,'click beside the photo closes');assert.equal(await page.evaluate(()=>document.activeElement.className),'photo-frame');
   await openAgain();await page.mouse.click(spots.cx,20);assert.equal(await dialog.count(),0,'click on the empty top bar closes');
  }else{
   const y=spots.top-spots.stageTop>20?spots.stageTop+8:20;await page.touchscreen.tap(spots.cx,y);await page.waitForTimeout(100);assert.equal(await dialog.count(),1,'tap outside the photo keeps the viewer');
   await page.keyboard.press('Escape');
  }
  await page.setViewportSize({width,height});
 }
 if(width===390&&!review){
  const fresh=async suffix=>{await page.evaluate(suffix=>{viewer.destroy();window.viewer=reviewGallery([{src:'https://photos.test/thumb2',originalSrc:'https://photos.test/original2?'+suffix,kind:'image'}]);viewer.element.classList.add('feed-gallery');document.querySelector('main').replaceChildren(viewer.element);},suffix);await page.waitForFunction(()=>document.querySelector('.photo-frame img').naturalWidth>0);};
  const previewShown=async message=>{await page.waitForFunction(()=>document.querySelector('.photo-viewer-stage img:not([hidden])')?.naturalWidth>0,null,{timeout:3000}).catch(()=>{});assert.deepEqual(await page.locator('.photo-viewer-stage img:not([hidden])').evaluateAll(es=>es.map(e=>new URL(e.src).pathname)),['/thumb2'],message);};
  const onTop=selector=>page.locator(selector).evaluate(async e=>{await Promise.all(e.getAnimations().map(a=>a.finished));const b=e.getBoundingClientRect();return getComputedStyle(e).opacity==='1'&&document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)===e;});
  fail=true;await fresh('failure');await page.locator('.photo-frame').click();await page.getByRole('button',{name:'다시 불러오기',exact:true}).waitFor();await previewShown('failed original keeps the small photo');fail=false;await page.getByRole('button',{name:'다시 불러오기',exact:true}).click();await ready();assert.equal(await page.evaluate(()=>document.activeElement.className),'photo-viewer-stage');
  await page.locator('.photo-close').click();
  await fresh('timeout');await page.clock.install();slow=true;await page.locator('.photo-frame').click();await previewShown('small photo shows while the original loads');assert.equal(await onTop('.photo-viewer-status'),true,'loading notice stays readable over the photo');
  await page.screenshot({path:'.local/photo-viewer/preview-loading.png'});await page.clock.fastForward(16000);await page.getByRole('button',{name:'다시 불러오기',exact:true}).waitFor();await previewShown('slow original keeps the small photo');assert.equal(await onTop('.photo-viewer-retry'),true);
  await page.screenshot({path:'.local/photo-viewer/preview-slow.png'});await held[0].fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="#8cbcd6"/></svg>'});await ready();assert.equal(await page.locator('.photo-viewer-status').isVisible()||await page.locator('.photo-viewer-retry').isVisible(),false,'a late original still replaces the small photo');
  await page.locator('.photo-close').click();await fresh('destroy');await page.locator('.photo-frame').click();await page.locator('.photo-dialog[open]').waitFor();
  await page.evaluate(()=>viewer.destroy());assert.equal(await page.locator('.photo-dialog').count(),0);assert.notEqual(await page.evaluate(()=>document.documentElement.style.overflow),'hidden');
  slow=false;await page.evaluate(()=>{window.viewer=reviewGallery(['image','video','image'].map((kind,i)=>({src:'https://photos.test/mixed'+i,kind,url:'https://x.com/sample/status/1'})));viewer.element.classList.add('feed-gallery');document.querySelector('main').replaceChildren(viewer.element);});await page.waitForFunction(()=>document.querySelector('.photo-frame img').naturalWidth>0);await page.locator('.photo-frame').click();await ready();assert.equal(await page.locator('.photo-viewer-count').textContent(),'1 / 2');assert.equal(await page.locator('.photo-viewer-stage img').count(),1,'one image when there is no separate original');await page.getByRole('button',{name:'다음 사진',exact:true}).click();await ready();await page.locator('.photo-close').click();assert.equal(await page.locator('.photo-count').textContent(),'3 / 3','photo-only modal maps back to mixed gallery index');
 }
 assert.deepEqual(errors,[]);console.log(`PASS ${width}x${height}${review?' review':''}: fullscreen, photo navigation, keyboard, swipe, fit, scroll/focus restoration and recovery`);await page.close();
}}finally{await browser.close();}
