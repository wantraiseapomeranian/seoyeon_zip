import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {importInstagram} from '../src/instagram-import.mjs';
import {recoverInstagramCovers} from '../src/instagram-cover-recovery.mjs';

const live=Math.floor(Date.now()/1000+86400).toString(16);
const url=(name,oe='60000000')=>`https://scontent.cdninstagram.com/v/t51/${name}.jpg?oh=a&oe=${oe}`;
const video=(shortCode,name,oe,more={})=>({shortCode,ownerUsername:'test.author',caption:'서연',timestamp:'2026-09-01',type:'Video',displayUrl:url(name,oe),...more});
function setup(t,posts){
 const s=testDatabase();t.after(()=>s.sqlite.close());
 return importInstagram(s.DB,posts).then(()=>{
  s.sqlite.exec("UPDATE instagram_review SET status='kept'");
  s.env={DB:s.DB,APIFY_SYNC_ENABLED:'true',APIFY_TOKEN:'t'};s.starts=[];s.downloads=[];s.rows=[];s.run='SUCCEEDED';
  s.fetcher=async(u,options)=>{
   if(options?.method==='POST'){s.starts.push({u,body:JSON.parse(options.body)});return s.start?s.start():Response.json({data:{id:'run1'}});}
   if(u.includes('/actor-runs/'))return Response.json({data:{id:'run1',status:s.run,defaultDatasetId:'data1'}});
   if(u.includes('/datasets/'))return Response.json(s.rows);
   s.downloads.push(u);return new Response(new Uint8Array([1,2]),{headers:{'Content-Type':'image/jpeg'}});
  };
  s.request=()=>s.sqlite.exec('INSERT INTO instagram_cover_recovery DEFAULT VALUES');
  s.step=()=>recoverInstagramCovers(s.env,{fetcher:s.fetcher});
  s.saved=()=>s.sqlite.prepare('SELECT code,file FROM instagram_covers ORDER BY code,file').all().map(r=>r.code+'/'+r.file);
  s.state=()=>s.sqlite.prepare('SELECT state FROM instagram_cover_recovery ORDER BY id DESC').get().state;
  return s;
 });
}

test('nothing is looked up without a request, and one request starts exactly one capped run',async t=>{
 const s=await setup(t,[video('Video_1','one'),video('Video_2','two',live),{...video('Photo_1','three'),type:'Image'}]);
 assert.equal((await s.step()).status,'idle');assert.equal(s.starts.length,0);
 s.request();assert.equal((await s.step()).status,'waiting');
 assert.equal(s.starts.length,1);assert.match(s.starts[0].u,/maxTotalChargeUsd=0\.05/);
 assert.deepEqual(s.starts[0].body.directUrls,['https://www.instagram.com/p/Video_1/'],'only expired video covers are requested');
 s.rows=[video('Video_1','one',live)];
 const result=await s.step();assert.equal(result.status,'done');assert.equal(result.saved,1);assert.deepEqual(s.saved(),['Video_1/one.jpg']);
 for(let i=0;i<3;i++)assert.equal((await s.step()).status,'idle');assert.equal(s.starts.length,1);
});

test('a renamed file is accepted only for a single video, and carousels match by file name',async t=>{
 const child=(name,type,oe)=>({type,displayUrl:url(name,oe)}),sidecar=(code,list)=>video(code,'x',undefined,{type:'Sidecar',childPosts:list});
 const s=await setup(t,[video('Video_1','one'),sidecar('Mixed_1',[child('photo','Image'),child('a','Video'),child('b','Video')])]);
 s.request();await s.step();
 s.rows=[video('Video_1','renamed',live),sidecar('Mixed_1',[child('photo','Image',live),child('a','Video',live),child('other','Video',live)])];
 const result=await s.step();
 assert.deepEqual(s.saved(),['Mixed_1/a.jpg','Video_1/one.jpg']);assert.equal(result.renamed,1);assert.deepEqual(result.failed,['Mixed_1']);
 assert.ok(!s.downloads.some(u=>u.includes('photo')||u.includes('other')));
});

test('deleted, foreign, wrong-author and hidden posts store nothing and are not requested again',async t=>{
 const s=await setup(t,['Gone_1','Moved_1','Owner_1','Hidden_1'].map((c,i)=>video(c,'v'+i)));
 s.request();await s.step();s.sqlite.exec("UPDATE instagram_review SET status='excluded' WHERE code='Hidden_1'");
 s.rows=[{error:'not_found',inputUrl:'https://www.instagram.com/p/Gone_1/'},video('Other_1','v1',live),video('Owner_1','other',live,{ownerUsername:'someone'}),video('Hidden_1','v3',live)];
 const result=await s.step();assert.equal(result.status,'done');assert.equal(result.saved,0);assert.deepEqual(s.saved(),[]);
 assert.deepEqual([...result.failed].sort(),['Gone_1','Moved_1','Owner_1']);
 s.request();assert.equal((await s.step()).requested,0);assert.equal(s.starts.length,1);assert.equal(s.state(),'done');
});

test('a renamed account keeps its cover when the file is the same',async t=>{
 const s=await setup(t,[video('Video_1','one')]);s.request();await s.step();s.rows=[video('Video_1','one',live,{ownerUsername:'new.name'})];
 assert.equal((await s.step()).saved,1);assert.deepEqual(s.saved(),['Video_1/one.jpg']);
});

test('an uncertain start is never repeated, while a refused start stops with its reason',async t=>{
 for(const [start,error] of [[()=>{throw Error('network');},'start_uncertain'],[()=>new Response('',{status:500}),'start_uncertain'],[()=>Response.json({}),'start_uncertain'],[()=>new Response('',{status:402}),'start_rejected']]){
  const s=await setup(t,[video('Video_1','one')]);s.start=start;s.request();
  assert.deepEqual(await s.step(),{status:'error',error});assert.equal((await s.step()).status,'idle');assert.equal(s.starts.length,1);assert.equal(s.state(),'error');
 }
 const s=await setup(t,[video('Video_1','one')]);s.sqlite.exec("INSERT INTO instagram_cover_recovery(state) VALUES('starting')");
 assert.equal((await s.step()).status,'idle');assert.equal(s.starts.length,0,'an interrupted start is left for a person');
});

test('polling waits for the run, survives provider failures and reports a failed run',async t=>{
 const s=await setup(t,[video('Video_1','one')]);s.request();await s.step();
 s.run='RUNNING';assert.equal((await s.step()).status,'waiting');
 const fetcher=s.fetcher;s.fetcher=async()=>{throw Error('network');};await assert.rejects(s.step());assert.equal(s.state(),'waiting');s.fetcher=fetcher;
 s.run='FAILED';assert.deepEqual(await s.step(),{status:'error',error:'run_failed'});assert.equal(s.starts.length,1);
});

test('a batch holds at most 18 posts and later requests continue with the rest',async t=>{
 const s=await setup(t,Array.from({length:20},(_,i)=>video('Video_'+i,'v'+i)));
 s.request();await s.step();assert.equal(s.starts[0].body.directUrls.length,18);await s.step();
 s.request();await s.step();assert.equal(s.starts[1].body.directUrls.length,2);
});

test('disabled collection starts nothing',async t=>{
 const s=await setup(t,[video('Video_1','one')]);s.env.APIFY_SYNC_ENABLED='false';s.request();assert.equal((await s.step()).status,'disabled');assert.equal(s.starts.length,0);
});
