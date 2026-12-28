import {publishedDayRange} from './published-day.mjs';
import {directAccounts} from './sources.mjs';
import {instagramPreviewUrls} from './instagram-preview-urls.mjs';
const dateSql="json_extract(p.data,'$.publishedAt')";
const platformSql="COALESCE(json_extract(p.data,'$.platform'),'x')";
// Unlabelled X posts by direct accounts read as fansite; stored data is unchanged.
const kindSql=`CASE WHEN json_extract(p.data,'$.contentKind')='other' AND ${platformSql}='x' AND lower(json_extract(p.data,'$.authorHandle')) IN (${directAccounts.map(a=>`'${a}'`).join(',')}) THEN 'fansite' ELSE json_extract(p.data,'$.contentKind') END`;
const withKind=p=>p.contentKind==='other'&&(p.platform||'x')==='x'&&directAccounts.includes(p.authorHandle?.toLowerCase())?{...p,contentKind:'fansite'}:p;
export async function readFeed(db, params) {
  const sort=params.get('sort')||'newest', media=params.get('media')||'all';
  const youtubeFormat=params.get('youtubeFormat')||'all',youtubeCategory=params.get('youtubeCategory')||'all';
  const kind=params.get('kind')||'all', source=params.get('source')||'all', month=params.get('month')||'';
  const platform=params.get('platform')||'all',author=(params.get('author')||'all').toLowerCase();
  const invalid=()=>{throw Object.assign(new Error('invalid_feed_query'),{status:400});};
  const day=params.get('date')||'';let dayRange;
  if(day){try{dayRange=publishedDayRange(day);}catch{invalid();}}
  if(!['newest','oldest'].includes(sort)||!['all','image','video','youtube'].includes(media)||!['all','cosmo','fansite','official','other'].includes(kind))invalid();
  if(!['all','shorts','regular'].includes(youtubeFormat)||(youtubeFormat!=='all'&&media!=='youtube'))invalid();
  if(!['all','fancam','appearance','cosmo_live','official','other'].includes(youtubeCategory)||(youtubeCategory!=='all'&&media!=='youtube'))invalid();
  if(source!=='all'&&!/^[A-Za-z0-9_]{1,15}$/.test(source))invalid();
  if(!['all','x','instagram'].includes(platform))invalid();
  const authorParts=author==='all'?null:/^(x:[a-z0-9_]{1,15}|instagram:[a-z0-9_.]{1,30})$/.test(author)?author.split(':'):invalid();
  if(authorParts&&platform!=='all'&&platform!==authorParts[0])invalid();
  if(media==='youtube'&&(platform!=='all'||author!=='all'))invalid();
  if(month&&!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month))invalid();
  const where=[],args=[];
  if(authorParts){where.push(`${platformSql}=? AND lower(json_extract(p.data,'$.authorHandle'))=?`);args.push(...authorParts);}
  if(kind!=='all'){where.push(`${kindSql}=?`);args.push(kind);}
  if(source==='youtube'){where.push("json_extract(p.data,'$.platform')='youtube'");}else if(source==='manual'){where.push("json_extract(p.data,'$.manual')=1");}else if(source==='instagram'){where.push("json_extract(p.data,'$.platform')='instagram'");}else if(source!=='all'){where.push('EXISTS (SELECT 1 FROM discoveries d WHERE d.post_id=p.id AND d.source=?)');args.push(source);}
  if(media==='youtube')where.push("json_extract(p.data,'$.platform')='youtube'");
  if(youtubeFormat!=='all'){where.push("EXISTS (SELECT 1 FROM youtube_videos y WHERE y.video_id=substr(p.id,4) AND y.format=?)");args.push(youtubeFormat);}
  if(youtubeCategory!=='all'){where.push("EXISTS (SELECT 1 FROM youtube_videos y WHERE y.video_id=substr(p.id,4) AND y.category=?)");args.push(youtubeCategory);}
  // Applied once per visible post, then shared by the feed and the author counts.
  const mediaWhere=['image','video'].includes(media)?` WHERE EXISTS (SELECT 1 FROM json_each(p.data,'$.media') m WHERE json_extract(m.value,'$.kind') ${media==='image'?"= 'image'":"IN ('video','gif')"})`:'';
  if(dayRange){where.push(`${dateSql}>=? AND ${dateSql}<?`);args.push(...dayRange);}
  else if(month){
    const start=new Date(`${month}-01T00:00:00+09:00`);
    const [year,number]=month.split('-').map(Number);
    const next=new Date(Date.UTC(year,number,1)-9*60*60*1000);
    where.push(`${dateSql}>=? AND ${dateSql}<?`);args.push(start.toISOString(),next.toISOString());
  }
  const condition=()=>where.length?' WHERE '+where.join(' AND '):'';
  const scope=JSON.stringify([sort,media,kind,source,month,...(day?[day]:[]),...(youtubeFormat==='all'?[]:[youtubeFormat]),...(youtubeCategory==='all'?[]:['category:'+youtubeCategory]),...(platform==='all'?[]:['platform:'+platform]),...(author==='all'?[]:['author:'+author])]);
  let cursor;
  if(params.has('cursor')){
    if(params.get('cursor').length>2048)invalid();
    try{cursor=JSON.parse(atob(params.get('cursor')));}catch{invalid();}
    if(!cursor||cursor.scope!==scope||typeof cursor.id!=='string'||!/^(?:(?:x:)?\d{1,30}|ig:[A-Za-z0-9_-]{5,64}|yt:[A-Za-z0-9_-]{11}|manual:(?:x:\d{1,30}|ig:[A-Za-z0-9_-]{5,64}))$/.test(cursor.id)||typeof cursor.date!=='string'||!Number.isFinite(Date.parse(cursor.date)))invalid();
  }
  const direction=sort==='oldest'?'ASC':'DESC';
  const pageCondition=cursor?` WHERE (${dateSql}${sort==='oldest'?'>':'<'}? OR (${dateSql}=? AND p.id>?))`:'';
  // Author choices and counts come from all visible posts for the platform and
  // media, independently of the selected day, kind, author and page. Never expose review-only authors.
  const availableWhere=platform!=='all'?` WHERE ${platformSql}=?`:media==='youtube'?` WHERE ${platformSql}='youtube'`:media==='image'?` WHERE ${platformSql}!='youtube'`:'';
  const [{results:rows},stateResult]=await db.batch([
    db.prepare(`WITH available AS MATERIALIZED (SELECT p.id,p.data FROM managed_feed_posts p${availableWhere}),
      matched AS MATERIALIZED (SELECT p.id,p.data FROM available p${mediaWhere}),
      feed AS MATERIALIZED (SELECT p.id,p.data FROM matched p${condition()}),
      page AS (SELECT p.id,p.data FROM feed p${pageCondition} ORDER BY ${dateSql} ${direction},p.id ASC LIMIT 49)
      SELECT * FROM (
       SELECT 0 AS section,NULL AS id,NULL AS data,COUNT(*) AS count FROM feed
       UNION ALL SELECT 1,id,data,NULL FROM page
       UNION ALL SELECT 2,NULL,json_object('platform',${platformSql},'handle',MIN(json_extract(p.data,'$.authorHandle'))),COUNT(*)
        FROM matched p WHERE ${platformSql} IN ('x','instagram') AND COALESCE(json_extract(p.data,'$.authorHandle'),'')!=''
        GROUP BY ${platformSql},lower(json_extract(p.data,'$.authorHandle'))
      ) ORDER BY section,json_extract(data,'$.publishedAt') ${direction},id ASC`)
      .bind(...(platform==='all'?[]:[platform]),...args,...(cursor?[cursor.date,cursor.date,cursor.id]:[])),
    db.prepare('SELECT MAX(last_success_at) AS latest FROM collection_state')
  ]);
  const total=rows[0],results=rows.filter(r=>r.section===1),state=stateResult.results[0];
  const authors=rows.filter(r=>r.section===2).map(r=>({...JSON.parse(r.data),count:r.count}))
    .filter(a=>(a.platform==='x'?/^[A-Za-z0-9_]{1,15}$/:/^[A-Za-z0-9_.]{1,30}$/).test(a.handle))
    .map(a=>({...a,value:a.platform+':'+a.handle.toLowerCase()})).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value));
  const page=results.slice(0,48), posts=await instagramPreviewUrls(db,page.map(r=>withKind(JSON.parse(r.data))));
  // Only IDs from posts can match x_photo_rows; automatic Instagram, YouTube
  // and manual-only rows cannot receive this query's duplicate source links.
  const duplicateIds=page.filter(r=>!r.id.startsWith('ig:')&&!r.id.startsWith('yt:')&&!r.id.startsWith('manual:')).map(r=>r.id);
  for(const post of posts)post.duplicateSources=[];
  if(duplicateIds.length){
    const ids=JSON.stringify(duplicateIds);
    const [related]=await db.batch([
      db.prepare(`WITH photos AS MATERIALIZED (SELECT * FROM x_photo_rows)
       SELECT DISTINCT a.id,json_extract(p.data,'$.canonicalUrl') AS url,json_extract(p.data,'$.authorHandle') AS author
        FROM photos a JOIN photos b ON a.hash=b.hash AND a.id!=b.id JOIN posts p ON p.id=b.id
        WHERE a.rank=1 AND a.id IN (SELECT value FROM json_each(?))
       UNION ALL
       SELECT DISTINCT x.id,json_extract(i.data,'$.url') AS url,json_extract(i.data,'$.author') AS author
        FROM photos x JOIN instagram_photo_rows i ON i.hash=x.hash
        WHERE x.rank=1 AND x.id IN (SELECT value FROM json_each(?))`).bind(ids,ids)
    ]);
    for(const post of posts)post.duplicateSources=related.results.filter(r=>r.id===post.id).map(r=>({url:r.url,author:r.author}));
  }
  const last=posts.at(-1);
  return {posts,authors,total:total.count,collectedAt:state?.latest==null?null:new Date(state.latest*1000).toISOString(),nextCursor:results.length>48?btoa(JSON.stringify({scope,id:page.at(-1).id,date:last.publishedAt})):null};
}
