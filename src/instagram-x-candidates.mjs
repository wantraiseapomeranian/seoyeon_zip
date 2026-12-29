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
