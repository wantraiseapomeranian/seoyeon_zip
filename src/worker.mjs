import {collectYouTube,refreshYouTube} from './youtube-collection.mjs';
import {handleYouTube} from './youtube-management.mjs';
import {handleOperations,readOperationsState} from './operations.mjs';
import {evaluateOperationsAlerts} from './operations-alerts.mjs';
import {recordOperationsSnapshot} from './operations-history.mjs';
import {processManual} from './manual-posts.mjs';
import {publicSource,publicPost} from './public-data.mjs';
import {handleManagement} from './management.mjs';
import {syncInstagram,instagramSyncStatus} from './instagram-sync.mjs';
import {refreshInstagramMedia,instagramMediaRefreshStatus} from './instagram-media-refresh.mjs';
import {recoverInstagramCovers} from './instagram-cover-recovery.mjs';
import {isCoverPath,readCover,saveInstagramCovers} from './instagram-covers.mjs';
import { authorize,authorizeOwnerContext } from './access.mjs';
import { handleReviewAudit } from './review-audit-api.mjs';
import { sources } from './sources.mjs';
import { runDueSource } from './scheduler.mjs';
import { listSources,scheduleRetry } from './collection-state.mjs';
import { readFeed } from './feed.mjs';
import { handleInstagramReview } from './instagram-review.mjs';
import { handleXReview } from './x-review.mjs';
import { maintainX } from './x-maintenance.mjs';
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const privateReply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});

export { authorize } from './access.mjs';


// Internal router. fetch enforces owner authentication except for explicit public reads.
export async function handleApi(request,env,context,ctx) {
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/youtube/'))return handleYouTube(request,env,context);
  if(url.pathname==='/api/export'||url.pathname==='/api/manual-posts'||(request.method==='PATCH'&&/^\/api\/sources\/[A-Za-z0-9_]{1,15}$/.test(url.pathname)))return handleManagement(request,env,ctx);
  if(url.pathname==='/api/admin/review-audit'||url.pathname.startsWith('/api/admin/review-audit/'))return handleReviewAudit(request,env,context);
  if(url.pathname==='/api/admin/operations')return handleOperations(request,env);
  if(url.pathname==='/api/admin/x')return handleXReview(request,env,context);
  if(url.pathname==='/api/admin/instagram/sync'&&request.method==='GET')return reply({...await instagramSyncStatus(env),refresh:await instagramMediaRefreshStatus(env)});
  if(url.pathname==='/api/admin/instagram'||url.pathname.startsWith('/api/admin/instagram/')) return handleInstagramReview(request,env,context);
  if(url.pathname==='/api/feed' && request.method==='GET') {
    try { const data=await readFeed(env.DB,url.searchParams);return reply({...data,posts:data.posts.map(publicPost)}); }
    catch(error) { if(error.status===400)return reply({error:'invalid_feed_query'},400);throw error; }
  }
  if(url.pathname==='/api/probe') return reply({error:'manual_probe_retired'},410);
  if(url.pathname==='/api/samples' && request.method==='GET') {
    const {results}=await env.DB.prepare("SELECT data FROM x_feed_posts ORDER BY json_extract(data,'$.publishedAt') DESC LIMIT 48").all();
    const state=await env.DB.prepare('SELECT MAX(last_success_at) AS latest FROM collection_state').first();
    return reply({collectedAt:state?.latest==null?null:new Date(state.latest*1000).toISOString(),posts:results.map(r=>JSON.parse(r.data))});
  }
  if(url.pathname==='/api/collection-status' && request.method==='GET') return reply({sources:(await listSources(env.DB)).map(s=>publicSource({...s,collection_enabled:env.COLLECTION_ENABLED==='true'&&s.collection_enabled===1}))});
  if(url.pathname==='/api/sources' && request.method==='GET') return reply({sources:(await listSources(env.DB)).map(s=>{const source={...s,collection_enabled:env.COLLECTION_ENABLED==='true'&&s.collection_enabled===1};return {...source,collectionStatus:publicSource(source)};})});
  const retry=url.pathname.match(/^\/api\/sources\/([A-Za-z0-9_]{1,15})\/retry$/);
  if(retry && request.method==='POST') {
    if(request.headers.get('origin')!==url.origin || request.headers.get('x-validation-action')!=='collect') return reply({error:'invalid_origin'},403);
    if(!sources.some(s=>s.handle===retry[1])) return reply({error:'unknown_source'},404);
    if(env.COLLECTION_ENABLED!=='true') return reply({error:'collection_disabled'},409);
    return await scheduleRetry(env.DB,retry[1])?reply({status:'scheduled'},202):reply({error:'source_not_runnable'},409);
  }
  return reply({error:'not_found'},404);
}

export default {
  async scheduled(controller,env,ctx) {
    if(controller.cron==='4-59/5 * * * *'){
      try{await refreshYouTube(env);await collectYouTube(env);}catch{console.log(JSON.stringify({event:'youtube',status:'failed'}));}
      try{const result=await evaluateOperationsAlerts(env,()=>readOperationsState(env,{details:false}));console.log(JSON.stringify({event:'operations_alerts',...result}));}
      catch(error){console.log(JSON.stringify({event:'operations_alerts',status:'failed'}));throw error;}
      return;
    }
    if(controller.cron==='5 15 * * *'){
      try{const result=await recordOperationsSnapshot(env);console.log(JSON.stringify({event:'operations_snapshot',...result}));}
      catch(error){console.log(JSON.stringify({event:'operations_snapshot',status:'failed'}));throw error;}
      return;
    }
    if(env.MANUAL_MEDIA_ENABLED==='true')ctx.waitUntil(processManual(env).then(result=>console.log(JSON.stringify({event:'manual_media',...result}))).catch(()=>console.log(JSON.stringify({event:'manual_media',status:'failed'}))));
    if(controller.cron==='2-59/5 * * * *'){
      for(const [event,operation] of [['instagram_covers',saveInstagramCovers],['instagram_cover_recovery',recoverInstagramCovers],['instagram_sync',syncInstagram],['instagram_media_refresh',refreshInstagramMedia]]){
        try{console.log(JSON.stringify({event,...await operation(env)}));}
        catch{console.log(JSON.stringify({event,status:'failed'}));}
      }
    }else if(controller.cron==='1-59/3 * * * *')await maintainX(env);else await runDueSource(env);
  },
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    const publicAssets=new Set(['/','/robots.txt','/googleda7ef8c89123f1b6.html','/feed','/feed.html','/feed.css','/feed.js','/review-gallery.js','/date-controls.js','/theme.js','/theme.css','/favicon.ico','/favicon-16.png','/favicon-32.png','/manifest.webmanifest','/apple-touch-icon.png','/app-icon-192.png','/app-icon-512.png']);
    const publicApis=new Set(['/api/feed','/api/collection-status','/api/session']);
    const publicRequest=env.PUBLIC_FEED_ENABLED==='true'&&((['GET','HEAD'].includes(request.method)&&publicAssets.has(url.pathname))||(request.method==='GET'&&(publicApis.has(url.pathname)||isCoverPath(url.pathname))));
    let auth,context;
    if(publicRequest&&publicApis.has(url.pathname)) {
      try {
        // Cloudflare supplies this header. Do not use client-controlled forwarding headers.
        const {success}=await env.PUBLIC_RATE_LIMITER.limit({key:'seoyeon-zip:public:'+(request.headers.get('CF-Connecting-IP')||'unknown')});
        if(!success) {
          const response=privateReply({error:'rate_limited'},429);
          response.headers.set('Retry-After','60');return response;
        }
      } catch { return privateReply({error:'rate_limit_unavailable'},503); }
    }
    if(publicRequest&&url.pathname==='/api/session') {
      auth=await authorize(request,env);
      if(auth===503)return privateReply({error:'private_access_not_configured'},503);
      return privateReply({role:auth===200?'owner':'visitor'},200);
    }
    if(!publicRequest) {
      context=await authorizeOwnerContext(request,env);auth=context.status;
      if(auth!==200)return reply({error:auth===503?'private_access_not_configured':'access_denied'},auth);
      if(url.pathname==='/api/session'&&request.method==='GET')return privateReply({role:'owner'},200);
    }
    try {
      if(url.pathname.startsWith('/api/')) return await handleApi(request,env,context,ctx);
      if(request.method!=='GET' && request.method!=='HEAD') return reply({error:'method_not_allowed'},405);
      if(isCoverPath(url.pathname))return await readCover(env.DB,url.pathname);
      if(!publicRequest&&(url.pathname==='/admin'||url.pathname==='/admin/'))return new Response(null,{status:302,headers:{Location:new URL('/',url),'Cache-Control':'private, no-store'}});
      // Permanent, so search engines keep /feed as the only indexed entry; the query keeps feed filters.
      if(url.pathname==='/')return new Response(null,{status:308,headers:{Location:new URL('/feed'+url.search,url),'Cache-Control':'private, no-store'}});
      const assetUrl=new URL(request.url);
      // Search Console must receive the file itself; assets would answer *.html with a 307 to the bare name.
      if(assetUrl.pathname==='/googleda7ef8c89123f1b6.html')assetUrl.pathname='/googleda7ef8c89123f1b6';
      if(assetUrl.pathname==='/admin/operations'||assetUrl.pathname==='/admin/operations/')assetUrl.pathname='/operations.html';
      if(assetUrl.pathname==='/admin/youtube'||assetUrl.pathname==='/admin/youtube/')assetUrl.pathname='/youtube.html';
      if(assetUrl.pathname==='/admin/instagram'||assetUrl.pathname==='/admin/instagram/')assetUrl.pathname='/instagram.html';
      if(assetUrl.pathname==='/admin/x'||assetUrl.pathname==='/admin/x/')assetUrl.pathname='/x-review';
      if(assetUrl.pathname==='/admin/review-history'||assetUrl.pathname==='/admin/review-history/')assetUrl.pathname='/review-history.html';
      const asset=await env.ASSETS.fetch(new Request(assetUrl,request));const headers=new Headers(asset.headers);
      headers.set('Cache-Control','private, no-store');
      // Match the default UI request exactly; filtered pages fetch their own scope.
      if(request.method==='GET'&&!url.search&&['/feed','/feed.html'].includes(url.pathname)&&asset.ok&&headers.get('Content-Type')?.includes('text/html'))
        headers.append('Link','</api/feed?media=image>; rel=preload; as=fetch; crossorigin=anonymous');
      headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'sha256-HzyTGjUU33k/Kv+MfVNbzz3t7E717fOQCbeUzo3O2Bg='; img-src https://i.ytimg.com https://i9.ytimg.com https://pbs.twimg.com https://*.cdninstagram.com https://*.fbcdn.net 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
      headers.set('Referrer-Policy','no-referrer');
      return new Response(asset.body,{status:asset.status,headers});
    } catch { return reply({error:'validation_failure'},500); }
  }
};
