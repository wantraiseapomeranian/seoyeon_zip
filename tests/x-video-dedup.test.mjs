import test from 'node:test';
import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import {testDatabase} from './helpers/d1.mjs';
import {readFeed} from '../src/feed.mjs';
import {maintainX} from '../src/x-maintenance.mjs';

// The same smooth pattern at another JPEG quality stands in for a re-uploaded video's thumbnail: another file, the same picture.
const picture=(fx,fy,quality)=>{
 const width=120,height=160,data=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const v=128+110*Math.sin(x/width*fx)*Math.cos(y/height*fy),i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}
 return jpeg.encode({data,width,height},quality).data;
};
const thumb=name=>`https://pbs.twimg.com/amplify_video_thumb/${name}/img/t.jpg`,photo=name=>`https://pbs.twimg.com/media/${name}.jpg`;
const files={[thumb('a')]:picture(9,7,80),[thumb('b')]:picture(9,7,92),[thumb('c')]:picture(9,7,70),[thumb('shared')]:picture(23,3,85),[photo('p1')]:picture(9,7,85),[photo('p2')]:picture(9,7,75)};
const add=(sqlite,n,publishedAt,kind,previewUrl)=>sqlite.prepare('INSERT INTO posts VALUES(?,?)').run('x:'+n,JSON.stringify({id:'x:'+n,platformPostId:String(n),authorHandle:'fan'+n,observedViaSource:'fan'+n,canonicalUrl:`https://x.com/fan${n}/status/${n}`,publishedAt,media:[{kind,previewUrl,width:120,height:160}]}));

test('video thumbnails merge only with video thumbnails from nearby days, and the feed shows each video once',async t=>{
 t.mock.method(globalThis,'fetch',async address=>{const u=new URL(address),body=files[u.origin+u.pathname];return body?new Response(body):new Response(null,{status:500});});
 const {sqlite,DB}=testDatabase();sqlite.exec('UPDATE collection_control SET enabled=1');
 const env={DB,COLLECTION_ENABLED:'true'},row=url=>sqlite.prepare('SELECT * FROM x_fingerprints WHERE url=?').get(url);
 add(sqlite,1,'2026-11-01T00:00:00.000Z','video',thumb('a'));add(sqlite,2,'2026-11-01T01:00:00.000Z','video',thumb('b'));
 add(sqlite,3,'2026-10-20T00:00:00.000Z','video',thumb('c'));
 add(sqlite,5,'2026-11-05T00:00:00.000Z','video',thumb('shared'));add(sqlite,6,'2026-11-05T02:00:00.000Z','gif',thumb('shared'));
 add(sqlite,4,'2026-11-01T00:00:00.000Z','image',photo('p1'));
 for(let i=0;i<5;i++)await maintainX(env);
 // Newest first: B finds nothing yet. A pairs with B, not with the photo of the same picture hashed in the first run;
 // C, hashed last, is twelve days older and pairs with nothing.
 assert.equal(row(photo('p1')).dhash,row(thumb('a')).dhash);
 assert.equal(row(thumb('a')).near_url,thumb('b'));assert.equal(row(thumb('b')).near_url,null);
 assert.equal(row(thumb('c')).dhash,row(thumb('a')).dhash);assert.equal(row(thumb('c')).near_url,null);
 assert.ok(row(thumb('a')).confirmed_hash&&row(thumb('a')).confirmed_hash===row(thumb('b')).confirmed_hash);
 assert.deepEqual(sqlite.prepare('SELECT note FROM review_audit_log').all().map(r=>r.note),['영상 썸네일 차이값 0 (3 이하 자동)']);
 // A photo hashed after the videos is not paired with them either (the earlier photo is moved out of reach).
 sqlite.prepare("UPDATE x_fingerprints SET dhash='ffffffffffffffff' WHERE url=?").run(photo('p1'));
 add(sqlite,7,'2026-11-01T02:00:00.000Z','image',photo('p2'));await maintainX(env);
 assert.equal(row(photo('p2')).dhash,row(thumb('a')).dhash);assert.equal(row(photo('p2')).near_url,null);
 const feed=await readFeed(DB,new URLSearchParams({media:'video'}));
 assert.deepEqual(feed.posts.map(p=>p.id).sort(),['x:1','x:3','x:5']);
 assert.deepEqual(feed.posts.find(p=>p.id==='x:1').duplicateSources,[{url:'https://x.com/fan2/status/2',author:'fan2'}]);
 assert.deepEqual(feed.posts.find(p=>p.id==='x:5').duplicateSources,[{url:'https://x.com/fan6/status/6',author:'fan6'}]);
 sqlite.close();
});
