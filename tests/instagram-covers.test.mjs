import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {importInstagram} from '../src/instagram-import.mjs';
import {saveInstagramCovers} from '../src/instagram-covers.mjs';
import {readFeed} from '../src/feed.mjs';
import worker from '../src/worker.mjs';

const live=Math.floor(Date.now()/1000+86400).toString(16),past='60000000';
const cover=(name,oe=live)=>`https://scontent.cdninstagram.com/v/t51/${name}.jpg?oh=a&oe=${oe}`;
const jpeg=(size=3)=>new Response(new Uint8Array(size).fill(7),{headers:{'Content-Type':'image/jpeg'}});
async function setup(t,rows){
 const s=testDatabase();t.after(()=>s.sqlite.close());
 await importInstagram(s.DB,rows.map(([shortCode,type,displayUrl])=>({shortCode,ownerUsername:'test.author',caption:'서연',timestamp:'2026-09-01',type,displayUrl})));
 s.sqlite.exec("UPDATE instagram_review SET status='kept'");
 s.env={DB:s.DB,PUBLIC_FEED_ENABLED:'true'};s.saved=()=>s.sqlite.prepare('SELECT code,file FROM instagram_covers ORDER BY code').all().map(r=>r.code+'/'+r.file);
 s.get=(path,env=s.env)=>worker.fetch(new Request('https://example.test'+path),env);return s;
}
const shown=async DB=>Object.fromEntries((await readFeed(DB,new URLSearchParams('platform=instagram&media=all'))).posts.map(p=>[p.id,p.media[0].previewUrl]));

test('live video covers are copied and served, while photos and expired addresses are left alone',async t=>{
 const s=await setup(t,[['Video_1','Video',cover('one')],['Photo_1','Image',cover('two')],['Video_2','Video',cover('old',past)]]),calls=[];
 const fetcher=async url=>{calls.push(url);return jpeg();};
 assert.deepEqual(await saveInstagramCovers(s.env,{fetcher}),{status:'saved',saved:1,failed:0,removed:0});
 assert.deepEqual(calls,[cover('one')]);assert.deepEqual(s.saved(),['Video_1/one.jpg']);
 const urls=await shown(s.DB);assert.equal(urls['ig:Video_1'],'/covers/Video_1/one.jpg');assert.equal(urls['ig:Photo_1'],cover('two'));assert.equal(urls['ig:Video_2'],cover('old',past));
 const r=await s.get('/covers/Video_1/one.jpg');assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/jpeg');assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');assert.equal(r.headers.get('Cache-Control'),'public, max-age=86400');
 assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[7,7,7]);
 assert.equal((await saveInstagramCovers(s.env,{fetcher})).status,'idle');assert.equal(calls.length,1,'a saved cover is not downloaded again');
});

test('a hidden post stops serving its cover at once and the copy is deleted by the next run',async t=>{
 const s=await setup(t,[['Video_1','Video',cover('one')]]);await saveInstagramCovers(s.env,{fetcher:async()=>jpeg()});
 for(const status of ['held','excluded','pending']){s.sqlite.prepare('UPDATE instagram_review SET status=?').run(status);assert.equal((await s.get('/covers/Video_1/one.jpg')).status,404,status);}
 assert.equal((await saveInstagramCovers(s.env,{fetcher:async()=>jpeg()})).removed,1);assert.deepEqual(s.saved(),[]);
});

test('unusable downloads are never stored and do not stop other covers',async t=>{
 const s=await setup(t,[['Video_1','Video',cover('html')],['Video_2','Video',cover('big')],['Video_3','Video',cover('gone')],['Video_4','Video',cover('empty')],['Video_5','Video',cover('net')],['Video_6','Video',cover('good')]]);
 const fetcher=async(url,options)=>{assert.equal(options.redirect,'manual');if(url.includes('html'))return new Response('<p>',{headers:{'Content-Type':'text/html'}});if(url.includes('big'))return jpeg(524289);if(url.includes('gone'))return new Response('',{status:403});if(url.includes('empty'))return jpeg(0);if(url.includes('net'))throw Error('network');return jpeg();};
 const result=await saveInstagramCovers(s.env,{fetcher});assert.equal(result.saved,1);assert.equal(result.failed,5);assert.deepEqual(s.saved(),['Video_6/good.jpg']);
});

test('a post hidden during the download is not stored',async t=>{
 const s=await setup(t,[['Video_1','Video',cover('one')]]);
 await saveInstagramCovers(s.env,{fetcher:async()=>{s.sqlite.exec("UPDATE instagram_review SET status='excluded'");return jpeg();}});assert.deepEqual(s.saved(),[]);
});

test('cover addresses accept only stored names and stay private when the public feed is off',async t=>{
 const s=await setup(t,[['Video_1','Video',cover('one')]]);await saveInstagramCovers(s.env,{fetcher:async()=>jpeg()});
 for(const path of ['/covers/Video_1/other.jpg','/covers/Other_1/one.jpg'])assert.equal((await s.get(path)).status,404,path);
 for(const path of ['/covers/','/covers/Video_1','/covers/Video_1/one.svg','/covers/Video_1/%2e%2e%2fone.jpg'])assert.notEqual((await s.get(path)).status,200,path);
 assert.notEqual((await s.get('/covers/Video_1/one.jpg',{...s.env,PUBLIC_FEED_ENABLED:'false'})).status,200);
});
