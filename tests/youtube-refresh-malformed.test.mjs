import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {collectYouTube,refreshYouTube} from '../src/youtube-collection.mjs';
import {readOperationsState} from '../src/operations.mjs';

const bad='Malformed12',good='Healthy1234',old=JSON.stringify({title:'이전 제목',durationSeconds:180});
const video=(id,duration='PT3M')=>({id,snippet:{title:'윤서연 직캠',channelTitle:'채널',channelId:'UC123',publishedAt:'2026-09-20T00:00:00Z'},contentDetails:{duration},status:{privacyStatus:'public',uploadStatus:'processed'}});
const setup=t=>{
 const {DB,sqlite}=testDatabase(),now=Math.floor(Date.now()/1000);t.after(()=>sqlite.close());t.mock.method(console,'warn',()=>{});
 for(const id of [bad,good])sqlite.prepare("INSERT INTO youtube_videos(video_id,metadata_json,metadata_fetched_at,decision,category,format,revision) VALUES(?,?,?,'kept','fancam','regular',3)").run(id,old,now-604801);
 sqlite.prepare('UPDATE youtube_sources SET last_success_at=?').run(now-30);
 return {sqlite,now,env:{DB,YOUTUBE_ENABLED:'true',YOUTUBE_COLLECTION_ENABLED:'true',YOUTUBE_API_KEY:'test'},row:id=>sqlite.prepare('SELECT * FROM youtube_videos WHERE video_id=?').get(id),control:()=>sqlite.prepare('SELECT * FROM youtube_control').get()};
};
const empty=async()=>Response.json({items:[]});

for(const [name,broken] of [['duration',video(bad,'bad')],['snippet',{...video(bad),snippet:null}],['status',{...video(bad),status:undefined}],['upload status',{...video(bad),status:{privacyStatus:'public'}}],['empty privacy status',{...video(bad),status:{privacyStatus:'',uploadStatus:'processed'}}],['unknown upload status',{...video(bad),status:{privacyStatus:'public',uploadStatus:'unexpected'}}]])test(`refresh skips a video with a malformed ${name} and keeps its stored state`,async t=>{
 const {env,now,row,control}=setup(t),before=row(bad);
 assert.equal((await refreshYouTube(env,{now,fetcher:async()=>Response.json({items:[broken,video(good)]})})).status,'ok');
 assert.deepEqual(row(bad),before);
 assert.equal(row(good).metadata_fetched_at,now);assert.equal(JSON.parse(row(good).metadata_json).title,'윤서연 직캠');
 assert.equal(control().blocked_until,0);assert.equal(control().refresh_due_at,now+3600);
 assert.equal((await collectYouTube(env,{now,fetcher:empty})).status,'ok');
 const shown=(await readOperationsState(env)).youtube;assert.equal(shown.status,'retry');assert.equal(shown.error,'invalid_response');
});

test('a skipped video recovers on the next refresh and clears the error',async t=>{
 const {env,now,row,control}=setup(t);
 await refreshYouTube(env,{now,fetcher:async()=>Response.json({items:[video(bad,'bad'),video(good)]})});
 await refreshYouTube(env,{now:now+3600,fetcher:async url=>{assert.equal(new URL(url).searchParams.get('id'),bad);return Response.json({items:[video(bad)]});}});
 assert.equal(row(bad).metadata_fetched_at,now+3600);assert.equal(row(bad).revision,3);assert.equal(control().last_error_code,null);
 assert.equal((await readOperationsState(env)).youtube.status,'healthy');
});

for(const [name,response] of [['text',()=>new Response('not json')],['null',()=>new Response('null')],['null item',()=>Response.json({items:[null,video(good)]})]])test(`an unreadable refresh response (${name}) changes no video and does not stop collection`,async t=>{
 const {env,now,row,control}=setup(t),before=[row(bad),row(good)];
 assert.equal((await refreshYouTube(env,{now,fetcher:async()=>response()})).error,'invalid_response');
 assert.deepEqual([row(bad),row(good)],before);
 assert.equal(control().blocked_until,0);assert.equal(control().refresh_due_at,now+3600);assert.equal(control().last_error_code,'invalid_response');
 assert.equal((await collectYouTube(env,{now,fetcher:empty})).status,'ok');
 assert.equal((await readOperationsState(env)).youtube.status,'retry');
});

test('a provider failure during refresh still pauses collection',async t=>{
 const {env,now,control}=setup(t);
 assert.equal((await refreshYouTube(env,{now,fetcher:async()=>{throw new TypeError('network');}})).error,'provider_network');
 assert.equal(control().blocked_until,now+300);
 assert.equal((await collectYouTube(env,{now,fetcher:empty})).status,'blocked');
});

test('an HTTP failure with an unreadable body still pauses collection briefly',async t=>{
 const oversized='x'.repeat(2*1024*1024+1);
 for(const [status,body,code] of [[502,'<html>','provider_failure'],[503,oversized,'provider_failure'],[429,'<html>','rate_limited'],[403,'<html>','provider_failure']]){
  const {env,now,control}=setup(t);
  assert.equal((await refreshYouTube(env,{now,fetcher:async()=>new Response(body,{status})})).error,code);
  assert.equal(control().blocked_until,now+300);
 }
});

test('refresh still hides videos that YouTube reports as private or removed',async t=>{
 for(const status of [{privacyStatus:'private',uploadStatus:'processed'},{privacyStatus:'unlisted',uploadStatus:'processed'},...['deleted','failed','rejected'].map(uploadStatus=>({privacyStatus:'public',uploadStatus}))]){
  const {env,now,row,control}=setup(t);
  await refreshYouTube(env,{now,fetcher:async()=>Response.json({items:[{...video(bad),status},video(good)]})});
  assert.equal(row(bad).availability,'unavailable');assert.equal(row(bad).metadata_json,null);assert.equal(control().last_error_code,null);
 }
});
