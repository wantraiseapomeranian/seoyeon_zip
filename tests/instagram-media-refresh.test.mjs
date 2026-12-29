import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {importInstagram} from '../src/instagram-import.mjs';
import worker,{handleApi} from '../src/worker.mjs';
const url=(name,version='old',extra='')=>`https://scontent.cdninstagram.com/v/t51/${name}.jpg?oh=${version}&oe=abcdef${extra}`;
async function setup(count=1){
 const {sqlite,DB}=testDatabase();let now=1780000000;sqlite.function('unixepoch',()=>now);
 for(let i=0;i<count;i++)await importInstagram(DB,[{shortCode:`Post_${String(i).padStart(3,'0')}`,ownerUsername:'test.author',caption:'Original caption',timestamp:'2026-01-01',type:'Sidecar',childPosts:[{type:'Image',displayUrl:url(`one${i}`)},{type:'Image',displayUrl:url(`two${i}`)}]}]);
 sqlite.exec("UPDATE instagram_review SET status='kept',revision=7,reviewed_at='original'");
 return {sqlite,DB,env:{DB,APIFY_TOKEN:'test-token',APIFY_SYNC_ENABLED:'true',INSTAGRAM_MEDIA_REFRESH_ENABLED:'true'},advance:(seconds=400)=>{now+=seconds;},now:()=>now};
}
const load=()=>import('../src/instagram-media-refresh.mjs');
function provider(rows,{postError=false,postStatus=0,getError=false,mutate=()=>{},runStatus='SUCCEEDED'}={}){
 const calls=[];const fetcher=async(address,options)=>{
  const u=new URL(address);calls.push({url:u,options});assert.equal(options.headers.Authorization,'Bearer test-token');
  if(options.method==='POST'){assert.equal(u.searchParams.get('timeout'),'120');assert.equal(u.searchParams.get('maxTotalChargeUsd'),'0.05');const body=JSON.parse(options.body);assert.equal(body.resultsLimit,1);assert.ok(body.directUrls.length<=18);if(postError)throw Error('network');if(postStatus)return new Response(null,{status:postStatus});return Response.json({data:{id:'Run123'}});}
  if(getError)throw Error('network');if(u.pathname.endsWith('/items')){assert.equal(u.searchParams.get('limit'),'19');mutate();return Response.json(rows);}
  return Response.json({data:{id:'Run123',status:runStatus,defaultDatasetId:'Data123'}});
 };return {fetcher,calls};
}
const row=(i=0)=>({shortCode:`Post_${String(i).padStart(3,'0')}`,ownerUsername:'test.author',caption:'Provider changes must be ignored',type:'Sidecar',childPosts:[{type:'Image',displayUrl:url(`two${i}`,'new')},{type:'Image',displayUrl:url(`one${i}`,'new')}]});
async function complete(s,p){const {refreshInstagramMedia}=await load();assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'waiting');s.advance();return refreshInstagramMedia(s.env,{fetcher:p.fetcher});}

test('disabled, empty, and leased refreshes never call provider',async()=>{
 const s=await setup(0);try{const {refreshInstagramMedia}=await load();const fetcher=()=>{throw Error('unexpected network');};assert.equal((await refreshInstagramMedia({...s.env,INSTAGRAM_MEDIA_REFRESH_ENABLED:'false'},{fetcher})).status,'disabled');assert.equal((await refreshInstagramMedia({...s.env,APIFY_SYNC_ENABLED:'false'},{fetcher})).status,'disabled');assert.equal((await refreshInstagramMedia(s.env,{fetcher})).status,'idle');s.sqlite.exec('UPDATE instagram_media_refresh SET lease_until=unixepoch()+60');assert.equal((await refreshInstagramMedia(s.env,{fetcher})).status,'idle');}finally{s.sqlite.close();}
});

test('batch cap18, success interval3days and daily two paid starts',async()=>{
 const s=await setup(40);try{const {refreshInstagramMedia}=await load();const p=provider(Array.from({length:18},(_,i)=>row(i)));assert.equal((await complete(s,p)).status,'complete');assert.equal(JSON.parse(p.calls[0].options.body).directUrls.length,18);const state=s.sqlite.prepare('SELECT * FROM instagram_media_refresh_posts WHERE code=?').get('Post_000');assert.equal(state.next_due_at,s.now()+3*86400);s.advance();const p2=provider(Array.from({length:18},(_,i)=>row(i+18)));assert.equal((await complete(s,p2)).status,'complete');s.advance();const p3=provider([]);assert.equal((await refreshInstagramMedia(s.env,{fetcher:p3.fetcher})).status,'budget_wait');assert.equal(p3.calls.length,0);assert.equal(s.sqlite.prepare('SELECT starts_today FROM instagram_media_refresh').get().starts_today,2);}finally{s.sqlite.close();}
});
test('reordered renewal preserves all metadata, decisions and fingerprint evidence atomically',async()=>{
 const s=await setup();try{const old=s.sqlite.prepare('SELECT * FROM instagram_review').get();s.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,confirmed_hash,dhash,width,height,near_url,candidate_metadata_json) VALUES(?,?,?,?,?,?,?,?)').run(url('one0'),'hash1','confirmed1','dhash1',100,200,url('two0'),'{}');s.sqlite.prepare('INSERT INTO x_photo_differences(left_url,right_url) VALUES(?,?)').run(url('one0'),url('two0'));const p=provider([row()]);assert.equal((await complete(s,p)).status,'complete');const fresh=s.sqlite.prepare('SELECT * FROM instagram_review').get(),data=JSON.parse(fresh.data),prior=JSON.parse(old.data);assert.deepEqual({...fresh,data:old.data},{...old});assert.deepEqual(data.images,[url('one0','new'),url('two0','new')]);assert.deepEqual(data.media.map(m=>m.kind),prior.media.map(m=>m.kind));assert.deepEqual({...data,image:prior.image,images:prior.images,media:prior.media},prior);const f=s.sqlite.prepare('SELECT * FROM x_fingerprints WHERE url=?').get(url('one0','new'));assert.equal(f.hash,'hash1');assert.equal(f.confirmed_hash,'confirmed1');assert.equal(f.near_url,url('two0','new'));assert.ok(s.sqlite.prepare('SELECT 1 FROM x_photo_differences WHERE left_url=? AND right_url=?').get(url('one0','new'),url('two0','new')));}finally{s.sqlite.close();}
});
test('missing, unrelated, duplicate and malformed author responses retain originals with backoff',async()=>{
 for(const rows of [[],[{...row(),shortCode:'Wrong_123'}],[row(),row()],[{...row(),ownerUsername:'evil/author'}],[{...row(5),shortCode:'Post_000',ownerUsername:'someone.else'}]]){const s=await setup();try{const before=s.sqlite.prepare('SELECT data FROM instagram_review').get().data;const result=await complete(s,provider(rows));assert.equal(result.updated,0);assert.equal(s.sqlite.prepare('SELECT data FROM instagram_review').get().data,before);const status=s.sqlite.prepare('SELECT failures,next_due_at,last_error FROM instagram_media_refresh_posts').get();assert.equal(status.failures,1);assert.ok(status.next_due_at>s.now());assert.ok(status.last_error);}finally{s.sqlite.close();}}
});
test('one post with another author or ambiguous files never blocks the rest of its batch',async()=>{
 const ambiguous=row(1);ambiguous.childPosts.push({...ambiguous.childPosts[0],displayUrl:url('two1','variant')});
 const s=await setup(3);try{const result=await complete(s,provider([{...row(9),shortCode:'Post_000',ownerUsername:'someone.else'},ambiguous,row(2)]));
  assert.equal(result.status,'complete');assert.equal(result.updated,1);assert.equal(result.failed,2);
  assert.deepEqual(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts ORDER BY code').all().map(r=>r.last_error),['author_mismatch','ambiguous_asset',null]);
  const data=s.sqlite.prepare('SELECT data FROM instagram_review ORDER BY code').all().map(r=>JSON.parse(r.data));
  assert.deepEqual(data[0].images,[url('one0'),url('two0')]);assert.equal(data[0].author,'test.author');assert.deepEqual(data[2].images,[url('one2','new'),url('two2','new')]);
 }finally{s.sqlite.close();}
});
test('a renamed account is followed only when every stored photo file is still in the post',async()=>{
 const read=s=>JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data);
 const s=await setup();try{const before=read(s);assert.equal((await complete(s,provider([{...row(),ownerUsername:'new.name'}]))).failed,0);const after=read(s);
  assert.equal(after.author,'new.name');assert.deepEqual(after.images,[url('one0','new'),url('two0','new')]);assert.equal(after.caption,before.caption);assert.equal(after.contentKind,before.contentKind);}finally{s.sqlite.close();}
 // A different size of the same file only gets a display alias, and the name still follows.
 const a=await setup();try{const r={...row(),ownerUsername:'new.name'};for(const c of r.childPosts)c.displayUrl+='&stp=crop';assert.equal((await complete(a,provider([r]))).failed,0);assert.equal(read(a).author,'new.name');assert.deepEqual(read(a).images,[url('one0'),url('two0')]);}finally{a.sqlite.close();}
 const p=await setup();try{const before=read(p);assert.equal((await complete(p,provider([{...row(),ownerUsername:'new.name',childPosts:[row().childPosts[0]]}]))).updated,0);assert.deepEqual(read(p),before);}finally{p.sqlite.close();}
});
test('photos under new file names follow their position only when the rest of the post is unchanged',async()=>{
 const image=name=>({type:'Image',displayUrl:url(name,'new')}),video=name=>({type:'Video',displayUrl:url(name,'new')});
 const run=async childPosts=>{const s=await setup();try{
  s.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,confirmed_hash) VALUES(?,?,?)').run(url('one0'),'hash1','confirmed1');
  const before=s.sqlite.prepare('SELECT data FROM instagram_review').get().data,result=await complete(s,provider([{...row(),childPosts}]));
  assert.equal(s.sqlite.prepare("SELECT COUNT(*) n FROM x_fingerprints WHERE url LIKE '%fresh%'").get().n,0,'a new file never receives stored duplicate evidence');
  return {result,kept:s.sqlite.prepare('SELECT data FROM instagram_review').get().data===before,aliases:s.sqlite.prepare('SELECT source_url,preview_url FROM instagram_preview_urls ORDER BY source_url').all().map(r=>[r.source_url,r.preview_url]),error:s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts').get().last_error};
 }finally{s.sqlite.close();}};
 const all=await run([image('fresh1'),image('fresh2')]);assert.equal(all.error,null);assert.ok(all.kept);assert.deepEqual(all.aliases,[[url('one0'),url('fresh1','new')],[url('two0'),url('fresh2','new')]]);
 const one=await run([image('one0'),image('fresh2')]);assert.equal(one.error,null);assert.deepEqual(one.aliases,[[url('two0'),url('fresh2','new')]]);
 // A different count, a photo that became a video, or a known file in another place leaves the order unproven.
 for(const children of [[image('fresh1')],[image('fresh1'),image('fresh2'),image('fresh3')],[image('fresh1'),video('fresh2')],[image('two0'),image('fresh2')]]){const r=await run(children);assert.equal(r.error,'incomplete_media');assert.deepEqual(r.aliases,[]);}
});
test('partial carousel renews confidently matched URLs and retains missing assets, ambiguous identity fails',async()=>{
 const s=await setup();try{const result=await complete(s,provider([{...row(),childPosts:[row().childPosts[0]]}]));assert.equal(result.updated,1);assert.deepEqual(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data).images,[url('one0'),url('two0','new')]);assert.equal(s.sqlite.prepare('SELECT failures FROM instagram_media_refresh_posts').get().failures,1);}finally{s.sqlite.close();}
 const a=await setup();try{const before=a.sqlite.prepare('SELECT data FROM instagram_review').get().data;const r=row();r.childPosts.push({...r.childPosts[0],displayUrl:url('two0','variant')});await complete(a,provider([r]));assert.equal(a.sqlite.prepare('SELECT data FROM instagram_review').get().data,before);}finally{a.sqlite.close();}
});
test('different rendition never receives old byte hashes or overrides confirmed dedup evidence',async()=>{
 const s=await setup();try{s.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,confirmed_hash) VALUES(?,?,?)').run(url('one0'),'hash1','confirmed1');const r=row();r.childPosts[1].displayUrl=url('one0','new','&stp=crop');await complete(s,provider([r]));assert.equal(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data).images[0],url('one0'));assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM x_fingerprints').get().n,1);}finally{s.sqlite.close();}
});
test('lost paid start is durable blocked status and never automatically replays',async()=>{
 const s=await setup();try{const {refreshInstagramMedia,instagramMediaRefreshStatus}=await load();const p=provider([],{postError:true});assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'blocked');s.advance(86400);assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'blocked');assert.equal(p.calls.length,1);assert.equal((await instagramMediaRefreshStatus(s.env)).error,'start_uncertain');}finally{s.sqlite.close();}
});
test('provider refusal proves no paid run and retries without operator recovery',async()=>{
 for(const postStatus of [400,401,402,403,404,429]){
  const s=await setup();try{const {refreshInstagramMedia}=await load();const refused=provider([],{postStatus});assert.deepEqual(await refreshInstagramMedia(s.env,{fetcher:refused.fetcher}),{status:'retry',error:'start_rejected'});assert.deepEqual({...s.sqlite.prepare('SELECT state,run_id,codes_json,last_error,starts_today,next_due_at FROM instagram_media_refresh').get()},{state:'idle',run_id:null,codes_json:'[]',last_error:'start_rejected',starts_today:1,next_due_at:s.now()+3600});assert.equal((await refreshInstagramMedia(s.env,{fetcher:refused.fetcher})).status,'idle');assert.equal(refused.calls.length,1);s.advance(3601);assert.equal((await refreshInstagramMedia(s.env,{fetcher:provider([]).fetcher})).status,'waiting');}finally{s.sqlite.close();}
 }
});
test('refused start after losing the lease leaves the reservation to fail closed',async()=>{
 const s=await setup();try{const {refreshInstagramMedia}=await load();const fetcher=async()=>{s.sqlite.exec('UPDATE instagram_media_refresh SET lease_until=0');return new Response(null,{status:403});};assert.equal((await refreshInstagramMedia(s.env,{fetcher})).status,'stale');assert.equal(s.sqlite.prepare('SELECT state FROM instagram_media_refresh').get().state,'starting');assert.equal((await refreshInstagramMedia(s.env,{fetcher})).status,'blocked');}finally{s.sqlite.close();}
});
test('ambiguous start responses stay blocked because a paid run may exist',async()=>{
 for(const postStatus of [301,408,409,500,503]){const s=await setup();try{const {refreshInstagramMedia}=await load();assert.equal((await refreshInstagramMedia(s.env,{fetcher:provider([],{postStatus}).fetcher})).status,'blocked',String(postStatus));assert.equal(s.sqlite.prepare('SELECT state FROM instagram_media_refresh').get().state,'error');}finally{s.sqlite.close();}}
});
test('expired starting lease remains blocked and preserves reserved daily budget',async()=>{
 const s=await setup();try{s.sqlite.exec("UPDATE instagram_media_refresh SET state='starting',codes_json='[\"Post_000\"]',starts_today=1,lease_until=unixepoch()-1");const {refreshInstagramMedia}=await load();const p=provider([]);assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'blocked');assert.equal(p.calls.length,0);}finally{s.sqlite.close();}
});
test('transient polling error resumes the same run without another paid start',async()=>{
 const s=await setup();try{const {refreshInstagramMedia}=await load();const start=provider([]);await refreshInstagramMedia(s.env,{fetcher:start.fetcher});s.advance();assert.equal((await refreshInstagramMedia(s.env,{fetcher:provider([],{getError:true}).fetcher})).status,'retry');assert.equal(s.sqlite.prepare('SELECT run_id,state FROM instagram_media_refresh').get().run_id,'Run123');s.advance();const p=provider([row()]);assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'complete');assert.equal(p.calls.filter(c=>c.options.method==='POST').length,0);}finally{s.sqlite.close();}
});
test('waiting lease contention and timeout release without replaying paid runs',async()=>{
 const s=await setup();try{const {refreshInstagramMedia}=await load();const p=provider([],{runStatus:'RUNNING'});await refreshInstagramMedia(s.env,{fetcher:p.fetcher});s.advance();s.sqlite.exec('UPDATE instagram_media_refresh SET lease_until=unixepoch()+60');assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'idle');s.advance(2000);const result=await refreshInstagramMedia(s.env,{fetcher:p.fetcher});assert.equal(result.status,'retry');assert.equal(result.error,'run_timeout');assert.equal(p.calls.filter(c=>c.options.method==='POST').length,1);}finally{s.sqlite.close();}
});
test('concurrent moderation, import and lost lease are preserved during renewal',async()=>{
 for(const mutation of ["UPDATE instagram_review SET status='excluded',revision=8", "UPDATE instagram_review SET data=json_set(data,'$.caption','Concurrent import')", "UPDATE instagram_media_refresh SET lease_token='other-owner'", "UPDATE instagram_media_refresh SET lease_until=unixepoch()-1"]){const s=await setup();try{const p=provider([row()],{mutate:()=>s.sqlite.exec(mutation)});await complete(s,p);const data=JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data);assert.equal(data.images[0],url('one0'));if(mutation.includes('excluded'))assert.equal(s.sqlite.prepare('SELECT status FROM instagram_review').get().status,'excluded');if(mutation.includes('caption'))assert.equal(data.caption,'Concurrent import');}finally{s.sqlite.close();}}
});
test('write failure rolls back URLs, fingerprints and completion together',async()=>{
 const s=await setup();try{s.sqlite.prepare('INSERT INTO x_fingerprints(url,hash) VALUES(?,?)').run(url('one0'),'hash1');s.sqlite.exec("CREATE TRIGGER fail_refresh BEFORE UPDATE OF last_success_at ON instagram_media_refresh BEGIN SELECT RAISE(ABORT,'injected'); END");await complete(s,provider([row()]));assert.equal(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data).images[0],url('one0'));assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM x_fingerprints').get().n,1);assert.equal(s.sqlite.prepare('SELECT state FROM instagram_media_refresh').get().state,'waiting');}finally{s.sqlite.close();}
});
test('new fingerprint evidence before commit remains on the source when using a rendition alias',async()=>{
 const s=await setup();try{
  const batch=s.DB.batch.bind(s.DB);let injected=false;
  s.DB.batch=async statements=>{if(!injected&&statements.some(q=>q.sql.startsWith('UPDATE instagram_review'))){injected=true;s.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,confirmed_hash) VALUES(?,?,?)').run(url('one0'),'late-hash','late-confirmed');}return batch(statements);};
  const r=row();r.childPosts[1].displayUrl=url('one0','new','&stp=crop');
  const result=await complete(s,provider([r]));assert.equal(result.status,'complete');assert.equal(result.aliased,1);
  assert.equal(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data).images[0],url('one0'));
  assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM x_fingerprints').get().n,1);
  assert.equal(s.sqlite.prepare('SELECT preview_url FROM instagram_preview_urls WHERE source_url=?').get(url('one0')).preview_url,url('one0','new','&stp=crop'));
 }finally{s.sqlite.close();}
});
test('cron keeps collection and refresh failures separate and private status exposes refresh',async()=>{
 const s=await setup();const previous=globalThis.fetch;try{
  s.env.APIFY_TASK_ID='Task123';
  const prepare=s.DB.prepare.bind(s.DB);s.DB.prepare=sql=>{if(sql.startsWith('INSERT OR IGNORE INTO instagram_sync('))throw Error('injected sync failure');return prepare(sql);};
  const p=provider([]);globalThis.fetch=p.fetcher;
  await worker.scheduled({cron:'2-59/5 * * * *'},s.env,{waitUntil:()=>{}});
  assert.equal(p.calls.filter(c=>c.options.method==='POST').length,1);
  const response=await handleApi(new Request('https://example.test/api/admin/instagram/sync'),s.env,{});
  assert.equal((await response.json()).refresh.status,'waiting');
 }finally{globalThis.fetch=previous;s.sqlite.close();}
});
test('public feed and private status reads cannot start a paid run',async()=>{
 const s=await setup();const previous=globalThis.fetch;try{
  const p=provider([]);globalThis.fetch=p.fetcher;
  const response=await worker.fetch(new Request('https://example.test/api/feed'),{...s.env,PUBLIC_FEED_ENABLED:'true',PUBLIC_RATE_LIMITER:{limit:async()=>({success:true})}},{});
  assert.equal(response.status,200);
  await handleApi(new Request('https://example.test/api/admin/instagram/sync'),s.env,{});
  assert.equal(p.calls.length,0);
 }finally{globalThis.fetch=previous;s.sqlite.close();}
});
test('new UTC day restores daily start budget and only visible collected images are selected',async()=>{
 const s=await setup(2);try{
  s.sqlite.exec("UPDATE instagram_review SET status='excluded' WHERE code='Post_001'; UPDATE instagram_media_refresh SET starts_today=2,budget_day=CAST(unixepoch()/86400 AS INTEGER)");
  const {refreshInstagramMedia}=await load();const p=provider([]);assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'budget_wait');s.advance(86400);
  assert.equal((await refreshInstagramMedia(s.env,{fetcher:p.fetcher})).status,'waiting');
  assert.deepEqual(JSON.parse(p.calls[0].options.body).directUrls,['https://www.instagram.com/p/Post_000/']);
  assert.equal(s.sqlite.prepare('SELECT starts_today FROM instagram_media_refresh').get().starts_today,1);
 }finally{s.sqlite.close();}
});
test('an explicitly failed requested post backs off without blocking other successful rows',async()=>{
 const s=await setup(2);try{
  const before=s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_001').data;
  const result=await complete(s,provider([row(),{inputUrl:'https://www.instagram.com/p/Post_001/',error:'Post not found'}]));
  assert.equal(result.status,'complete');assert.equal(result.updated,1);assert.equal(result.failed,1);
  assert.equal(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_000').data).images[0],url('one0','new'));
  assert.equal(s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_001').data,before);
  assert.equal(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts WHERE code=?').get('Post_001').last_error,'provider_post_error');
 }finally{s.sqlite.close();}
});
test('dataset rejection diagnostics identify the guard without exposing provider text, URLs or tokens',async()=>{
 const scenarios=[
  {rows:{error:'secret-value'},error:'dataset_shape'},
  {rows:[row(),row()],error:'dataset_count:1:2'},
  {count:2,rows:[row(),row()],error:'dataset_duplicate:Post_000'},
  {rows:[{...row(),timestamp:'not-a-date'}],error:'dataset_normalize:Post_000'},
  {rows:[{...row(),childPosts:[{type:'Image',displayUrl:'https://example.test/secret-value'}]}],error:'dataset_child_media:Post_000:1:0'},
  {rows:[{inputUrl:'https://example.test/secret-value',error:'secret-value'}],error:'dataset_error_identity:0:unmatched:other'},
  {rows:[{inputUrl:'https://www.instagram.com/reel/Post_000/',error:'secret-value'}],error:'dataset_error_identity:0:unmatched:requested_post_variant'},
  {rows:[{inputUrl:'https://instagram.com/p/Post_000',error:'secret-value'}],error:'dataset_error_identity:0:unmatched:requested_post_variant'},
  {rows:[{inputUrl:'https://www.instagram.com/p/Post_000/',shortCode:'Wrong_123',error:'secret-value'}],error:'dataset_error_identity:0:shortcode_mismatch'},
  {rows:[{inputUrl:'https://www.instagram.com/p/Post_000/',url:'https://www.instagram.com/reel/Post_000/',error:'secret-value'}],error:'dataset_error_identity:0:url_disagreement:requested_canonical:requested_post_variant'},
  {rows:[{...row(),error:{token:'secret-value'}}],error:'dataset_error_shape:Post_000'},
  {rows:[{...row(),shortCode:'secret-value\n'}],error:'dataset_identity:0:invalid'}
 ];
 for(const scenario of scenarios){const s=await setup(scenario.count??1);try{
  const before=s.sqlite.prepare('SELECT code,data FROM instagram_review ORDER BY code').all();
  const result=await complete(s,provider(scenario.rows));assert.equal(result.error,scenario.error);assert.equal(result.updated,0);
  assert.equal(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh').get().last_error,scenario.error);
  assert.deepEqual(s.sqlite.prepare('SELECT code,data FROM instagram_review ORDER BY code').all(),before);
  assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM instagram_preview_urls').get().n,0);assert.ok(!JSON.stringify(result).includes('secret-value'));
 }finally{s.sqlite.close();}}
});
const canonical=code=>`https://www.instagram.com/p/${code}/`;
const redirected=(input,target=0)=>{const r=row(target);return {...r,childPosts:r.childPosts.map(c=>({...c,displayUrl:c.displayUrl.replace('oh=new','oh=redirected')})),inputUrl:canonical(input),url:canonical(`Post_00${target}`)};};
test('rows redirected from other requested URLs are ignored instead of failing the batch',async()=>{
 const s=await setup(3);try{const result=await complete(s,provider([redirected('Post_001'),{...row(),inputUrl:canonical('Post_000'),url:canonical('Post_000')},redirected('Post_002')]));assert.equal(result.status,'complete');assert.equal(result.updated,1);assert.equal(result.failed,2);assert.deepEqual(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_000').data).images,[url('one0','new'),url('two0','new')]);for(const code of ['Post_001','Post_002'])assert.equal(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts WHERE code=?').get(code).last_error,'redirected_post');}finally{s.sqlite.close();}
});
test('a redirected row never renews its target and repeated answers to one request still fail',async()=>{
 const s=await setup(2);try{const before=s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_000').data;const result=await complete(s,provider([redirected('Post_001')]));assert.equal(result.updated,0);assert.equal(s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_000').data,before);assert.equal(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts WHERE code=?').get('Post_000').last_error,'missing_post');}finally{s.sqlite.close();}
 const d=await setup(2);try{assert.equal((await complete(d,provider([redirected('Post_001'),redirected('Post_001')]))).error,'dataset_duplicate:unrequested');}finally{d.sqlite.close();}
});
test('valid foreign rows are ignored while exact requested rows recover and missing requests retain originals',async()=>{
 const s=await setup(2);try{
  const missing=s.sqlite.prepare('SELECT * FROM instagram_review WHERE code=?').get('Post_001');
  s.sqlite.prepare("UPDATE instagram_media_refresh SET state='waiting',run_id='Run123',codes_json=?,started_at=unixepoch(),starts_today=2,budget_day=CAST(unixepoch()/86400 AS INTEGER)").run(JSON.stringify(['Post_000','Post_001']));
  const p=provider([row(),{...row(),shortCode:'Foreign_123'}]),{refreshInstagramMedia}=await load();const result=await refreshInstagramMedia(s.env,{fetcher:p.fetcher});
  assert.equal(result.status,'complete');assert.equal(result.updated,1);assert.equal(result.failed,1);assert.equal(result.unknownRows,1);
  assert.deepEqual(s.sqlite.prepare('SELECT * FROM instagram_review WHERE code=?').get('Post_001'),missing);
  assert.equal(JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_000').data).image,url('one0','new'));
  assert.equal(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts WHERE code=?').get('Post_001').last_error,'missing_post');
  assert.equal(s.sqlite.prepare('SELECT last_error,starts_today FROM instagram_media_refresh').get().starts_today,2);assert.ok(p.calls.every(c=>c.options.method==='GET'));
  assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM instagram_review').get().n,2);
 }finally{s.sqlite.close();}
});
test('solely foreign rows cannot write source metadata, unsafe URLs, aliases or fingerprints',async()=>{
 const s=await setup();try{
  const before=s.sqlite.prepare('SELECT * FROM instagram_review').get();s.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,confirmed_hash) VALUES(?,?,?)').run(url('one0'),'old-hash','reviewed-hash');
  s.sqlite.prepare("UPDATE instagram_media_refresh SET state='waiting',run_id='Run123',codes_json=?,started_at=unixepoch(),starts_today=2,budget_day=CAST(unixepoch()/86400 AS INTEGER)").run(JSON.stringify(['Post_000']));
  const p=provider([{shortCode:'Foreign_123',ownerUsername:'test.author',caption:'Hostile metadata',type:'Image',displayUrl:'https://example.test/unsafe-url'}]),{refreshInstagramMedia}=await load();const result=await refreshInstagramMedia(s.env,{fetcher:p.fetcher});
  assert.equal(result.status,'complete');assert.equal(result.updated,0);assert.equal(result.failed,1);assert.equal(result.unknownRows,1);
  assert.deepEqual(s.sqlite.prepare('SELECT * FROM instagram_review').get(),before);assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM instagram_preview_urls').get().n,0);
  assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM x_fingerprints').get().n,1);assert.equal(s.sqlite.prepare('SELECT last_error FROM instagram_media_refresh_posts').get().last_error,'missing_post');assert.ok(p.calls.every(c=>c.options.method==='GET'));
 }finally{s.sqlite.close();}
});
test('foreign rows still obey duplicate, author, normalization and child-media validation',async()=>{
 const foreign={...row(),shortCode:'Foreign_123'};
 for(const scenario of [{rows:[foreign,foreign],error:'dataset_duplicate:unrequested'},{rows:[{...foreign,ownerUsername:'bad/author'}],error:'invalid_author'},{rows:[{...foreign,timestamp:'bad-date'}],error:'dataset_normalize:unrequested'},{rows:[{...foreign,childPosts:[{type:'Image',displayUrl:'https://example.test/unsafe'}]}],error:'dataset_child_media:unrequested:1:0'}]){
  const s=await setup(2);try{const before=s.sqlite.prepare('SELECT code,data FROM instagram_review ORDER BY code').all();const result=await complete(s,provider(scenario.rows));assert.equal(result.error,scenario.error);assert.deepEqual(s.sqlite.prepare('SELECT code,data FROM instagram_review ORDER BY code').all(),before);}finally{s.sqlite.close();}
 }
});

const parked=30*86400;
const seedFailures=(s,code,failures,error)=>s.sqlite.prepare('INSERT INTO instagram_media_refresh_posts(code,next_due_at,failures,last_error) VALUES(?,0,?,?)').run(code,failures,error);
const refreshState=(s,code)=>s.sqlite.prepare('SELECT failures,next_due_at,last_error,last_success_at FROM instagram_media_refresh_posts WHERE code=?').get(code);
test('a request answered by another post is parked for a month instead of retried daily',async()=>{
 const s=await setup(2);try{
  const before=s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_001').data;
  const result=await complete(s,provider([{...row(),inputUrl:canonical('Post_000'),url:canonical('Post_000')},redirected('Post_001')]));
  assert.equal(result.failed,1);const state=refreshState(s,'Post_001');
  assert.equal(state.last_error,'redirected_post');assert.equal(state.next_due_at,s.now()+parked);
  assert.equal(s.sqlite.prepare('SELECT data FROM instagram_review WHERE code=?').get('Post_001').data,before);
 }finally{s.sqlite.close();}
});
test('a post reported not_found is parked only after repeated failures',async()=>{
 for(const [failures,error,want,delay] of [[2,'not_found','provider_post_error',14400],[3,'not_found','post_unavailable',parked],[9,'Post not found','provider_post_error',86400]]){
  const s=await setup(2);try{
   seedFailures(s,'Post_001',failures,'provider_post_error');
   await complete(s,provider([row(),{url:canonical('Post_001'),error}]));
   const state=refreshState(s,'Post_001');assert.equal(state.last_error,want);assert.equal(state.next_due_at,s.now()+delay);assert.equal(state.failures,failures+1);
  }finally{s.sqlite.close();}
 }
});
test('photos the post no longer has are dropped after repeated incomplete answers',async()=>{
 const fewer=()=>({...row(),childPosts:[row().childPosts[0]]});
 const s=await setup();try{
  seedFailures(s,'Post_000',3,'incomplete_media');
  s.sqlite.prepare('INSERT INTO instagram_preview_urls(code,source_url,preview_url,updated_at) VALUES(?,?,?,0)').run('Post_000',url('one0'),url('one0','alias'));
  const result=await complete(s,provider([fewer()]));assert.equal(result.updated,1);assert.equal(result.failed,0);
  const data=JSON.parse(s.sqlite.prepare('SELECT data FROM instagram_review').get().data);
  assert.deepEqual(data.images,[url('two0','new')]);assert.deepEqual(data.media,[{previewUrl:url('two0','new'),kind:'image'}]);
  if('image' in data)assert.equal(data.image,url('two0','new'));
  const state=refreshState(s,'Post_000');assert.equal(state.last_error,null);assert.equal(state.failures,0);assert.equal(state.next_due_at,s.now()+3*86400);
  assert.equal(s.sqlite.prepare('SELECT COUNT(*) n FROM instagram_preview_urls').get().n,0);
 }finally{s.sqlite.close();}
 // Too few repeats, a different earlier failure, or an unknown photo in the answer keep every stored photo.
 for(const [failures,error,rows] of [[2,'incomplete_media',[fewer()]],[5,'missing_post',[fewer()]],[5,'incomplete_media',[{...row(),childPosts:[row().childPosts[0],{type:'Image',displayUrl:url('other0','new')}]}]]]){
  const k=await setup();try{
   seedFailures(k,'Post_000',failures,error);await complete(k,provider(rows));
   assert.equal(JSON.parse(k.sqlite.prepare('SELECT data FROM instagram_review').get().data).images.length,2);
   const state=refreshState(k,'Post_000');assert.equal(state.last_error,'incomplete_media');assert.equal(state.failures,failures+1);
  }finally{k.sqlite.close();}
 }
});
