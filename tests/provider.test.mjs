import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPage } from '../src/collection.mjs';

test('provider failures expose structured status and Retry-After',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('private diagnostic',{status:429,headers:{'Retry-After':'120'}}));
  await assert.rejects(fetchPage('Seowoo_0501'),e=>e.status===429 && e.retryAfter==='120' && !e.message.includes('private diagnostic'));
});
test('204 is explicit and malformed or oversized bodies never become pages',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:204}));
  assert.equal((await fetchPage('Seowoo_0501')).kind,'not-modified');
  mock.mock.mockImplementation(async()=>new Response('<html>bad</html>'));
  await assert.rejects(fetchPage('Seowoo_0501'),e=>e.code==='invalid_json');
  mock.mock.mockImplementation(async()=>Response.json({code:503}));
  await assert.rejects(fetchPage('Seowoo_0501'),e=>e.status===503);
  mock.mock.mockImplementation(async()=>new Response('x'.repeat(2097153)));
  await assert.rejects(fetchPage('Seowoo_0501'),e=>e.code==='response_too_large');
});

test('provider requests identify the app without relying on a runtime default User-Agent',async t=>{
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const headers=new Headers(options.headers);
    if (!/^SeoyeonZip\//.test(headers.get('User-Agent') ?? '')) {
      return Response.json({error:'User-Agent required'},{status:401});
    }
    return Response.json({code:200,results:[],cursor:{bottom:null}});
  });
  const result=await fetchPage('Seowoo_0501');
  assert.equal(result.observation.http,200);
});

test('Workers-compatible redirect handling rejects redirects without following them',async t=>{
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.redirect,'manual');
    return new Response(null,{status:302,headers:{location:'https://example.test/other'}});
  });
  await assert.rejects(fetchPage('Seowoo_0501'),/HTTP 302/);
});

test('bounded provider response decodes Korean text and keeps string IDs',async t=>{
  const json={code:200,results:[{id:'2097494460074754382',text:'윤서연'}],cursor:{bottom:null}};
  t.mock.method(globalThis,'fetch',async()=>Response.json(json));
  const result=await fetchPage('Seowoo_0501');
  assert.deepEqual(result.json,json);
  assert.ok(result.observation.bytes>0);
});

const item=(id,author,extra={})=>({id,author:{screen_name:author},reposted_by:null,replying_to:null,...extra});
const withReplies=url=>new URL(url).searchParams.get('with_replies')==='1';
test('a failed latest page retries once with replies and keeps only own posts, own threads and reposts',async t=>{
  for(const status of [500,404]){
    const mock=t.mock.method(globalThis,'fetch',async url=>withReplies(url)?Response.json({code:200,cursor:{bottom:'r'},results:[
      item('1','seowoo_0501'),item('2','Seowoo_0501',{replying_to:{screen_name:'Seowoo_0501'}}),
      item('3','other',{reposted_by:{screen_name:'Seowoo_0501'},replying_to:{screen_name:'someone'}}),
      item('4','Seowoo_0501',{replying_to:{screen_name:'other'}}),item('5','other'),
      item('6','other',{replying_to:{screen_name:'Seowoo_0501'}}),{id:'7'}]}):new Response(null,{status}));
    const result=await fetchPage('Seowoo_0501',null,{repliesFallback:true});
    // Malformed items stay so normalizePage still rejects the whole page.
    assert.deepEqual(result.json.results.map(p=>p.id),['1','2','3','7']);
    assert.equal(result.observation.fallbackFrom,`provider_http_error:${status}`);
    assert.equal(mock.mock.callCount(),2);mock.mock.restore();
  }
});
test('the replies retry reports the first error unless the retry is rate limited, and is opt-in',async t=>{
  let second=()=>new Response(null,{status:404});
  const mock=t.mock.method(globalThis,'fetch',async url=>withReplies(url)?second():new Response(null,{status:500}));
  const run=()=>fetchPage('Seowoo_0501',null,{repliesFallback:true});
  await assert.rejects(run(),e=>e.status===500);
  second=()=>Response.json({code:200,results:[],cursor:{bottom:null}});
  await assert.rejects(run(),e=>e.status===500);
  second=()=>new Response(null,{status:429,headers:{'Retry-After':'60'}});
  await assert.rejects(run(),e=>e.status===429&&e.retryAfter==='60');
  mock.mock.resetCalls();
  await assert.rejects(fetchPage('Seowoo_0501'),e=>e.status===500);
  assert.equal(mock.mock.callCount(),1);
  mock.mock.resetCalls();mock.mock.mockImplementation(async()=>new Response(null,{status:429}));
  await assert.rejects(run(),e=>e.status===429);
  assert.equal(mock.mock.callCount(),1);
});
