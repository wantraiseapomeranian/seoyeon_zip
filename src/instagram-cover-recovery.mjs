// Looks up expired video covers again through Apify, which costs money. An operator approves each run by adding one row
// (INSERT INTO instagram_cover_recovery DEFAULT VALUES); one row starts at most one run and nothing here adds rows.
import {providerJson} from './manual-provider.mjs';
import {normalize} from './instagram-import.mjs';
import {coverPath,storeCover,videoCovers} from './instagram-covers.mjs';
const batchSize=18; // 18 results at $0.0027 stay under the $0.05 charge cap.
const opaque=value=>typeof value==='string'&&/^[A-Za-z0-9]{3,64}$/.test(value);
const fields='shortCode,type,isVideo,productType,ownerUsername,displayUrl,thumbnailUrl,images,childPosts,mediaCount,error,inputUrl,url';

export async function recoverInstagramCovers(env,{fetcher=fetch}={}){
 if(env.APIFY_SYNC_ENABLED!=='true')return {status:'disabled'};
 if(!env.APIFY_TOKEN)return {status:'unconfigured'};
 const {DB}=env;
 // 'starting' and 'saving' rows were interrupted. They stay for a person: a paid run may exist ('saving' can go back to 'waiting').
 const job=await DB.prepare("SELECT * FROM instagram_cover_recovery WHERE state IN ('requested','waiting') ORDER BY id LIMIT 1").first();
 if(!job)return {status:'idle'};
 // Only the invocation that moves the row on may act on it.
 const move=async(from,to,{codes=job.codes_json,run=job.run_id,result=null}={})=>(await DB.prepare("UPDATE instagram_cover_recovery SET state=?,codes_json=?,run_id=?,result_json=?,started_at=COALESCE(started_at,unixepoch()) WHERE id=? AND state=?").bind(to,codes,run,result&&JSON.stringify(result),job.id,from).run()).meta.changes===1;
 const stop=async(from,error,more)=>{await move(from,'error',{...more,result:{error}});return {status:'error',error};};

 if(job.state==='requested'){
  const asked=new Set((await DB.prepare('SELECT DISTINCT c.value AS code FROM instagram_cover_recovery r,json_each(r.codes_json) c').all()).results.map(r=>r.code));
  const now=Date.now()/1000,expired=(await videoCovers(DB)).filter(v=>!v.saved&&v.expires<=now&&!asked.has(v.code));
  const codes=[...new Set(expired.map(v=>v.code))].slice(0,batchSize),saved=JSON.stringify(codes);
  if(!codes.length){await move('requested','done',{result:{requested:0}});return {status:'done',requested:0};}
  if(!await move('requested','starting',{codes:saved}))return {status:'stale'};
  let run;
  try{run=(await providerJson('https://api.apify.com/v2/acts/apify~instagram-scraper/runs?waitForFinish=0&timeout=120&maxTotalChargeUsd=0.05',{fetcher,token:env.APIFY_TOKEN,body:{directUrls:codes.map(code=>`https://www.instagram.com/p/${code}/`),resultsType:'posts',resultsLimit:1}})).data;}
  catch(error){
   // These mean Apify refused the request, so no paid run exists and the posts may be requested again.
   if([400,401,402,403,404,429].includes(error.status))return stop('starting','start_rejected',{codes:'[]'});
  }
  if(!opaque(run?.id))return stop('starting','start_uncertain',{codes:saved});
  await move('starting','waiting',{codes:saved,run:run.id});
  return {status:'waiting',runId:run.id,requested:codes.length};
 }

 // Failed reads throw and leave the row waiting, so the next cron reads the same run again without paying.
 const run=(await providerJson(`https://api.apify.com/v2/actor-runs/${job.run_id}`,{fetcher,token:env.APIFY_TOKEN})).data;
 if(['READY','RUNNING','TIMING-OUT','ABORTING'].includes(run?.status))return {status:'waiting',runId:job.run_id};
 if(run?.status!=='SUCCEEDED'||!opaque(run.defaultDatasetId))return stop('waiting','run_failed');
 const rows=await providerJson(`https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?format=json&limit=${batchSize+1}&fields=${fields}`,{fetcher,token:env.APIFY_TOKEN});
 if(!Array.isArray(rows))return stop('waiting','dataset_shape');
 if(!await move('waiting','saving'))return {status:'stale'};

 const codes=JSON.parse(job.codes_json),wanted=(await videoCovers(DB)).filter(v=>!v.saved&&codes.includes(v.code));
 const posts=new Map((await DB.prepare('SELECT code,data FROM instagram_review WHERE code IN (SELECT value FROM json_each(?))').bind(job.codes_json).all()).results.map(r=>[r.code,JSON.parse(r.data)]));
 const fresh=new Map();
 for(const row of rows){
  // Instagram can answer with an error or another post; only the requested post counts.
  if(row?.error||!codes.includes(row?.shortCode))continue;
  try{const post=normalize(row);fresh.set(post.code,{media:post.media,sameAuthor:post.author.toLowerCase()===(posts.get(post.code)?.author??'').toLowerCase()});}catch{}
 }
 let saved=0,renamed=0;const failed=new Set();
 for(const v of wanted){
  const {media,sameAuthor}=fresh.get(v.code)??{media:[]};
  let found=media.find(m=>coverPath(v.code,m.previewUrl)===v.path);
  // A post with a single video has only one possible cover, even under a new file name, unless the author also differs.
  if(!found&&sameAuthor&&media.length===1&&posts.get(v.code).media.length===1&&media[0].kind==='video'){found=media[0];renamed++;}
  try{if(!found)throw Error('cover_missing');saved+=await storeCover(DB,{...v,url:found.previewUrl},fetcher);}catch{failed.add(v.code);}
 }
 const result={requested:codes.length,returned:fresh.size,saved,renamed,failed:[...failed]};
 await move('saving','done',{result});
 return {status:'done',runId:job.run_id,...result};
}
