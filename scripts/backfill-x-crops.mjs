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
