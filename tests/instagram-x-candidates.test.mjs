import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {handleInstagramReview} from '../src/instagram-review.mjs';
import {readFeed} from '../src/feed.mjs';

const igUrl='https://a.cdninstagram.com/v/a.jpg?oh=1',zero='0'.repeat(16),bits=n=>((1n<<BigInt(n))-1n).toString(16).padStart(16,'0');
const day=86400_000,base=Date.parse('2026-09-10T00:00:00.000Z');
function setup({ratio=[510,680],kind='image',publishedAt=new Date(base).toISOString(),match=null}={}){
 const d=testDatabase();
 d.sqlite.prepare('INSERT INTO instagram_review(code,data,status,imported_at) VALUES(?,?,?,?)').run('Post_1',JSON.stringify({author:'ig',url:'https://www.instagram.com/p/Post_1/',publishedAt,images:[igUrl],media:[{kind,previewUrl:igUrl}],mediaCount:1,reasons:[]}),'kept','2026-09-10');
 d.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,dhash,width,height,confirmed_hash,candidate_metadata_json) VALUES(?,?,?,?,?,?,?)').run(igUrl,'hi',zero,...ratio,match?'hm':null,match?JSON.stringify({origin:'instagram_auto_match',rightImageUrl:match,distance:1}):null);
 return d;
}
function addX(d,id,{crop34=null,crop45=null,offset=0,kind='image',hidden=false}={}){
 const url=`https://pbs.twimg.com/media/${id}.jpg`;
 d.sqlite.prepare('INSERT INTO posts VALUES (?,?)').run('x:'+id,JSON.stringify({id:'x:'+id,platformPostId:String(id),authorHandle:'a'+id,canonicalUrl:`https://x.com/a${id}/status/${id}`,publishedAt:new Date(base+offset).toISOString(),media:[{kind,previewUrl:url}]}));
 d.sqlite.prepare('INSERT INTO x_fingerprints(url,hash,dhash,width,height,crop_3_4,crop_4_5) VALUES(?,?,?,?,?,?,?)').run(url,'h'+id,bits(40),400,600,crop34??(crop45&&bits(40)),crop45??(crop34&&bits(40)));
 if(hidden)d.sqlite.prepare("INSERT INTO x_quality(post_id,decision) VALUES(?,'hidden')").run('x:'+id);
 return url;
}
const comparison=async d=>(await (await handleInstagramReview(new Request('https://example.test/api/admin/instagram?status=all'),{DB:d.DB})).json()).items[0].xComparison;
const check=async(options,xs,expected)=>{const d=setup(options);try{xs.forEach(([id,x])=>addX(d,id,x));assert.deepEqual((await comparison(d)).candidates.map(c=>[c.author,c.distance]),expected);}finally{d.sqlite.close();}};

test('a crop within 9 bits is a candidate and one at 10 bits is not',async()=>{
 await check({},[[1,{crop34:bits(9)}]],[['a1',9]]);
 await check({},[[1,{crop34:bits(10)}]],[]);
});
test('the crop of the Instagram photo\'s own ratio is compared',async()=>{
 await check({ratio:[544,680]},[[1,{crop34:zero,crop45:bits(20)}],[2,{crop34:bits(20),crop45:bits(3)}]],[['a2',3]]);
 await check({ratio:[680,680]},[[1,{crop34:zero,crop45:zero}]],[]);
});
test('only X photos published within three days count, videos never',async()=>{
 await check({},[[1,{crop34:zero,offset:3*day}]],[['a1',0]]);
 await check({},[[1,{crop34:zero,offset:-3*day-1}]],[]);
 await check({},[[1,{crop34:zero,kind:'video'}]],[]);
 await check({kind:'video'},[[1,{crop34:zero}]],[]);
 await check({publishedAt:null},[[1,{crop34:zero}]],[]);
});
test('the closest photo wins even when hidden; a tie goes to the one the feed shows',async()=>{
 await check({},[[1,{crop34:zero,hidden:true}],[2,{crop34:bits(4)}]],[['a1',0]]);
 await check({},[[1,{crop34:bits(4),hidden:true}],[2,{crop34:bits(4)}]],[['a2',4]]);
});
test('shown follows the photo group, as the feed does',async()=>{
 for(const [secondHidden,shown] of [[false,true],[true,false]]){
  const d=setup();try{
   // Post 1 is hidden, but post 2 carries the same photo (same confirmed group) without a crop hash of its own.
   addX(d,1,{crop34:zero,hidden:true});addX(d,2,{hidden:secondHidden});
   d.sqlite.exec("UPDATE x_fingerprints SET confirmed_hash='group' WHERE hash IN ('h1','h2')");
   const [candidate]=(await comparison(d)).candidates;assert.equal(candidate.author,'a1');assert.equal(candidate.shown,shown);
  }finally{d.sqlite.close();}
 }
 // Both posts are eligible and the feed shows post 1 as the representative: the picture of post 2 counts as shown.
 const d=setup();try{addX(d,1);addX(d,2,{crop34:zero});d.sqlite.exec("UPDATE x_fingerprints SET confirmed_hash='group' WHERE hash IN ('h1','h2')");
  const [candidate]=(await comparison(d)).candidates;assert.equal(candidate.author,'a2');assert.equal(candidate.shown,true);}finally{d.sqlite.close();}
});
test('an automatic match suppresses candidates, and a candidate never changes the feed',async()=>{
 const d=setup({match:'https://pbs.twimg.com/media/9.jpg'});try{addX(d,1,{crop34:zero});assert.deepEqual((await comparison(d)).candidates,[]);}finally{d.sqlite.close();}
 const e=setup();try{
  // Two Instagram photos, so a single hidden photo would show up as well.
  const second=igUrl.replace('/a.jpg','/b.jpg');
  e.sqlite.prepare("UPDATE instagram_review SET data=json_set(data,'$.images[1]',?,'$.media[1]',json(?),'$.mediaCount',2)").run(second,JSON.stringify({kind:'image',previewUrl:second}));
  addX(e,1);const before=await readFeed(e.DB,new URLSearchParams());assert.deepEqual((await comparison(e)).candidates,[]);
  e.sqlite.exec(`UPDATE x_fingerprints SET crop_3_4='${zero}',crop_4_5='${zero}' WHERE hash='h1'`);const found=await comparison(e);
  assert.deepEqual(found.candidates,[{position:0,image:'https://pbs.twimg.com/media/1.jpg',url:'https://x.com/a1/status/1',author:'a1',publishedAt:new Date(base).toISOString(),distance:0,shown:true}]);
  assert.deepEqual(found.matches,[]);assert.equal(found.compared,1);
  const after=await readFeed(e.DB,new URLSearchParams());assert.deepEqual(after,before);
  assert.deepEqual(after.posts.map(p=>p.id).sort(),['ig:Post_1','x:1']);assert.equal(after.posts.find(p=>p.id==='ig:Post_1').media.length,2);
 }finally{e.sqlite.close();}
});
test('a photo left out of the cropped comparison is counted, whatever the reason',async()=>{
 const skipped=async options=>{const d=setup(options);try{addX(d,1,{crop34:bits(20)});return (await comparison(d)).cropSkipped;}finally{d.sqlite.close();}};
 assert.equal(await skipped(),undefined);assert.equal(await skipped({match:'https://pbs.twimg.com/media/9.jpg'}),undefined);
 assert.equal(await skipped({publishedAt:null}),1);assert.equal(await skipped({ratio:[600,600]}),1);assert.equal(await skipped({kind:'unknown'}),1);assert.equal(await skipped({kind:'video'}),undefined);
});
test('the number of X photos compared is reported, so an empty window is not a finished comparison',async()=>{
 const d=setup();try{
  assert.equal((await comparison(d)).xCompared,0);addX(d,1,{offset:4*86400_000,crop34:zero});assert.equal((await comparison(d)).xCompared,0);
  addX(d,2,{crop34:bits(20)});addX(d,3);const found=await comparison(d);assert.equal(found.xCompared,1);assert.equal(found.xWaiting,1);
 }finally{d.sqlite.close();}
});
test('X photos in the window that cannot be compared yet are counted, until their crops are filled in',async()=>{
 const d=setup();try{
  const url=addX(d,1);addX(d,2,{crop34:bits(20)});addX(d,3,{offset:4*86400_000});
  assert.equal((await comparison(d)).xWaiting,1);assert.deepEqual((await comparison(d)).candidates,[]);
  const collected=addX(d,4);d.sqlite.prepare('DELETE FROM x_fingerprints WHERE url=?').run(collected);assert.equal((await comparison(d)).xWaiting,2);
  addX(d,5,{crop34:bits(9)});assert.equal((await comparison(d)).candidates.length,1);assert.equal((await comparison(d)).xWaiting,2);
  d.sqlite.prepare("DELETE FROM posts WHERE id IN ('x:4','x:5')").run();
  d.sqlite.prepare('UPDATE x_fingerprints SET crop_3_4=?,crop_4_5=? WHERE url=?').run(zero,bits(40),url);
  const filled=await comparison(d);assert.equal('xWaiting' in filled,false);assert.deepEqual(filled.candidates.map(c=>c.author),['a1']);
 }finally{d.sqlite.close();}
});
test('media of an unknown kind gets no candidate, because it may be a video cover',async()=>{
 const d=setup();try{
  addX(d,1,{crop34:zero});assert.equal((await comparison(d)).candidates.length,1);
  d.sqlite.exec("UPDATE instagram_review SET data=json_set(data,'$.media[0].kind','unknown')");assert.deepEqual((await comparison(d)).candidates,[]);
  d.sqlite.exec("UPDATE instagram_review SET data=json_remove(data,'$.media')");assert.deepEqual((await comparison(d)).candidates,[]);
 }finally{d.sqlite.close();}
});
test('every X photo in the window is compared, however many there are',async()=>{
 const d=setup();try{
  d.sqlite.exec('BEGIN');for(let n=1;n<=700;n++)addX(d,n,{crop34:n===700?zero:bits(20),offset:n});d.sqlite.exec('COMMIT');
  const found=await comparison(d);assert.deepEqual(found.candidates.map(c=>[c.author,c.distance]),[['a700',0]]);assert.equal('candidatesFailed' in found,false);
 }finally{d.sqlite.close();}
});
test('a failing candidate query leaves the review list and automatic matches intact',async()=>{
 const matchUrl='https://pbs.twimg.com/media/9.jpg',d=setup({match:matchUrl});try{
  const second=igUrl.replace('/a.jpg','/b.jpg');
  d.sqlite.prepare("UPDATE instagram_review SET data=json_set(data,'$.images[1]',?,'$.media[1]',json(?))").run(second,JSON.stringify({kind:'image',previewUrl:second}));
  d.sqlite.prepare("INSERT INTO x_fingerprints(url,hash,dhash,width,height) VALUES(?,'h-second',?,510,680)").run(second,zero);
  const prepare=d.DB.prepare;d.DB.prepare=sql=>{if(sql.includes('crop_3_4'))throw Error('D1_ERROR');return prepare.call(d.DB,sql);};
  const found=await comparison(d);assert.equal(found.candidatesFailed,true);assert.deepEqual(found.candidates,[]);assert.equal(found.matches[0].image,matchUrl);assert.equal(found.compared,2);
 }finally{d.sqlite.close();}
});
