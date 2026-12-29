// Measures the real Instagram review API in workerd/D1 with more X photos than any production window holds (195).
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
if(process.argv[2]!=='--local')throw Error('Use --local; this script only uses a temporary local D1 database.');
const entry=`import {handleInstagramReview} from './src/instagram-review.mjs';
export default {fetch:(request,env)=>handleInstagramReview(request,env,{})};`;
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'neutral',mainFields:['module','main'],conditions:['workerd','worker','browser'],external:['node:*','buffer'],write:false});
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'instagram-candidates-local',modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-09-09',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],outboundService:()=>{throw Error('No external requests expected');}}]}));
const hash=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('');
try{
 const DB=await mf.getD1Database('DB');
 for(const file of readdirSync('migrations').filter(name=>name.endsWith('.sql')).sort()){let statement='';for(const part of readFileSync('migrations/'+file,'utf8').replace(/^\s*--.*$/gm,'').split(';')){statement+=part+';';if(!statement.replaceAll(';','').trim()){statement='';continue;}if(/CREATE TRIGGER/i.test(statement)&&!/END;\s*$/.test(statement))continue;await DB.prepare(statement).run();statement='';}}
 const publishedAt='2026-09-10T00:00:00.000Z',zero='0'.repeat(16);
 // One statement per table: Miniflare's proxy makes a blocking request for each prepare and bind.
 const insert=(sql,rows)=>DB.prepare(sql+' FROM json_each(?)').bind(JSON.stringify(rows)).run();
 const addX=async(from,to,crop)=>{const rows=Array.from({length:to-from},(_,i)=>{const n=from+i,url=`https://pbs.twimg.com/media/${n}.jpg`;
   return {id:'x:'+n,url,hash:'x'+n,dhash:hash(),crop34:crop(n),crop45:crop(n),post:{id:'x:'+n,platformPostId:String(n),authorHandle:'sample',canonicalUrl:'https://x.com/sample/status/'+n,publishedAt,caption:'x'.repeat(500),media:[{kind:'image',previewUrl:url}]}};});
  await insert("INSERT INTO posts SELECT json_extract(value,'$.id'),json_extract(value,'$.post')",rows);
  await insert("INSERT INTO x_fingerprints(url,hash,dhash,width,height,crop_3_4,crop_4_5) SELECT json_extract(value,'$.url'),json_extract(value,'$.hash'),json_extract(value,'$.dhash'),400,600,json_extract(value,'$.crop34'),json_extract(value,'$.crop45')",rows);};
 const photos=(n,from,to)=>Array.from({length:to-from},(_,i)=>`https://a.cdninstagram.com/v/${n}-${from+i}.jpg`),posts=Array.from({length:25},(_,n)=>n);
 const addPhotos=(from,to,dhash)=>insert("INSERT INTO x_fingerprints(url,hash,dhash,width,height) SELECT json_extract(value,'$.url'),json_extract(value,'$.url'),json_extract(value,'$.dhash'),510,680",posts.flatMap(n=>photos(n,from,to).map((url,i)=>({url,dhash:dhash(n,from+i)}))));
 await addX(0,200,n=>n?hash():'0000000000000001');
 await insert("INSERT INTO instagram_review(code,data,status,imported_at) SELECT json_extract(value,'$.code'),json_extract(value,'$.data'),'pending','2026-09-10'",posts.map(n=>({code:'Post_'+n,data:{author:'sample',url:`https://www.instagram.com/p/Post_${n}/`,publishedAt,images:photos(n,0,10),media:photos(n,0,10).map(previewUrl=>({kind:'image',previewUrl})),mediaCount:10,reasons:[]}})));
 await addPhotos(0,10,(n,i)=>n||i?hash():zero);
 const times=[];
 for(let run=0;run<5;run++){const start=performance.now(),response=await mf.dispatchFetch('https://local.test/api/admin/instagram?status=pending'),data=await response.json();times.push(performance.now()-start);
  assert.equal(response.status,200);assert.equal(data.items.length,25);assert.ok(data.items.every(p=>!p.xComparison.candidatesFailed));
  assert.deepEqual(data.items.find(p=>p.code==='Post_0'||p.url.includes('/Post_0/')).xComparison.candidates.filter(c=>c.position===0).map(c=>c.distance),[1]);}
 const median=times.sort((a,b)=>a-b)[2];console.log('중앙값 '+median.toFixed(0)+'ms');assert.ok(median<500);
 // The largest page an import allows, 25 posts x 100 photos against 600 X photos, and the densest result: photos 10-99 of every
 // post tie at distance 0 with 400 X photos of different groups, of which only the last belongs to a post the feed shows.
 await addX(200,600,()=>zero);
 await insert("INSERT INTO x_quality(post_id,decision) SELECT value,'hidden'",Array.from({length:399},(_,i)=>'x:'+(200+i)));
 await addPhotos(10,100,()=>zero);
 for(const n of posts){const images=photos(n,0,100);await DB.prepare("UPDATE instagram_review SET data=json_set(data,'$.images',json(?),'$.media',json(?)) WHERE code=?").bind(JSON.stringify(images),JSON.stringify(images.map(previewUrl=>({kind:'image',previewUrl}))),'Post_'+n).run();}
 const largest=[];
 for(let run=0;run<5;run++){const start=performance.now(),response=await mf.dispatchFetch('https://local.test/api/admin/instagram?status=pending'),data=await response.json();largest.push(performance.now()-start);
  assert.equal(response.status,200);assert.equal(data.items.length,25);assert.ok(data.items.every(p=>!p.xComparison.candidatesFailed&&p.xComparison.compared===100));
  assert.ok(data.items.every(p=>{const dense=p.xComparison.candidates.filter(c=>c.position>=10);return dense.length===90&&dense.every(c=>c.distance===0&&c.shown&&c.image.endsWith('/599.jpg'));}));}
 const largestMedian=largest.sort((a,b)=>a-b)[2];console.log('최대 입력 중앙값 '+largestMedian.toFixed(0)+'ms');assert.ok(largestMedian<800);
 console.log('PASS: 25x10 photos against 200 X photos, and 25x100 against 600 with dense ties, in workerd/D1; no remote calls');
}finally{await mf.dispose();}
