# Cropped Photo Candidates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 인스타 검토함에서 X 사진을 3:4·4:5로 자른 것과 같은 인스타 사진을 "X 같은 사진 후보"로 보여 준다.

**Architecture:** X 사진의 지문을 계산할 때 이미 푼 이미지로 가운데 자른 dHash 두 개를 함께 저장한다. 인스타 검토 API가 현재 페이지의 사진과 게시일 ±3일 X 사진을 읽을 때 비교해 가장 알맞은 후보 한 장을 돌려준다. 피드 뷰와 자동 숨김은 바꾸지 않는다.

**Tech Stack:** Cloudflare Workers, D1(SQLite), jpeg-js, node:test, 바닐라 JS.

**Spec:** `docs/superpowers/specs/2026-12-29-review-workspace-design.md` 4절과 적용 순서 1. 작업대(2~4단계)는 이 단계의 배포 확인 뒤 각각 별도 계획으로 작성하고 같은 리뷰 절차를 거친다.

**리뷰 기록 (2026-12-29):** Codex 계획 리뷰를 8차까지 받았고 8차 판정은 needs-attention이다. 사용자가 이 계획에 한해 Codex 계획 승인 없이 구현을 시작하도록 승인했다. 구현 리뷰와 푸시 조건은 그대로다. 남긴 지적: 3일 구간의 X 사진 수에 상한이 없어 아주 커지면 검토 목록 요청이 한도를 넘을 수 있다. 현재 최댓값은 195장이고 배포 전에 600장으로 측정해 기준을 넘으면 배포하지 않는다. 구간이 600장에 가까워지면 후보 계산을 별도 요청으로 분리한다.

## Global Constraints

- 후보 기준: 자른 dHash 차이값 9 이하, 게시일 차이 3일 이하(경계 포함), 사진끼리만. 영상은 제외한다.
- 기존 자동 일치(`matches`)가 있는 사진은 후보를 계산하지 않는다.
- 피드 노출, 판정 저장 API, 감사 기록 형식을 바꾸지 않는다.
- Cloudflare Images 변환과 외부 요청을 늘리지 않는다. Worker CPU 한도는 1,000ms다.
- 새 패키지를 추가하지 않는다.
- 푸시는 `node scripts/codex-review.mjs` 승인 뒤에만 한다.

---

### Task 1: X 사진의 자른 dHash 저장

**Files:**
- Create: `migrations/0041_x_crop_hashes.sql`
- Modify: `src/x-maintenance.mjs` (`dhashOf`, `fingerprintRow`, `fingerprint`)
- Modify: `tests/helpers/d1.mjs` (0040 다음 줄)
- Test: `tests/x-crop-hashes.test.mjs`

**Interfaces:**
- Produces: `cropRatios: {crop_3_4:0.75, crop_4_5:0.8}`, `ratioTolerance: 0.02`, `cropHashes({width,height,data}) → {crop_3_4:string, crop_4_5:string}` (모두 `src/x-maintenance.mjs`에서 export). 이미 그 비율인 사진도 계산하므로(사진 전체의 dHash와 같다) `NULL`은 아직 계산하지 않았다는 뜻뿐이다.

- [ ] **Step 1: 실패하는 테스트 작성** — `tests/x-crop-hashes.test.mjs`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import {testDatabase} from './helpers/d1.mjs';
import {cropHashes,hamming,maintainX} from '../src/x-maintenance.mjs';

// One scene sampled at absolute coordinates, so a window of it is a true crop.
const scene=(width,height,left=0,top=0)=>{const data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const v=128+60*Math.sin((x+left)/37)+60*Math.cos((y+top)/53+(x+left)/91),i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}
 return {width,height,data};};
const whole=picture=>cropHashes({...picture});

test('a 2:3 photo is hashed as its centred 3:4 and 4:5 crops',()=>{
 const full=whole(scene(400,600));
 // 400x533 and 400x500 windows of the same scene already have the target ratio, so their crop is the whole window.
 const threeFour=cropHashes(scene(400,533,0,33)),fourFive=cropHashes(scene(400,500,0,50));
 assert.ok(hamming(threeFour.crop_3_4,full.crop_3_4)<=2);assert.ok(hamming(fourFive.crop_4_5,full.crop_4_5)<=2);
 assert.match(full.crop_3_4,/^[0-9a-f]{16}$/);assert.match(full.crop_4_5,/^[0-9a-f]{16}$/);
 // Cropping the 3:4 window again to 4:5 is the same centred region as cropping the full photo to 4:5.
 assert.ok(hamming(threeFour.crop_4_5,full.crop_4_5)<=2);
});
test('a wide photo is cropped at its sides',()=>{
 const wide=cropHashes(scene(600,400)),centre=cropHashes(scene(320,400,140,0));
 assert.ok(hamming(wide.crop_4_5,centre.crop_4_5)<=2);assert.ok(hamming(wide.crop_3_4,centre.crop_3_4)<=2);
});
test('a trim too small to change the ratio noticeably is still cropped exactly',()=>{
 assert.equal(cropHashes(scene(520,680)).crop_3_4,cropHashes(scene(510,680,5,0)).crop_3_4);
});
test('maintenance stores crop hashes with a new X photo without another request',async()=>{
 const d=testDatabase();d.enable();const url='https://pbs.twimg.com/media/x.jpg',original=globalThis.fetch,calls=[];
 d.sqlite.prepare('INSERT INTO posts VALUES (?,?)').run('x:1',JSON.stringify({id:'x:1',platformPostId:'1',authorHandle:'first',canonicalUrl:'https://x.com/first/status/1',publishedAt:'2026-09-10T00:00:00.000Z',media:[{kind:'image',previewUrl:url}]}));
 const s=scene(400,600),body=jpeg.encode({...s,data:Buffer.from(s.data)},90).data;
 globalThis.fetch=async address=>{const u=new URL(address);calls.push(u);return u.hostname==='pbs.twimg.com'?new Response(body):new Response(null,{status:500});};
 try{
  await maintainX({DB:d.DB,COLLECTION_ENABLED:'true'});
  const row=d.sqlite.prepare('SELECT * FROM x_fingerprints WHERE url=?').get(url),expected=cropHashes(jpeg.decode(body,{useTArray:true}));
  assert.equal(row.crop_3_4,expected.crop_3_4);assert.equal(row.crop_4_5,expected.crop_4_5);
  assert.equal(calls.filter(u=>u.hostname==='pbs.twimg.com').length,2); // original for the file hash, small for the dHash
 }finally{globalThis.fetch=original;d.sqlite.close();}
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/x-crop-hashes.test.mjs`
Expected: FAIL, `does not provide an export named 'cropHashes'`

- [ ] **Step 3: 구현**

`migrations/0041_x_crop_hashes.sql`:

```sql
-- dHash of each X photo's centred 3:4 and 4:5 crops, the ratios Instagram copies are cut to. The Instagram review
-- compares them to suggest possible copies; the feed never reads them. NULL: not computed yet.
ALTER TABLE x_fingerprints ADD COLUMN crop_3_4 TEXT;
ALTER TABLE x_fingerprints ADD COLUMN crop_4_5 TEXT;
```

`tests/helpers/d1.mjs`, 0040 줄 다음:

```js
  sqlite.exec(readFileSync(new URL('../../migrations/0041_x_crop_hashes.sql',import.meta.url),'utf8'));
```

`src/x-maintenance.mjs`: `ratioTolerance`를 기존 const 묶음에서 빼 export하고 `dhashOf`를 바꾼다.

```js
const nearX=4,autoX=3,nearInstagram=7,videoWindowMs=3*86400_000;
export const ratioTolerance=.02;
// Instagram copies are often cut to these ratios; see src/instagram-x-candidates.mjs.
export const cropRatios={crop_3_4:.75,crop_4_5:.8};
```

```js
// Hashes a window of the picture; the whole picture by default.
function dhashOf({width,height,data},left=0,top=0,w=width,h=height){
 const lum=(x,y)=>{const i=((top+Math.min(h-1,Math.floor(y*h/8)))*width+left+Math.min(w-1,Math.floor(x*w/9)))*4;return data[i]*.299+data[i+1]*.587+data[i+2]*.114;};
 let dhash=0n;for(let y=0;y<8;y++)for(let x=0;x<8;x++)dhash=(dhash<<1n)|BigInt(lum(x,y)>lum(x+1,y));
 return dhash.toString(16).padStart(16,'0');
}
export function cropHashes(picture){
 const {width,height}=picture,ratio=width/height;
 return Object.fromEntries(Object.entries(cropRatios).map(([name,target])=>{
  const w=ratio>target?Math.round(height*target):width,h=ratio>target?height:Math.round(width/target);
  return [name,dhashOf(picture,Math.floor((width-w)/2),Math.floor((height-h)/2),w,h)];
 }));
}
```

`fingerprintRow`의 INSERT를 바꾼다.

```js
 return DB.prepare('INSERT INTO x_fingerprints(url,hash,dhash,width,height,near_url,candidate_metadata_json,crop_3_4,crop_4_5) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET hash=excluded.hash,dhash=excluded.dhash,width=excluded.width,height=excluded.height,near_url=excluded.near_url,candidate_metadata_json=excluded.candidate_metadata_json,crop_3_4=excluded.crop_3_4,crop_4_5=excluded.crop_4_5,error=NULL').bind(url,fp.hash,fp.dhash,fp.width,fp.height,near?.url??null,evidence,fp.crop_3_4??null,fp.crop_4_5??null);
```

`fingerprint`의 마지막 return:

```js
 return {hash,dhash:dhashOf(decoded),width:decoded.width,height:decoded.height,version:2,...cropHashes(decoded)};
```

- [ ] **Step 4: 통과 확인**

Run: `node --test tests/x-crop-hashes.test.mjs tests/instagram-x-dedup.test.mjs tests/x-quality.test.mjs tests/x-video-dedup.test.mjs tests/review-audit.test.mjs`
Expected: 모두 PASS

- [ ] **Step 5: 커밋**

```bash
git add migrations/0041_x_crop_hashes.sql src/x-maintenance.mjs tests/helpers/d1.mjs tests/x-crop-hashes.test.mjs
git commit -m "feat: hash the Instagram-shaped crops of X photos"
```

### Task 2: 검토 API가 후보를 돌려준다

**Files:**
- Create: `src/instagram-x-candidates.mjs`, `scripts/check-instagram-candidates-runtime.mjs`
- Modify: `src/instagram-review.mjs` (`xComparison`)
- Test: `tests/instagram-x-candidates.test.mjs`

**Interfaces:**
- Consumes: Task 1의 `cropRatios`, `ratioTolerance`.
- Produces: `xCandidates(DB, photos)`; `photos`는 `{code,kind,position,publishedMs,dhash,ratio}[]`, 결과는 글 코드별 `compared`(비교한 X 사진 수)·`waiting`(아직 비교할 수 없는 X 사진 수)·`skipped`(잘린 사진 비교에서 빠진 인스타 사진 수)와 `found:Map<"code:position", {image,url,author,publishedAt,distance,shown}>`이다. 입력 사진에는 `kind`가 있어야 한다. API는 `xCompared`·`xWaiting`·`cropSkipped`로 내보내고, 화면은 비교한 범위를 적는다: "사진 2장을 X 사진 63장과 비교 · 일치 없음".

- [ ] **Step 1: 실패하는 테스트 작성** — `tests/instagram-x-candidates.test.mjs`

```js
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
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/instagram-x-candidates.test.mjs`
Expected: FAIL, `Cannot read properties of undefined (reading 'map')`

- [ ] **Step 3: 구현**

`src/instagram-x-candidates.mjs`:

```js
import {cropRatios,ratioTolerance} from './x-maintenance.mjs';
// On production (2026-12-29, X photos within 3 days) copies cut from an X photo were 0-9 bits from its centred crop and
// the next shown photo was 14 away. A candidate is only shown to the reviewer; nothing is hidden by it.
const nearCrop=9,windowMs=3*86400_000;
// 32-bit halves instead of BigInt: 1.5 million comparisons, far beyond any page, take about 40ms, so none are skipped.
const halves=hash=>[parseInt(hash.slice(0,8),16)|0,parseInt(hash.slice(8),16)|0];
const bitCount=n=>{n-=(n>>>1)&0x55555555;n=(n&0x33333333)+((n>>>2)&0x33333333);return Math.imul((n+(n>>>4))&0x0f0f0f0f,0x01010101)>>>24;};

// Computed on read, so an X photo collected after the Instagram post appears without rematching.
// compared, waiting: X photos in a post's window that were compared, and cannot be compared yet. skipped: its photos left out (no date, not surely a photo, or
// not in a ratio Instagram crops to). With either, "no candidate" does not mean "compared with everything".
export async function xCandidates(DB,photos){
 const all=photos.map(p=>({...p,column:Object.keys(cropRatios).find(name=>Math.abs(p.ratio-cropRatios[name])<ratioTolerance)})),usable=p=>p.kind==='image'&&p.column&&Number.isFinite(p.publishedMs);
 const wanted=all.filter(usable),skipped=new Map();for(const p of all)if(!usable(p))skipped.set(p.code,(skipped.get(p.code)??0)+1);
 const posts=[...Map.groupBy(wanted,p=>p.code).values()],found=new Map(),compared=new Map(),waiting=new Map();if(!posts.length)return {found,compared,waiting,skipped};
 const windows=await DB.batch(posts.map(([{publishedMs}])=>DB.prepare(`SELECT p.author,p.published_at,p.canonical_url,m.url,COALESCE(f.confirmed_hash,f.hash) AS photo_group,f.crop_3_4,f.crop_4_5
  FROM x_review_posts p CROSS JOIN x_review_media m ON m.post_id=p.id AND m.kind='image' LEFT JOIN x_fingerprints f ON f.url=m.url
  WHERE p.published_ms BETWEEN ? AND ? ORDER BY p.published_ms,p.id,m.position`).bind(publishedMs-windowMs,publishedMs+windowMs)));
 // The closest X photos of each Instagram photo; more than one only when they tie.
 const nearest=posts.flatMap((group,i)=>{
  const rows=windows[i].results.filter(x=>x.crop_3_4&&x.crop_4_5),count=new Set(rows.map(x=>x.url)).size,left=new Set(windows[i].results.map(x=>x.url)).size-count;
  compared.set(group[0].code,count);
  if(left)waiting.set(group[0].code,left);
  const hashes=Object.fromEntries(Object.keys(cropRatios).map(name=>[name,rows.map(x=>halves(x[name]))]));
  return group.flatMap(photo=>{
   const [high,low]=halves(photo.dhash),crops=hashes[photo.column];let distance=nearCrop,ties=[];
   for(let n=0;n<crops.length;n++){const d=bitCount(high^crops[n][0])+bitCount(low^crops[n][1]);if(d<distance){distance=d;ties=[n];}else if(d===distance)ties.push(n);}
   return ties.length?[{key:photo.code+':'+photo.position,distance,rows,ties}]:[];
  });
 });
 if(!nearest.length)return {found,compared,waiting,skipped};
 // The feed shows one photo of each group as long as any post holding it is eligible (x_photo_rows), whichever post that is.
 const groups=new Set();for(const {rows,ties} of nearest)for(const n of ties)groups.add(rows[n].photo_group);
 const shown=new Set((await DB.prepare(`SELECT DISTINCT COALESCE(f.confirmed_hash,f.hash) AS photo_group FROM json_each(?) g CROSS JOIN x_fingerprints f INDEXED BY x_review_effective_hash ON COALESCE(f.confirmed_hash,f.hash)=g.value
  CROSS JOIN x_review_media m INDEXED BY x_review_media_url ON m.url=f.url AND m.kind IN ('image','video','gif') CROSS JOIN x_eligible e ON e.id=m.post_id`).bind(JSON.stringify([...groups])).all()).results.map(r=>r.photo_group));
 for(const {key,distance,rows,ties} of nearest){
  const x=rows[ties.find(n=>shown.has(rows[n].photo_group))??ties[0]];
  found.set(key,{image:x.url,url:x.canonical_url,author:x.author,publishedAt:x.published_at,distance,shown:shown.has(x.photo_group)});
 }
 return {found,compared,waiting,skipped};
}
```

`src/instagram-review.mjs`:

```js
import {xCandidates} from './instagram-x-candidates.mjs';
```

`xComparison`에서 `photos`를 만들 때 게시 시각을 더한다.

```js
    return images.map((url,position)=>({code:r.code,position,url,publishedMs:Date.parse(d.publishedAt),kind:d.media?.[position]?.kind,video:d.media?.[position]?.kind==='video'}));});
```

지문 조회의 선택 열에 `dhash,width,height`를 더한다(`SELECT url,dhash,width,height,dhash IS NOT NULL AS compared,...`). `byCode` 생성부터 함수 끝까지를 바꾼다.

```js
  // Candidates are a hint: the review list and the automatic matches must not depend on them.
  let candidates=new Map(),xCompared=new Map(),xWaiting=new Map(),cropSkipped=new Map(),candidatesFailed=false;
  try{({found:candidates,compared:xCompared,waiting:xWaiting,skipped:cropSkipped}=await xCandidates(DB,photos.flatMap(p=>{const f=rowsByUrl.get(p.url);return p.video||!f?.dhash||f.x_image?[]:[{code:p.code,kind:p.kind,position:p.position,publishedMs:p.publishedMs,dhash:f.dhash,ratio:f.width/f.height}];})));}
  catch(error){candidatesFailed=true;console.warn(JSON.stringify({event:'instagram_x_candidates',status:'failed',error:String(error?.message).slice(0,200)}));}
  const byCode=new Map(rows.map(r=>[r.code,{photos:0,compared:0,waiting:0,failed:0,matches:[],candidates:[],...(candidatesFailed?{candidatesFailed}:{}),...(xCompared.has(r.code)?{xCompared:xCompared.get(r.code)}:{}),...(xWaiting.has(r.code)?{xWaiting:xWaiting.get(r.code)}:{}),...(cropSkipped.has(r.code)?{cropSkipped:cropSkipped.get(r.code)}:{})}]));
  for(const p of photos){
    if(p.video)continue;const c=byCode.get(p.code),f=rowsByUrl.get(p.url),candidate=candidates.get(p.code+':'+p.position);c.photos++;
    if(candidate)c.candidates.push({position:p.position,...candidate});
    if(f?.x_image){const post=posts.get(f.x_image);c.compared++;c.matches.push({position:p.position,image:f.x_image,url:post?.canonical_url??null,author:post?.author??null,publishedAt:post?.published_at??null,distance:f.distance,shown:shown.has(f.confirmed_hash)});}
    else if(f?.compared)c.compared++;
    else if(f?.error==='perceptual_failed')c.failed++;
    else c.waiting++;
  }
  return byCode;
```

- [ ] **Step 4: 통과 확인**

Run: `node --test tests/instagram-x-candidates.test.mjs tests/instagram-x-dedup.test.mjs tests/instagram-review.test.mjs`
Expected: 모두 PASS. `xComparison` 전체를 비교하는 기존 단언에는 `candidates:[]`를 더한다.

- [ ] **Step 5: 비용 확인** — 배포 전에 실제 검토 API를 로컬 workerd와 D1(Miniflare)에서 잰다. `scripts/check-instagram-candidates-runtime.mjs`:

```js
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
```

Run: `node scripts/check-instagram-candidates-runtime.mjs --local`
보통 입력(글 25개 × 사진 10장, X 사진 200장)은 중앙값 500ms 미만이어야 한다. 가져오기 상한에 가까운 입력(글 25개 × 사진 100장, X 사진 600장)은 모든 사진의 후보가 맞게 나오고 중앙값이 800ms 미만이어야 한다. 같은 차이값의 X 사진이 400장씩 몰리는 경우를 포함한다.

Expected: PASS. 벽시계 500ms는 Worker CPU 한도 1,000ms의 절반이다. 넘으면 멈추고 원인을 확인한다. 로컬 결과는 운영 CPU를 보장하지 않으므로 Task 5에서 다시 확인한다.

- [ ] **Step 6: 커밋**

```bash
git add scripts/check-instagram-candidates-runtime.mjs src/instagram-x-candidates.mjs src/instagram-review.mjs tests/instagram-x-candidates.test.mjs tests/instagram-x-dedup.test.mjs
git commit -m "feat: suggest X photos an Instagram photo may be cropped from"
```

### Task 3: 인스타 검토함에 후보 표시

**Files:**
- Modify: `validation/instagram.js` (`xSummary`, `card`의 `matches`·`renderComparison`)
- Modify: `scripts/check-instagram.mjs`

**Interfaces:**
- Consumes: Task 2의 `xComparison.candidates`.

- [ ] **Step 1: 브라우저 검사 추가** — `scripts/check-instagram.mjs`에서 `Example_123`을 가져와 확인한 뒤, 화면 폭 반복문(`for(const width of [1440,390])`) 바로 다음이자 `피드에 표시`를 누르기 전에 넣는다. 이때 글은 미검토 상태다. 끝에서 넣은 행을 지운다.

```js
  {
   const post=JSON.parse(sqlite.prepare("SELECT data FROM instagram_review WHERE code='Example_123' AND status='pending'").get().data);
   const image=post.images[0],xImage='https://pbs.twimg.com/media/crop-check.jpg';
   sqlite.prepare("INSERT OR REPLACE INTO x_fingerprints(url,hash,dhash,width,height) VALUES(?,'crop-ig','0000000000000000',510,680)").run(image);
   sqlite.prepare('INSERT INTO posts VALUES(?,?)').run('x:990001',JSON.stringify({id:'x:990001',platformPostId:'990001',authorHandle:'cropcheck',canonicalUrl:'https://x.com/cropcheck/status/990001',publishedAt:post.publishedAt,media:[{kind:'image',previewUrl:xImage}]}));
   sqlite.prepare("INSERT INTO x_fingerprints(url,hash,dhash,width,height,crop_3_4,crop_4_5) VALUES(?,'crop-x','ffffffffffffffff',400,600,NULL,NULL)").run(xImage);
     sqlite.prepare("INSERT INTO x_fingerprints(url,hash,dhash,width,height) VALUES(?,'crop-ig2','00000000ffffffff',510,680)").run(post.images[1]);
     sqlite.prepare("UPDATE posts SET data=json_set(data,'$.publishedAt','2020-01-01T00:00:00Z') WHERE id='x:990001'").run();await page.reload();await page.getByText(/전후 3일에 모은 X 사진 없음/).waitFor();
     sqlite.prepare("UPDATE posts SET data=json_set(data,'$.publishedAt',?) WHERE id='x:990001'").run(post.publishedAt);
     sqlite.prepare("UPDATE x_fingerprints SET crop_3_4='ffffffffffffffff',crop_4_5='ffffffffffffffff' WHERE url=?").run(xImage);
     await page.reload();await page.getByText(/사진 2장을 X 사진 1장과 비교 · 일치 없음/).waitFor();
     sqlite.prepare('DELETE FROM x_fingerprints WHERE url=?').run(post.images[1]);sqlite.prepare('UPDATE x_fingerprints SET crop_3_4=NULL,crop_4_5=NULL WHERE url=?').run(xImage);
     await page.reload();const waiting=page.locator('[data-review-id="Example_123"]');await waiting.getByText(/X 사진 1장 아직 비교 전/).waitFor();assert.doesNotMatch(await waiting.innerText(),/일치 없음/);
     sqlite.prepare("UPDATE instagram_review SET data=json_remove(data,'$.publishedAt')").run();await page.reload();await waiting.getByText(/잘린 사진 비교 제외 1장/).waitFor();assert.doesNotMatch(await waiting.innerText(),/일치 없음/);
     sqlite.prepare("UPDATE instagram_review SET data=json_set(data,'$.publishedAt',?)").run(post.publishedAt);
     sqlite.prepare("UPDATE x_fingerprints SET crop_3_4='0000000000000001',crop_4_5='ffffffffffffffff' WHERE url=?").run(xImage);
   await page.reload();const card=page.locator(`[data-review-id="Example_123"]`);
   await card.getByText('X 같은 사진 후보',{exact:true}).waitFor();
   assert.match(await card.innerText(),/X 같은 사진 후보 1장/);assert.match(await card.innerText(),/@cropcheck/);assert.match(await card.innerText(),/직접 비교해 주세요/);assert.doesNotMatch(await card.innerText(),/일치 없음/);
   sqlite.prepare("DELETE FROM x_fingerprints WHERE url IN (?,?)").run(image,xImage);sqlite.prepare("DELETE FROM posts WHERE id='x:990001'").run();await page.reload();await page.waitForSelector('.review-card');
  }
```

- [ ] **Step 2: 실패 확인**

Run: `node scripts/check-instagram.mjs`
Expected: FAIL, `X 같은 사진 후보` 대기 시간 초과. Playwright가 없으면 `docs/CHECKS.md`의 준비 절차를 따른다.

- [ ] **Step 3: 구현** — `validation/instagram.js`

```js
  return [x.matches.length?`X 같은 사진 ${x.matches.length}장`:null,x.candidates?.length?`X 같은 사진 후보 ${x.candidates.length}장`:null,x.candidatesFailed?'X 후보 확인 실패':null,x.matches.length||x.candidates?.length||x.candidatesFailed||x.xWaiting||x.cropSkipped||x.waiting||x.failed?null:x.xCompared?`사진 ${x.photos}장을 X 사진 ${x.xCompared}장과 비교 · 일치 없음`:'게시일 전후 3일에 모은 X 사진 없음',x.xWaiting?`X 사진 ${x.xWaiting}장 아직 비교 전`:null,x.cropSkipped?`잘린 사진 비교 제외 ${x.cropSkipped}장`:null,x.waiting?`X 비교 대기 ${x.waiting}/${x.photos}장`:null,x.failed?`X 비교 실패 ${x.failed}장`:null].filter(Boolean).join(' · ');
```

`card`에서 자동 일치를 앞에 두고 후보를 잇는다.

```js
  const images=p.images?.length?p.images:(p.image?[p.image]:[]),matches=[...(p.xComparison?.matches??[]),...(p.xComparison?.candidates??[]).map(c=>({...c,candidate:true}))];
```

`renderComparison`의 제목과 설명을 바꾼다. 한 사진에는 자동 일치와 후보 중 하나만 있다.

```js
    comparison.append(el('p',current[0].candidate?'X 같은 사진 후보':'X 같은 사진','comparison-heading'),other.element,info);show(0);
    function show(i){const m=current[i];info.replaceChildren(el('strong','@'+(m.author||'작성자 미상')),...(m.publishedAt?[el('span',new Date(m.publishedAt).toLocaleDateString('ko-KR'))]:[]),
      el('span',m.candidate?(m.shown?'X 쪽 사진이 피드에 표시 중 · 자동으로 숨기지 않으니 직접 비교해 주세요':'X 쪽 사진은 피드에서 숨겨져 있어요 · 직접 비교해 주세요'):m.shown?(p.status==='kept'?'X 글이 피드에 표시 중 · 이 사진은 자동으로 숨겨져요':'X 글이 피드에 표시 중 · 표시해도 이 사진은 자동으로 숨겨져요'):'X 글이 피드에서 숨겨져 있어 이 사진은 표시돼요'),
      el('span','차이값 '+m.distance),...(m.url?[link(m.url,'원문 보기','review-link')]:[]));}
```

- [ ] **Step 4: 통과 확인**

Run: `node scripts/check-instagram.mjs`
Expected: PASS

- [ ] **Step 5: 커밋**

```bash
git add validation/instagram.js scripts/check-instagram.mjs
git commit -m "feat: show possible cropped copies in the Instagram review"
```

### Task 4: 기존 X 사진 채우기 도구

**Files:**
- Create: `scripts/backfill-x-crops.mjs`

**Interfaces:**
- Consumes: 기존 `fingerprint`(Task 1부터 자른 해시도 돌려준다).

- [ ] **Step 1: 작성.** 계산과 적용을 나눈다. 기본 실행은 읽고 계산해 배치 파일과 통계를 남긴다. `--apply 해시`는 새로 계산하지 않고, 계산 때 출력한 해시와 내용이 일치하는 배치만 쓴다. 미완료·실패가 있거나 불일치가 한도(대상의 1%, 최소 10건)를 넘은 배치는 적용을 거부한다. 불일치한 행은 배치에 넣지 않는다.

저장된 지문을 만든 `fingerprint()`를 그대로 써서 원본의 SHA-256이 저장된 값과 같은 사진만 배치에 넣는다. 처음에는 small의 dHash까지 같아야 했지만, 첫 계산에서 101장이 한도(57장)를 넘어 멈췄다. 확인하니 101장 모두 원본은 같고 X가 small을 1픽셀 크게 다시 만든 것이어서, 사용자 승인으로 원본 일치만 요구하고 그런 사진 수는 `rerendered`로 센다. 2026-12-29에 60장(34.5MB)을 대조해 4.4초에 모두 일치했으므로 약 5,700장도 한 번에 처리할 수 있다.

```js
// Fills crop_3_4 / crop_4_5 for X photos fingerprinted before migration 0041.
//   node scripts/backfill-x-crops.mjs           reads and computes; writes the batch file and its counts (resumable)
//   node scripts/backfill-x-crops.mjs --apply DIGEST   writes exactly the batch whose digest the computation printed;
//                                               refuses any other, an unfinished or a suspicious one
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {fingerprint} from '../src/x-maintenance.mjs';
const database='seoyeon-zip-validation',batchFile='.local/x-crops-verified.json',sqlFile=`.local/x-crops-${process.pid}.sql`,limitMs=8*60_000,start=Date.now();
function d1(...args){const run=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute',database,'--remote','--json',...args],{encoding:'utf8',maxBuffer:64*1024*1024});if(run.status!==0)throw Error((run.stderr||run.stdout).slice(-1500));return JSON.parse(run.stdout.slice(run.stdout.indexOf('[')));}
const pending=()=>d1('--command',"SELECT DISTINCT f.url,f.hash,f.dhash FROM x_fingerprints f JOIN x_review_media m ON m.url=f.url AND m.kind='image' WHERE f.url LIKE 'https://pbs.twimg.com/media/%' AND f.hash IS NOT NULL AND f.dhash IS NOT NULL AND f.crop_3_4 IS NULL")[0].results;
const read=()=>existsSync(batchFile)?readFileSync(batchFile,'utf8'):null,digestOf=text=>createHash('sha256').update(text).digest('hex').slice(0,16);
async function compute(){
 const old=new Map((JSON.parse(read()??'null')?.rows??[]).map(r=>[r.url,r])),rows=pending(),kept=[],todo=[];
 for(const row of rows){const saved=old.get(row.url);if(saved?.hash===row.hash&&saved.dhash===row.dhash)kept.push(saved);else todo.push(row);}
 const failed=[],mismatched=[];let next=0,processed=0;
 // Saved every 500 photos and at the end. An intermediate batch says how much is unfinished, so --apply refuses it.
 const save=()=>{
  const batch={createdAt:new Date().toISOString(),total:rows.length,unfinished:todo.length-processed,failed,mismatched,rows:kept},text=JSON.stringify(batch),partial=`${batchFile}.${process.pid}.tmp`;
  // Renamed into place, so an interrupted write leaves the previous progress intact.
  writeFileSync(partial,text);renameSync(partial,batchFile);return {batch,digest:digestOf(text)};
 };
 await Promise.all(Array.from({length:8},async()=>{while(next<todo.length&&Date.now()-start<limitMs){const row=todo[next++];try{
   // The original must have the stored SHA-256. The small size may differ: X re-renders it, on 2026-12-29 one pixel larger for 101
   // photos whose originals were unchanged, which moves the whole-image dHash a little. Those are counted as rerendered.
   const {hash,dhash,crop_3_4,crop_4_5}=await fingerprint(row.url);
   if(hash!==row.hash)mismatched.push(row.url);else kept.push({...row,crop_3_4,crop_4_5,...(dhash===row.dhash?{}:{rerendered:true})});
  }catch(error){failed.push(row.url+' '+error.message);}
  if(++processed%500===0)save();}}));
 return save();
}
const summary=b=>({createdAt:b.createdAt,total:b.total,ready:b.rows.length,rerendered:b.rows.filter(r=>r.rerendered).length,unfinished:b.unfinished,failed:b.failed.length,mismatched:b.mismatched.length});
function apply(digest){
 // Read once: the bytes that are checked are the bytes that are applied, whatever happens to the file afterwards.
 const text=read();if(!text)throw Error('먼저 계산을 실행하세요.');
 if(!digest||digestOf(text)!==digest)throw Error('확인한 배치와 달라 적용하지 않았어요. 현재 배치: '+digestOf(text));
 const batch=JSON.parse(text);console.log(JSON.stringify(summary(batch)));
 // At least 10, so a retry of the few rows left over is not blocked by one that keeps failing. Such rows are never written.
 const limit=Math.max(10,batch.total*.01),allowFailed=process.argv.includes('--allow-failed');
 if(batch.unfinished||batch.mismatched.length>limit||batch.failed.length&&(!allowFailed||batch.failed.length>limit))throw Error('적용하지 않았어요. 배치를 확인하세요: '+JSON.stringify(summary(batch)));
 const quote=s=>s==null?'NULL':"'"+String(s).replaceAll("'","''")+"'";
 try{for(let i=0;i<batch.rows.length;i+=1000){
  writeFileSync(sqlFile,batch.rows.slice(i,i+1000).map(r=>`UPDATE x_fingerprints SET crop_3_4=${quote(r.crop_3_4)},crop_4_5=${quote(r.crop_4_5)} WHERE url=${quote(r.url)} AND hash=${quote(r.hash)} AND dhash=${quote(r.dhash)} AND crop_3_4 IS NULL;`).join('\n'));
  d1('--file',sqlFile,'--yes');console.log('적용',Math.min(i+1000,batch.rows.length));
 }}finally{rmSync(sqlFile,{force:true});}
 console.log(JSON.stringify({remaining:pending().length}));
}
mkdirSync('.local',{recursive:true});
const at=process.argv.indexOf('--apply');
if(at>0)apply(process.argv[at+1]);
else{const {batch,digest}=await compute();console.log(JSON.stringify({digest,...summary(batch)}));for(const line of [...batch.failed,...batch.mismatched].slice(0,20))console.log(line);}
```

- [ ] **Step 2: 문법과 내보내기 확인**

Run: `node --check scripts/backfill-x-crops.mjs` 와 `node --test tests/x-crop-hashes.test.mjs`
Expected: 오류 없음, PASS. 실제 실행은 마이그레이션 뒤에만 가능하다(Task 5).

- [ ] **Step 3: 커밋**

```bash
git add scripts/backfill-x-crops.mjs src/x-maintenance.mjs
git commit -m "feat: backfill crop hashes for stored X photos"
```

### Task 5: 검증, Codex 리뷰, 배포

- [ ] **Step 1: 전체 검증** — 서로 독립이라 동시에 실행한다: `npm test`, `npm run check:runtime`, `node scripts/check-instagram.mjs`, `node scripts/check-photo-comparison.mjs`, `npx wrangler deploy --dry-run`. Expected: 모두 통과.
- [ ] **Step 2: Codex 구현 리뷰** — `node scripts/codex-review.mjs "cropped photo candidates implementation"`(계획 리뷰용 `--plan`은 푸시 승인을 기록하지 않는다). 승인될 때까지 AGENTS.md 절차를 따른다.
- [ ] **Step 3: 마이그레이션 먼저 적용** — `npx wrangler d1 migrations list seoyeon-zip-validation --remote`로 대기 항목이 0041 하나인지 확인한 뒤 `npx wrangler d1 migrations apply seoyeon-zip-validation --remote`. 열 추가뿐이라 현재 배포된 코드와 호환된다. 다른 항목이 있으면 멈춘다. `PRAGMA table_info(x_fingerprints)`로 두 열을 확인한다.
- [ ] **Step 4: PR과 배포** — 푸시, PR 생성, 병합, 병합 커밋의 Cloudflare 자동 배포 성공 확인. 피드 200과 비인증 관리자 API 401을 확인한다.
- [ ] **Step 5: 기존 자료 채우기** — `node scripts/backfill-x-crops.mjs`를 `unfinished`가 0이 될 때까지 실행하고 통계를 확인한다. 계속 실패하는 사진이 남으면 URL을 확인해 사용자에게 알리고, 한도 이하일 때만 `--allow-failed`로 넘어간다. 불일치가 한도를 넘으면 멈춘다. 이어서 통계를 확인한 배치의 해시로 `--apply <digest>`를 실행하고 `remaining`을 기록한다. 그 사이 지문이 바뀌어 건너뛴 행과 새로 불일치한 행은 `remaining`에 남으므로 다시 계산하면 된다.
- [ ] **Step 6: 운영 확인** — Claude in Chrome으로 `/admin/instagram`의 표시 중 탭을 열고 `Dg2V_4FGqBj`, `Dgj5NOyjGWx`에 후보가 나오는지 확인한다. `/api/admin/instagram?status=kept` 전 페이지에서 후보가 있는 글을 모아 사용자에게 목록을 전달한다. 판정은 바꾸지 않는다. 요청 시간과 Worker CPU를 기록한다.
- [ ] **Step 7: 기록** — `docs/PLAN.md`, `docs/VALIDATION.md`에 결과와 미확인 사항을 적고 문서 PR로 올린다.

**되돌리기:** 코드 PR을 되돌리면 후보 표시가 사라진다. 추가한 두 열은 읽는 곳이 없어 남겨 둬도 된다.
