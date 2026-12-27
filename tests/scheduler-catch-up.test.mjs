import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabase } from './helpers/d1.mjs';
import { runDueSource } from '../src/scheduler.mjs';

const handle='Seowoo_0501';
const now=()=>Math.floor(Date.now()/1000);
const post=(id,hoursAgo,extra={})=>({type:'status',id:String(id),url:`https://x.com/${handle}/status/${id}`,author:{screen_name:handle},
  reposted_by:null,text:'',created_at:new Date(Date.now()-hoursAgo*3600000).toISOString(),
  media:{all:[{type:'photo',url:`https://pbs.twimg.com/media/${id}.jpg`}]},...extra});
const page=(results,bottom)=>Response.json({code:200,results,cursor:{bottom}});

// History has stopped and the last latest page was stored gapHours ago.
function setup(t,gapHours,reply) {
  const {DB,sqlite,enable}=testDatabase();t.after(()=>sqlite.close());enable(handle);
  const since=now()-gapHours*3600;
  sqlite.prepare("UPDATE collection_state SET history_paused=1,next_lane='latest',next_cursor='kept',pages_in_cycle=20,last_latest_success_at=? WHERE source=?").run(since,handle);
  const calls=[];t.mock.method(console,'log',()=>{});
  t.mock.method(globalThis,'fetch',async url=>{const q=new URL(url).searchParams;calls.push([q.get('cursor'),q.has('with_replies')]);return reply(q);});
  return {sqlite,since,calls,run:()=>runDueSource({DB,COLLECTION_ENABLED:'true'}),
    state:()=>sqlite.prepare('SELECT * FROM collection_state WHERE source=?').get(handle),
    ids:()=>sqlite.prepare('SELECT id FROM posts ORDER BY id').all().map(r=>r.id)};
}

test('after a long gap, older pages are read until the last stored time is reached',async t=>{
  const x=setup(t,12,q=>q.get('cursor')===null?page([post(3,1)],'p2'):page([post(2,8),post(1,13)],'p3'));
  const result=await x.run();
  assert.equal(result.catchUp,'reached');
  assert.deepEqual(x.calls,[[null,false],['p2',false]]);
  assert.deepEqual(x.ids(),['x:1','x:2','x:3']);
  assert.ok(x.state().last_latest_success_at>x.since);
  assert.equal(x.state().next_cursor,'kept');
});
test('one page is enough when it already reaches the last stored time; an old pinned post does not count',async t=>{
  let pinned=false;
  const x=setup(t,12,q=>q.get('cursor')===null?page(pinned?[post(9,900),post(3,1)]:[post(3,1),post(1,13)],'p2'):page([post(1,13)],'p3'));
  assert.equal((await x.run()).catchUp,undefined);assert.equal(x.calls.length,1);
  x.sqlite.prepare('UPDATE collection_state SET next_due_at=0,last_latest_success_at=?').run(x.since);pinned=true;
  assert.equal((await x.run()).catchUp,'reached');assert.equal(x.calls.length,3);
});
test('a short gap reads one page',async t=>{
  const x=setup(t,1,()=>page([post(3,0.5)],'p2'));
  await x.run();assert.equal(x.calls.length,1);
});
test('a repost of an old post does not count as reaching the last stored time',async t=>{
  const x=setup(t,12,q=>q.get('cursor')===null?page([post(3,1),post(4,900,{reposted_by:{screen_name:handle}})],'p2'):page([post(1,13)],'p3'));
  assert.equal((await x.run()).catchUp,'reached');assert.equal(x.calls.length,2);
});
test('a failed older page keeps the first page and the old mark, so the next run tries again',async t=>{
  let down=true;
  const x=setup(t,12,q=>q.get('cursor')===null?page([post(3,1)],'p2'):down?new Response(null,{status:500}):page([post(1,13)],'p3'));
  const result=await x.run();
  assert.equal(result.status,'stored');assert.equal(result.catchUp,'failed');
  assert.deepEqual(x.ids(),['x:3']);
  assert.equal(x.state().last_latest_success_at,x.since);assert.equal(x.state().failures,0);assert.ok(x.state().last_success_at>x.since);
  down=false;x.sqlite.exec('UPDATE collection_state SET next_due_at=0');
  assert.equal((await x.run()).catchUp,'reached');
  assert.deepEqual(x.ids(),['x:1','x:3']);assert.ok(x.state().last_latest_success_at>x.since);
});
test('an invalid older page does not discard the first page',async t=>{
  const x=setup(t,12,q=>q.get('cursor')===null?page([post(3,1)],'p2'):page([{type:'unknown'}],'p3'));
  assert.equal((await x.run()).catchUp,'failed');
  assert.deepEqual(x.ids(),['x:3']);assert.equal(x.state().last_latest_success_at,x.since);
});
test('reading stops after two extra pages and moves the mark on',async t=>{
  let n=0;const x=setup(t,12,()=>page([post(++n,1)],`p${n+1}`));
  assert.equal((await x.run()).catchUp,'limited');
  assert.equal(x.calls.length,3);assert.ok(x.state().last_latest_success_at>x.since);
});
test('older pages stay on the replies timeline and drop replies to others',async t=>{
  const other={replying_to:{screen_name:'someone'}};
  const x=setup(t,12,q=>!q.has('with_replies')?new Response(null,{status:500}):
    q.get('cursor')===null?page([post(3,1)],'p2'):page([post(2,8,other),post(1,13)],'p3'));
  assert.equal((await x.run()).catchUp,'reached');
  assert.deepEqual(x.calls,[[null,false],[null,true],['p2',true]]);
  assert.deepEqual(x.ids(),['x:1','x:3']);
});
test('a rate limit on an older page starts the shared wait and keeps the first page',async t=>{
  const x=setup(t,12,q=>q.get('cursor')===null?page([post(3,1)],'p2'):new Response(null,{status:429}));
  assert.equal((await x.run()).catchUp,'failed');
  assert.deepEqual(x.ids(),['x:3']);
  assert.ok(x.sqlite.prepare('SELECT next_due_at FROM provider_retry_state').get().next_due_at>now());
});
