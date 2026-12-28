import test from 'node:test';
import assert from 'node:assert/strict';
import {testDatabase} from './helpers/d1.mjs';
import {readFeed} from '../src/feed.mjs';

// [title, channel, format, reviewed category, shown category]
const cases=[
 ["[4K] 261018 Andless in Taipei - tripleS 'Bionic Power' 윤서연 Fancam",'Gorgeous','regular','fancam','fancam'],
 ['261010 tripleS 윤서연 - 복합성','Zereu','shorts','fancam','fancam'],
 ['SeoYeon (서연) Mr.Mr. (GG Cover) @ ANDLESS TOUR in LA','Kpop','shorts','fancam','fancam'],
 ['윤서연 크게보기','비니콩','shorts','fancam','fancam'],
 ['엄마와 딸의 케미 서연 x 채원 모음zip','WAVSSS','shorts','fancam','fan_edit'],
 ['261010 윤서연 직캠 모음','fan','regular','fancam','fan_edit'],
 ['우리는 하나이자 스물넷입니다 | tripleS | 윤서연','오늘의SSS','shorts','fancam','fan_edit'],
 ['261212 감사합니다 | 서연 코스모 라이브 | SeoYeon Cosmo LIVE','주주','regular','cosmo_live','cosmo_live'],
 ['[트리플에스 윤서연] 서연의 고민 상담소 (261203)','cosmo zip','regular','cosmo_live','cosmo_live'],
 ['[트리플에스] 윤서연) 레전드 킹받는 코스모 라이브 기능','단풍유연','shorts','cosmo_live','fan_edit'],
 ['최고의 MC 윤서연 #tripleS','지서연의도돌이','shorts','cosmo_live','fan_edit'],
 ['はい、どうぞ (Edited by Mayu)','tripleS official','regular','official','official'],
 ['S1 SeoYeon 서연 | SecretBase season2','tripleS official','regular','cosmo_live','official'],
 ['윤서연 모음','tripleS official','shorts','fancam','fancam'],
 ['Aura ‘Dream Drip’ Official MV','fan','regular','official','official'],
 ['게임의 신 윤서연','막이래윤햄햄','shorts','official','fan_edit'],
 ['tripleS Seoyeon-Yooyeon Edit (Havana Live ver.)','fan','shorts','official','fan_edit'],
 ['윤서연의 첫 스페셜 MC','fan','shorts','appearance','appearance'],
 ['윤서연 인생 최후의 애교 끌어치기','햄생햄사🐹','shorts','appearance','fan_edit'],
 ['서연vs유연vs주빈vs시온vs지우 #triples','한국관광공사TV','shorts','appearance','appearance'],
 ['tripleS 채연 서연 [성수기 EP.27]','fan','regular','appearance','appearance'],
 ['[트리플에스] 음중 윤서연 춤 모음집','fan','regular','appearance','fan_edit'],
 ['S1 윤서연','fan','regular','other','fan_edit'],
 ['261017 출국 박소현 윤서연','fan','regular','other','other'],
];
const seed=sqlite=>cases.forEach(([title,channelTitle,format,category],i)=>sqlite.prepare("INSERT INTO youtube_videos(video_id,metadata_json,metadata_fetched_at,decision,category,format) VALUES(?,?,unixepoch(),'kept',?,?)").run('case'+String(i).padStart(7,'0'),JSON.stringify({title,channelTitle,publishedAt:'2026-09-22T00:00:00Z',durationSeconds:30,thumbnailUrl:'https://i.ytimg.com/vi/x/hqdefault.jpg'}),category,format));
const titles=async(DB,q)=>(await readFeed(DB,new URLSearchParams(q))).posts.map(p=>p.title).sort();
const expected=(...shown)=>cases.filter(c=>shown.includes(c[4])).map(c=>c[0]).sort();

test('YouTube titles without evidence for the reviewed category are listed as fan edits',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());seed(sqlite);
 for(const category of ['fancam','cosmo_live','official','appearance','other','fan_edit'])assert.deepEqual(await titles(DB,{media:'youtube',youtubeCategory:category}),expected(category),category);
 assert.deepEqual(sqlite.prepare('SELECT category FROM youtube_videos ORDER BY video_id').all().map(r=>r.category),cases.map(c=>c[3]),'reviewed categories stay stored');
});

test('the shared kind filter includes matching YouTube videos and never fan edits',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());seed(sqlite);
 for(const [kind,...shown] of [['fansite','fancam'],['cosmo','cosmo_live'],['official','official'],['other','appearance','other','fan_edit']]){
  assert.deepEqual(await titles(DB,{media:'video',kind}),expected(...shown),kind);
  assert.ok((await readFeed(DB,new URLSearchParams({media:'video',kind}))).posts.every(p=>p.contentKind===kind));
 }
});

test('a video the owner named is a fan edit even when its title names a concert',async t=>{
 const {DB,sqlite}=testDatabase();t.after(()=>sqlite.close());
 for(const id of ['mRpv3NDJHVE','otherVideo1'])sqlite.prepare("INSERT INTO youtube_videos(video_id,metadata_json,metadata_fetched_at,decision,category,format) VALUES(?,?,unixepoch(),'kept','other','regular')").run(id,JSON.stringify({title:'World Tour ANDLESS',channelTitle:'fan',publishedAt:'2026-09-22T00:00:00Z'}));
 assert.deepEqual((await readFeed(DB,new URLSearchParams('media=youtube&youtubeCategory=fan_edit'))).posts.map(p=>p.id),['yt:mRpv3NDJHVE']);
});
