import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {readFeed} from '../src/feed.mjs';
import {handleXReview} from '../src/x-review.mjs';

const origin='https://local.test',url=origin+'/api/admin/x';
const post=(sqlite,id,authorHandle,caption,contentKind='other')=>sqlite.prepare('INSERT INTO posts VALUES(?,?)').run('x:'+id,JSON.stringify({id:'x:'+id,authorHandle,caption,contentKind,canonicalUrl:'https://x.com/'+authorHandle+'/status/'+id,publishedAt:'2026-09-22T00:00:00Z',media:[{kind:'image',previewUrl:'https://pbs.twimg.com/media/'+id+'.jpg'}]}));
const send=(DB,body,{actor={id:'owner'},headers={}}={})=>handleXReview(new Request(url,{method:'POST',headers:{origin,'x-review-action':'review','content-type':'application/json',...headers},body:JSON.stringify(body)}),{DB},{actor});

test('a kind set by the owner wins over the rule in the feed and the review page, and can be cleared',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 post(sqlite,1,'GorgeouSeoyeon','Merry Christmas');post(sqlite,2,'WEV86_','방송 캡처');post(sqlite,3,'someone','260101 코스모','cosmo');
 const feed=async(q={})=>Object.fromEntries((await readFeed(DB,new URLSearchParams(q))).posts.map(p=>[p.id,p.contentKind]));
 const admin=async(q='')=>(await (await handleXReview(new Request(url+'?status=all'+q),{DB},{actor:{id:'owner'}})).json()).items;
 assert.deepEqual(await feed(),{'x:1':'other','x:2':'fansite','x:3':'cosmo'});
 const before=await admin();
 assert.deepEqual(before.map(p=>[p.id,p.contentKind,p.kindOverride]),[['x:1','other',undefined],['x:2','fansite',undefined],['x:3','cosmo',undefined]],'the review page shows the same label as the feed');
 for(const [id,kind] of [['x:1','fansite'],['x:2','other'],['x:3','fansite']])assert.equal((await send(DB,{action:'kind',id,kind})).status,200);
 assert.deepEqual(await feed(),{'x:1':'fansite','x:2':'other','x:3':'fansite'});
 assert.deepEqual(await feed({kind:'fansite'}),{'x:1':'fansite','x:3':'fansite'});
 assert.deepEqual((await admin('&kind=other')).map(p=>[p.id,p.contentKind,p.kindOverride]),[['x:2','other','other']]);
 assert.deepEqual((await admin()).map(p=>p.revision),before.map(p=>p.revision),'visibility decisions stay independent');
 for(const id of ['x:1','x:2','x:3'])assert.equal((await send(DB,{action:'kind',id,kind:'auto'})).status,200);
 assert.deepEqual(await feed(),{'x:1':'other','x:2':'fansite','x:3':'cosmo'});
 assert.equal(JSON.parse(sqlite.prepare("SELECT data FROM posts WHERE id='x:1'").get().data).contentKind,'other');
});

test('kind changes reject bad input, unknown posts and requests without an owner or same-origin headers',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());post(sqlite,1,'someone','');
 assert.equal((await send(DB,{action:'kind',id:'x:1',kind:'cosmo'})).status,400);
 assert.equal((await send(DB,{action:'kind',id:"x:1' OR 1",kind:'other'})).status,400);
 assert.equal((await send(DB,{action:'kind',id:'x:2',kind:'other'})).status,404);
 assert.equal((await send(DB,{action:'kind',id:'x:2',kind:'auto'})).status,404);
 assert.equal((await send(DB,{action:'kind',id:'x:1',kind:'other'},{actor:null})).status,401);
 assert.equal((await send(DB,{action:'kind',id:'x:1',kind:'other'},{headers:{origin:'https://evil.test'}})).status,403);
 assert.equal((await readFeed(DB,new URLSearchParams())).posts[0].contentKind,'other');
});
