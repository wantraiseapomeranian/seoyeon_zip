import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabase } from './helpers/d1.mjs';
import { runDueSource } from '../src/scheduler.mjs';
import { stopCollection } from '../src/collection-state.mjs';

const direct=()=>({type:'status',id:'123',url:'https://x.com/Seowoo_0501/status/123',author:{screen_name:'Seowoo_0501'},reposted_by:null,text:'',created_at:new Date().toISOString(),media:{all:[{type:'photo',url:'https://pbs.twimg.com/media/example.jpg'}]}});
const response=()=>Response.json({code:200,results:[direct()],cursor:{bottom:'next'}});

test('archive source follows history and stops atomically at exhaustion or page limit',async t=>{
 for(const limit of [false,true]){
  const {DB,sqlite,enable}=testDatabase();try{
   sqlite.exec("INSERT OR IGNORE INTO collection_state(source) VALUES('wavefunc0806')");enable('wavefunc0806');
   t.mock.method(console,'log',()=>{});let calls=0;
   const mock=t.mock.method(globalThis,'fetch',async url=>{calls++;if(calls===2)assert.equal(new URL(url).searchParams.get('cursor'),'next');return Response.json({code:200,results:[{...direct(),author:{screen_name:'wavefunc0806'},url:'https://x.com/wavefunc0806/status/123',text:'#윤서연'}],cursor:{bottom:calls===1||limit?'next':null}});});
   assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'stored');
   assert.equal(sqlite.prepare("SELECT next_lane FROM collection_state WHERE source='wavefunc0806'").get().next_lane,'history');
   sqlite.exec("UPDATE collection_state SET next_due_at=0"+(limit?",pages_in_cycle=19,next_cursor='previous'":''));
   if(limit)mock.mock.mockImplementation(async()=>Response.json({code:200,results:[],cursor:{bottom:'last'}}));
   await runDueSource({DB,COLLECTION_ENABLED:'true'});
   assert.equal(sqlite.prepare("SELECT enabled FROM collection_state WHERE source='wavefunc0806'").get().enabled,0);
   assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,1);
   assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'idle');mock.mock.restore();
  }finally{sqlite.close();}
 }
});
test('disabled scheduler makes no DB or provider calls',async t=>{
  t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected fetch');});
  assert.equal((await runDueSource({DB:{}})).status,'disabled');
});
test('one page per invocation; direct photo saved; logging failure does not change committed outcome',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();
  sqlite.exec("CREATE TRIGGER fail_log BEFORE INSERT ON runs BEGIN SELECT RAISE(ABORT,'log failure'); END");
  const fetch=t.mock.method(globalThis,'fetch',async()=>response());t.mock.method(console,'log',()=>{});
  const result=await runDueSource({DB,COLLECTION_ENABLED:'true'});
  assert.equal(result.status,'stored');assert.equal(result.warning,'observation_log_failed');
  assert.equal(fetch.mock.callCount(),1);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,1);
  const state=sqlite.prepare('SELECT * FROM collection_state WHERE source=?').get('Seowoo_0501');
  assert.ok(state.last_success_at);assert.equal(state.next_cursor,'next');assert.equal(state.failures,0);
});
test('401 stops; 429 backs off and keeps cycle fixed; unexpected 204 does not complete',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();t.mock.method(console,'log',()=>{});
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429,headers:{'Retry-After':'120'}}));
  const first=await runDueSource({DB,COLLECTION_ENABLED:'true'});assert.equal(first.status,'retry');
  const get=()=>sqlite.prepare('SELECT * FROM collection_state WHERE source=?').get('Seowoo_0501');
  const initial=get();assert.equal(initial.next_due_at-initial.last_attempt_at,120);
  assert.equal(initial.committed_boundary_at,null);
  sqlite.exec('UPDATE collection_state SET next_due_at=0');
  sqlite.exec('UPDATE provider_retry_state SET next_due_at=1,lease_until=0');
  fetch.mock.mockImplementation(async()=>new Response(null,{status:401}));
  assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'needs_attention');
  assert.equal(get().cycle_started_at,initial.cycle_started_at);
  assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'idle');
  sqlite.exec("UPDATE collection_state SET next_due_at=0,catchup_status='running'");
  fetch.mock.mockImplementation(async()=>new Response(null,{status:204}));
  assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'needs_attention');
  assert.equal(get().last_complete_sync_at,null);
});
test('stop during fetch rejects commit; no second provider call on stale execution',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();t.mock.method(console,'log',()=>{});
  const fetch=t.mock.method(globalThis,'fetch',async()=>{await stopCollection(DB);return response();});
  assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'stale');
  assert.equal(fetch.mock.callCount(),1);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,0);
});
test('each listed due source gets one turn, enabled rows of removed sources are skipped, and matching-zero pages progress',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();sqlite.exec('UPDATE collection_state SET enabled=1');
  t.mock.method(console,'log',()=>{});
  const seen=[];t.mock.method(globalThis,'fetch',async url=>{seen.push(new URL(url).pathname);return Response.json({code:200,results:[],cursor:{bottom:'next'}});});
  for(let i=0;i<15;i++) assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'stored');
  assert.equal(new Set(seen).size,15);assert.ok(seen.includes('/2/profile/GorgeouSeoyeon/statuses'));assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).status,'idle');
  assert.ok(seen.every(path=>!/gapyeonghaus|tripleSnewsfeed/.test(path)));
});

test('concurrent invocations cannot collect the same leased source twice',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();t.mock.method(console,'log',()=>{});
  const fetch=t.mock.method(globalThis,'fetch',async()=>response());
  const results=await Promise.all([runDueSource({DB,COLLECTION_ENABLED:'true'}),runDueSource({DB,COLLECTION_ENABLED:'true'})]);
  assert.deepEqual(results.map(r=>r.status).sort(),['idle','stored']);assert.equal(fetch.mock.callCount(),1);
});
test('old posts are saved in latest and history without claiming complete coverage',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();t.mock.method(console,'log',()=>{});
  t.mock.method(globalThis,'fetch',async()=>Response.json({code:200,results:[{...direct(),created_at:'2000-01-01T00:00:00Z'}],cursor:{bottom:'next'}}));
  const result=await runDueSource({DB,COLLECTION_ENABLED:'true'});
  assert.equal(result.stored,1);assert.equal(result.cycleStatus,'running');
  const state=sqlite.prepare('SELECT * FROM collection_state WHERE source=?').get('Seowoo_0501');
  assert.equal(state.last_complete_sync_at,null);assert.equal(state.next_cursor,'next');
  assert.equal(state.cycle_boundary_at,0);
  sqlite.exec('UPDATE collection_state SET next_due_at=0');
  const history=await runDueSource({DB,COLLECTION_ENABLED:'true'});
  assert.equal(history.lane,'history');assert.equal(history.stored,1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,1);
});

test('old official review items are stored separately from the feed',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable('triplescosmos');t.mock.method(console,'log',()=>{});
  t.mock.method(globalThis,'fetch',async()=>Response.json({code:200,results:[{...direct(),url:'https://x.com/triplescosmos/status/123',author:{screen_name:'triplescosmos'},text:'서연 포토 비하인드',created_at:'2000-01-01T00:00:00Z'}],cursor:{bottom:'next'}}));
  await runDueSource({DB,COLLECTION_ENABLED:'true'});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM official_review').get().n,1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,0);
});

test('duplicate post snapshots in one provider page save once and allow the next source',async t=>{
 const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();sqlite.exec("UPDATE collection_state SET enabled=1,next_due_at=1 WHERE source='WEV86_'");t.mock.method(console,'log',()=>{});
 const first={...direct(),text:'윤서연'},last={...first,reposted_by:{screen_name:'Seowoo_0501'}};
 t.mock.method(globalThis,'fetch',async()=>Response.json({code:200,results:[first,last],cursor:{bottom:'next'}}));
 const result=await runDueSource({DB,COLLECTION_ENABLED:'true'});assert.equal(result.received,2);assert.equal(result.stored,1);
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,1);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM media').get().n,1);
 assert.equal(JSON.parse(sqlite.prepare('SELECT data FROM posts').get().data).relationship,'repost');
 assert.equal(sqlite.prepare("SELECT next_cursor FROM collection_state WHERE source='Seowoo_0501'").get().next_cursor,'next');
 assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).source,'WEV86_');
});

test('page storage failure preserves cursor, records retry, and does not starve another source',async t=>{
 const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();sqlite.exec("UPDATE collection_state SET next_cursor='keep-me',next_lane='history',cycle_started_at=unixepoch(),cycle_boundary_at=0 WHERE source='Seowoo_0501'; UPDATE collection_state SET enabled=1,next_due_at=1 WHERE source='WEV86_'; CREATE TRIGGER reject_media BEFORE INSERT ON media BEGIN SELECT RAISE(ABORT,'test storage failure'); END;");
 t.mock.method(console,'log',()=>{});t.mock.method(globalThis,'fetch',async()=>response());
 const result=await runDueSource({DB,COLLECTION_ENABLED:'true'});assert.equal(result.status,'retry');assert.equal(result.error,'storage_error');
 const state=sqlite.prepare("SELECT * FROM collection_state WHERE source='Seowoo_0501'").get();assert.equal(state.next_cursor,'keep-me');assert.equal(state.last_success_at,null);assert.equal(state.lease_token,null);assert.equal(state.failures,1);assert.ok(state.next_due_at>state.last_attempt_at);assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,0);
 sqlite.exec('DROP TRIGGER reject_media');assert.equal((await runDueSource({DB,COLLECTION_ENABLED:'true'})).source,'WEV86_');
});
test('replies retry runs only for the latest page after history has stopped',async t=>{
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable();t.mock.method(console,'log',()=>{});
  const fetch=t.mock.method(globalThis,'fetch',async url=>new URL(url).searchParams.has('with_replies')?response():new Response(null,{status:500}));
  const run=()=>runDueSource({DB,COLLECTION_ENABLED:'true'});
  // The first page seeds the history cursor, so it must come from the normal timeline.
  assert.equal((await run()).status,'retry');assert.equal(fetch.mock.callCount(),1);
  sqlite.exec("UPDATE collection_state SET next_due_at=0,history_paused=1,next_lane='latest',next_cursor='kept',pages_in_cycle=20");
  assert.equal((await run()).status,'stored');assert.equal(fetch.mock.callCount(),3);
  const state=sqlite.prepare('SELECT * FROM collection_state WHERE source=?').get('Seowoo_0501');
  assert.equal(state.next_cursor,'kept');assert.equal(state.failures,0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM posts').get().n,1);
});
