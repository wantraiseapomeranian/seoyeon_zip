import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {readFeed} from '../src/feed.mjs';
import {sources} from '../src/sources.mjs';
import {normalize,importInstagram} from '../src/instagram-import.mjs';

const query=(DB,p={})=>readFeed(DB,new URLSearchParams({media:'image',...p}));
const x=(sqlite,id,author,extra={})=>{
 const p={id:'x:'+id,authorHandle:author,observedViaSource:'collector',publishedAt:'2026-09-22T00:00:00Z',contentKind:'fansite',media:[{kind:'image'}],...extra};
 sqlite.prepare('INSERT INTO posts VALUES(?,?)').run(p.id,JSON.stringify(p));return p;
};
const ig=(sqlite,code,author,extra={},status='kept')=>sqlite.prepare('INSERT INTO instagram_review(code,data,status,imported_at) VALUES(?,?,?,?)').run(code,JSON.stringify({author,caption:'',url:'https://www.instagram.com/p/'+code+'/',publishedAt:'2026-09-22T00:00:00Z',images:['https://s.cdninstagram.com/'+code+'.jpg'],media:[{kind:'image'}],...extra}),status,'2026-09-22T00:00:00Z');

test('platform and actual author filter automatic, reposted and manually added posts',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 x(sqlite,1,'writer');x(sqlite,2,'collector');
 sqlite.exec("INSERT INTO discoveries VALUES('x:1','collector')");
 ig(sqlite,'insta1','writer');
 const manual={id:'manual:x:3',platform:'x',authorHandle:'writer',observedViaSource:'manual',manual:true,publishedAt:'2026-09-21T00:00:00Z',contentKind:'other',media:[{kind:'image'}]};
 sqlite.prepare('INSERT INTO manual_posts(id,canonical_url,data,created_at) VALUES(?,?,?,?)').run(manual.id,'https://x.com/writer/status/3',JSON.stringify(manual),manual.publishedAt);
 assert.equal((await query(DB,{platform:'x'})).total,3);
 assert.deepEqual((await query(DB,{author:'x:WRITER'})).posts.map(p=>p.id),['x:1','manual:x:3']);
 assert.deepEqual((await query(DB,{platform:'instagram',author:'instagram:writer'})).posts.map(p=>p.id),['ig:insta1']);
 assert.deepEqual((await query(DB,{author:'x:collector'})).posts.map(p=>p.id),['x:2']);
 assert.deepEqual((await query(DB,{source:'collector'})).posts.map(p=>p.id),['x:1'],'old API source remains a discovery filter');
});

test('author options use the entire visible platform, including authors beyond page one but excluding moderation-hidden data',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 for(let n=1;n<=50;n++)x(sqlite,n,n===50?'late_author':'FirstAuthor');
 x(sqlite,90,'hidden');sqlite.exec("INSERT INTO x_quality(post_id,decision,availability) VALUES('x:90','hidden','unknown')");
 ig(sqlite,'insta1','dot.name',{contentKind:'cosmo'});ig(sqlite,'insta2','pending.name',{},'pending');
 const result=await query(DB,{platform:'x'});
 assert.equal(result.posts.length,48);assert.ok(result.authors.some(a=>a.value==='x:late_author'));
 assert.deepEqual(result.authors.map(a=>a.value).sort(),['x:firstauthor','x:late_author']);
 const empty=await query(DB,{platform:'instagram',date:'2000-01-01'});
 assert.equal(empty.total,0);assert.deepEqual(empty.authors,[{value:'instagram:dot.name',platform:'instagram',handle:'dot.name',count:1}]);
 assert.equal((await query(DB,{platform:'instagram',kind:'cosmo'})).total,1);
});

test('platform and author are included in cursor scope; invalid or contradictory filters are rejected',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 for(let n=1;n<=52;n++)x(sqlite,n,'writer');
 const first=await query(DB,{platform:'x',author:'x:writer'});
 const next=await query(DB,{platform:'x',author:'x:WRITER',cursor:first.nextCursor});
 assert.equal(next.posts.length,4);assert.equal(new Set([...first.posts,...next.posts].map(p=>p.id)).size,52);
 for(const p of [{platform:'bad'},{author:'x:a.b'},{author:'instagram:bad/name'},{platform:'x',author:'instagram:writer'},{media:'youtube',platform:'x'},{media:'youtube',author:'x:writer'},{cursor:first.nextCursor,author:'x:other'},{cursor:first.nextCursor,author:'x:writer'}])await assert.rejects(query(DB,p),/invalid_feed_query/);
});

test('Instagram kinds use explicit content evidence and do not infer official status from mentions',async t=>{
 for(const [caption,author,kind] of [
  ['260829 Cosmo Talk #윤서연','fan','cosmo'],['#코스모톡','fan','cosmo'],['#직찍 윤서연','fan','fansite'],
  ['Photo by _ @cheocjf','cheocjf','fansite'],['Photo by @another','fan','other'],
  ['Photo by @photographer2','photographer','other'],['@triplescosmos 공식 사진 모음','fan','other'],['cosmopolitan','fan','other']
 ])assert.equal(normalize({shortCode:'valid1',caption,ownerUsername:author}).contentKind,kind,caption);
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 await importInstagram(DB,[{shortCode:'valid1',caption:'COSMO Talk',ownerUsername:'fan'}]);
 await importInstagram(DB,[{shortCode:'valid1',displayUrl:'https://s.cdninstagram.com/a.jpg'}]);
 const row=JSON.parse(sqlite.prepare("SELECT data FROM instagram_review WHERE code='valid1'").get().data);
 assert.equal(row.contentKind,'cosmo','partial refresh retains the final merged caption classification');
});

test('X posts by direct accounts are labelled from the caption without changing stored data or collection rules',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 const cases=[
  // [author, caption, stored kind, expected kind]
  ['WEV86_','순둥순둥','other','fansite'],['hamhamm806','사과머리졸귀;;','other','fansite'],
  ['Pumpkin030806','260320 Fromm update','other','other'],['merongseo806','윤서연의 종이 슬로건 나눔','other','other'],
  ['Seowoo_0501','20260904 hellolive','fansite','fansite'],['Seowoo_0501','강남 BMW 전광판 응원 프로젝트','fansite','other'],
  ['myeongsim_','2026 Cheering Kit for SEOYEON','other','other'],['WEV86_','260101 코스모','cosmo','cosmo'],
  ['GorgeouSeoyeon','261226 JUMP UP Fansign','other','fansite'],['gorgeouseoyeon','2026 AAA tripleS SeoYeon','other','fansite'],
  ['GorgeouSeoyeon','New UCO look','other','other'],['GorgeouSeoyeon','261120 tripleS OFF STAGE in Dallas','other','other'],
  ['GorgeouSeoyeon','260815 hellolive Fansign','other','other'],['GorgeouSeoyeon','2026 KGMA PHOTO BEHIND','other','other'],
  ['yeoniverse_bb','260117','other','fansite'],['yeoniverse_bb','240722 deling 매거진','other','other'],['yeoniverse_bb','바보','other','fansite'],['yeoniverse_bb','POWERCIRCLES (4/9)','other','other'],['yeoniverse_bb','Divine01 Special 208Z 209Z','other','other'],
  ['someone','261226 Fansign','other','other'],['someone','직찍','fansite','fansite'],
 ];
 cases.forEach(([author,caption,contentKind],i)=>x(sqlite,i+1,author,{caption,contentKind}));
 ig(sqlite,'insta1','wev86_',{caption:'260320',contentKind:'other'});
 const all=(await query(DB)).posts,kindOf=id=>all.find(p=>p.id===id).contentKind;
 for(const [i,[author,caption,,expected]] of cases.entries())assert.equal(kindOf('x:'+(i+1)),expected,author+' '+caption);
 assert.equal(kindOf('ig:insta1'),'other');
 for(const kind of ['fansite','other','cosmo']){
  const result=await query(DB,{kind});
  assert.equal(result.total,all.filter(p=>p.contentKind===kind).length);assert.ok(result.posts.every(p=>p.contentKind===kind),kind+' filter matches the shown label');
 }
 assert.equal(JSON.parse(sqlite.prepare("SELECT data FROM posts WHERE id='x:1'").get().data).contentKind,'other');
 assert.deepEqual(sources.filter(s=>s.verifiedDirect).map(s=>s.handle),['Seowoo_0501','Or1gin030806','First0806_'],'labels do not widen the nameless-media exception');
});

test('posts written by the official account read as official wherever they were found',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 x(sqlite,1,'triplescosmos',{contentKind:'other',observedViaSource:'Seowoo_0501',caption:'PHOTO BEHIND'});
 x(sqlite,2,'tripleSCosmos',{contentKind:'official'});x(sqlite,3,'triplescosmos',{contentKind:'cosmo'});
 x(sqlite,4,'triples_japan',{contentKind:'other'});x(sqlite,5,'triplescosmos',{contentKind:'other'});
 ig(sqlite,'insta1','triplescosmos',{contentKind:'other'});ig(sqlite,'insta2','fan',{caption:'@triplescosmos',contentKind:'other'});
 sqlite.exec("INSERT INTO x_kind_overrides(post_id,kind) VALUES('x:5','other')");
 const kinds=Object.fromEntries((await query(DB)).posts.map(p=>[p.id,p.contentKind]));
 assert.deepEqual(kinds,{'x:1':'official','x:2':'official','x:3':'cosmo','x:4':'other','x:5':'other','ig:insta1':'official','ig:insta2':'other'});
 assert.deepEqual((await query(DB,{kind:'official'})).posts.map(p=>p.id).sort(),['ig:insta1','x:1','x:2']);
});
