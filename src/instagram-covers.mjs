// Instagram image addresses expire within days, so covers of shown videos are copied while they still load.
// Only video covers are kept (never video files); they are dropped when the post is no longer shown.
const maxBytes=524288,perRun=8;
const types=new Set(['image/jpeg','image/png','image/webp']);
const path=/^\/covers\/([A-Za-z0-9_-]{5,64})\/([A-Za-z0-9_-]{1,200}\.(?:jpg|jpeg|png|webp))$/;
export const isCoverPath=pathname=>path.test(pathname);
// The file name stays the same when Instagram signs the address again.
export const coverPath=(code,url)=>{try{const p=`/covers/${code}/${new URL(url).pathname.split('/').at(-1)}`;return isCoverPath(p)?p:null;}catch{return null;}};
const allowed=u=>u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(u.hostname);

async function download(url,fetcher){
 const response=await fetcher(url,{redirect:'manual',signal:AbortSignal.timeout(15000)}),type=response.headers.get('content-type')?.split(';')[0].trim();
 if(!response.ok||!types.has(type)||!response.body){await response.body?.cancel();throw Error('cover_unavailable');}
 const chunks=[],reader=response.body.getReader();let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>maxBytes){await reader.cancel();throw Error('cover_too_large');}chunks.push(value);}
 if(!size)throw Error('cover_empty');
 const bytes=new Uint8Array(size);let n=0;for(const chunk of chunks){bytes.set(chunk,n);n+=chunk.length;}
 return {type,bytes};
}

// Every video cover address of shown posts, with the path its copy would have and whether that copy exists.
export async function videoCovers(DB){
 const [{results:videos},{results:covers}]=await DB.batch([
  DB.prepare("SELECT r.code,m.value AS url FROM instagram_review r,json_each(CASE WHEN COALESCE(json_array_length(r.data,'$.images'),0)>0 THEN json_extract(r.data,'$.images') WHEN json_extract(r.data,'$.image') IS NOT NULL THEN json_array(json_extract(r.data,'$.image')) ELSE '[]' END) m WHERE r.status='kept' AND json_extract(r.data,'$.media['||m.key||'].kind')='video' ORDER BY json_extract(r.data,'$.publishedAt') DESC,r.code,m.key"),
  DB.prepare('SELECT code,file FROM instagram_covers')
 ]);
 const have=new Set(covers.map(c=>`/covers/${c.code}/${c.file}`));
 // oe is the expiry in hex seconds; the address always answers 403 after it.
 return videos.map(v=>({...v,path:coverPath(v.code,v.url),expires:parseInt(URL.parse(v.url)?.searchParams.get('oe')??'',16)})).filter(v=>v.path).map(v=>({...v,saved:have.has(v.path)}));
}
// Downloads one address and stores it under the given path. The post may have been hidden during the download.
export async function storeCover(DB,{code,url,path:target},fetcher){
 if(!allowed(new URL(url)))throw Error('cover_address');
 const {type,bytes}=await download(url,fetcher);
 return (await DB.prepare("INSERT OR IGNORE INTO instagram_covers(code,file,type,bytes,saved_at) SELECT code,?,?,?,unixepoch() FROM instagram_review WHERE code=? AND status='kept'").bind(target.split('/').at(-1),type,bytes,code).run()).meta.changes;
}

export async function saveInstagramCovers({DB},{fetcher=fetch}={}){
 const removed=(await DB.prepare("DELETE FROM instagram_covers WHERE code IN (SELECT code FROM instagram_review WHERE status!='kept')").run()).meta.changes;
 const now=Date.now()/1000;
 // The soonest to expire goes first.
 // ponytail: a live cover that keeps failing is retried until it expires; record failures if eight ever block the rest.
 const due=(await videoCovers(DB)).filter(v=>!v.saved&&allowed(new URL(v.url))&&v.expires>now+60).sort((a,b)=>a.expires-b.expires).slice(0,perRun);
 if(!due.length)return {status:removed?'cleaned':'idle',saved:0,failed:0,removed};
 let saved=0,failed=0;
 for(const v of due){try{saved+=await storeCover(DB,v,fetcher);}catch{failed++;}}
 return {status:'saved',saved,failed,removed};
}

export async function readCover(DB,pathname){
 const [,code,file]=path.exec(pathname)??[];
 const row=code&&await DB.prepare("SELECT c.type,c.bytes FROM instagram_covers c JOIN instagram_review r ON r.code=c.code WHERE c.code=? AND c.file=? AND r.status='kept'").bind(code,file).first();
 if(!row)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
 // One day at most, so a removed cover does not stay in browsers for long.
 return new Response(new Uint8Array(row.bytes),{headers:{'Content-Type':row.type,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
}
