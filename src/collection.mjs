import { classifyOfficial } from './official-policy.mjs';
import { reviewReason } from './x-policy.mjs';
import { Buffer } from 'node:buffer';
const handlePattern = /^[A-Za-z0-9_]{1,15}$/;
export class ProviderError extends Error {
  constructor(status,code,retryAfter=null) {
    super(`Provider HTTP ${status ?? 'unknown'}: ${code}; checkpoint unchanged`);
    Object.assign(this,{status,code,retryAfter});
  }
}
export const matchesSeoyeon = text => /(?<![\p{L}\p{N}])(?:윤서연|seo\s?yeon|서연|ソヨン)(?![\p{L}\p{N}])/iu.test(text.normalize('NFKC'));

export function normalizePage(json, source) {
  if (json.code !== 200 || !Array.isArray(json.results) || !json.cursor ||
      !(json.cursor.bottom === null || typeof json.cursor.bottom === 'string')) throw Error('Invalid provider page');
  if (!handlePattern.test(source.handle)) throw Error('Invalid source');
  const posts = []; const officialDecisions=[]; const reviewPosts=[];
  for (const p of json.results) {
    if (p.type !== 'status' || typeof p.id !== 'string' || !/^\d+$/.test(p.id) ||
        !handlePattern.test(p.author?.screen_name ?? '') || typeof p.text !== 'string' ||
        !Number.isFinite(Date.parse(p.created_at))) throw Error('Invalid post; page not committed');
    const url = new URL(p.url);
    const author = p.author.screen_name;
    if (url.protocol !== 'https:' || url.hostname !== 'x.com' || url.port || url.username || url.password ||
        url.pathname.toLowerCase() !== `/${author}/status/${p.id}`.toLowerCase()) throw Error('Invalid canonical URL');
    const relationship = p.quote || p.is_quote_status || p.quoted_status
      ? 'quote' : author.toLowerCase() !== source.handle.toLowerCase() || p.retweeted_status || p.is_retweet || p.reposted_by
        ? 'repost' : p.reposted_by === null ? 'direct' : 'unknown';
    const textMatch = matchesSeoyeon(p.text);
    const directMatch = source.verifiedDirect && relationship === 'direct';
    const rawMedia = p.media?.all ?? [];
    if (!Array.isArray(rawMedia)) throw Error('Invalid media');
    const media = rawMedia.map((m, position) => {
      if (!['photo', 'video', 'gif'].includes(m.type)) throw Error('Unknown media type');
      const previewUrl = m.type === 'photo' ? m.url : m.thumbnail_url ?? null;
      if (previewUrl !== null) {
        const preview = new URL(previewUrl);
        if (preview.protocol !== 'https:' || preview.hostname !== 'pbs.twimg.com' || preview.port || preview.username || preview.password) throw Error('Invalid preview URL');
      }
      return { position, kind: m.type === 'photo' ? 'image' : m.type, previewUrl,
        width: Number.isSafeInteger(m.width) && m.width > 0 ? m.width : null,
        height: Number.isSafeInteger(m.height) && m.height > 0 ? m.height : null };
    });
    const official=source.handle.toLowerCase()==='triplescosmos';
    let verdict;
    if(official){
      verdict=classifyOfficial({text:p.text,author,relationship,hasMedia:media.length>0,nameMatch:textMatch});
      officialDecisions.push({id:`x:${p.id}`,...verdict});
      if(verdict.decision==='exclude')continue;
    }else if (!(textMatch || directMatch) || !media.length) continue;
    const normalized={ id: `x:${p.id}`, platformPostId: p.id, canonicalUrl: url.origin + url.pathname,
      authorHandle: author, observedViaSource: source.handle, relationship,
      publishedAt: new Date(p.created_at).toISOString(), caption: p.text,
      matchReason: official ? verdict.reason : textMatch ? 'text' : 'verified-direct-author', contentKind: official ? 'official' : /(?<![\p{L}\p{N}])(?:cosmo|코스모(?:톡)?)(?![\p{L}\p{N}])/iu.test(p.text.normalize('NFKC')) ? 'cosmo' : directMatch ? 'fansite' : 'other', media };
    normalized.moderationReason=reviewReason(normalized.caption);
    if(official&&verdict.decision==='review')reviewPosts.push({post:normalized,reason:verdict.reason,version:verdict.version});
    else posts.push(normalized);
  }
  // Validate every occurrence before collapsing repeated IDs. The last eligible
  // snapshot supplies both post metadata and its complete media list.
  const uniquePosts=[...new Map(posts.map(post=>[post.id,post])).values()];
  return { posts:uniquePosts, ...(source.handle.toLowerCase()==='triplescosmos'?{officialDecisions,reviewPosts}:{}), receivedCount: json.results.length, nextCursor: json.cursor.bottom,
    // Null cursor is observed exhaustion, not proof that the requested range is complete.
    traversal:{exhausted:json.cursor.bottom===null,boundaryVerified:false,exhaustionVerified:false} };
}

// With replies on, the timeline also carries replies to others and other people's posts from the conversation.
const fromTimeline = (p,handle) => {
  const same = name => typeof name==='string' && name.toLowerCase()===handle.toLowerCase();
  return !p?.author?.screen_name || Boolean(p.reposted_by) ||
    (same(p.author.screen_name) && (!p.replying_to || same(p.replying_to.screen_name)));
};

// Newest-first pages put a pinned post on top, and a repost carries the original's date, so only the last own post dates the page.
export function lastOwnPostAt(results,handle) {
  const own=results.findLast(p=>!p?.reposted_by && p?.author?.screen_name?.toLowerCase?.()===handle.toLowerCase());
  const at=Date.parse(own?.created_at)/1000;
  return Number.isFinite(at)?at:null;
}

// repliesFallback: during FxEmbed outages (issue #2850) with_replies=1 often answers when the normal timeline
// returns 404/5xx. Callers that keep the cursor must not use it: cursors of the two timelines are not known to be interchangeable.
// withReplies: continue a page that came from the fallback.
export async function fetchPage(handle, cursor = null, {repliesFallback=false,withReplies=false}={}) {
  if(withReplies) return ownTimeline(await requestPage(handle,cursor,true),handle);
  try { return await requestPage(handle,cursor); }
  catch(error) {
    if(!repliesFallback || !(error.status===404 || error.status>=500)) throw error;
    let page;
    try { page=await requestPage(handle,cursor,true); }
    catch(second) { throw second.status===429?second:error; }
    if(page.kind!=='page' || !Array.isArray(page.json.results) || !page.json.results.length) throw error;
    return {...ownTimeline(page,handle),
      observation:{...page.observation,fallbackFrom:`${error.code}:${error.status}`}};
  }
}

// lastOwnAt is read before filtering: the account's replies to others still date the page.
function ownTimeline(page,handle) {
  if(!Array.isArray(page.json?.results)) return page;
  return {...page,lastOwnAt:lastOwnPostAt(page.json.results,handle),
    json:{...page.json,results:page.json.results.filter(p=>fromTimeline(p,handle))}};
}

async function requestPage(handle, cursor, withReplies = false) {
  if (!handlePattern.test(handle)) throw Error('Invalid handle');
  const url = new URL(`https://api.fxtwitter.com/2/profile/${handle}/statuses`);
  url.searchParams.set('count','10');
  if (cursor) url.searchParams.set('cursor',cursor);
  if (withReplies) url.searchParams.set('with_replies','1');
  const startedAt = new Date().toISOString();
  const start = performance.now();
  // FxEmbed rejects requests without an identifying User-Agent (HTTP 401).
  let response;
  try { response = await fetch(url,{
    headers:{'User-Agent':'SeoyeonZip/0.1 (+https://seoyeon-zip.seoyeon-archive.workers.dev)'},
    signal:AbortSignal.timeout(15000),redirect:'manual'
  }); } catch(error) {
    throw new ProviderError(null,error.name==='TimeoutError'||error.name==='AbortError'?'provider_timeout':'provider_network');
  }
  const observation={startedAt,url:String(url),http:response.status};
  if (response.status === 204) return {kind:'not-modified',observation:{...observation,bytes:0,wallMs:Math.round(performance.now()-start)}};
  if (!response.ok) {
    await response.body?.cancel();
    throw new ProviderError(response.status,'provider_http_error',response.headers.get('retry-after'));
  }
  let bytes = 0; const chunks = [];
  if(!response.body) throw new ProviderError(response.status,'invalid_json');
  const reader = response.body.getReader();
  try {
  while (true) {
    const {done,value} = await reader.read(); if (done) break;
    bytes += value.byteLength;
    if (bytes > 2 * 1024 * 1024) { await reader.cancel(); throw new ProviderError(response.status,'response_too_large'); }
    chunks.push(value);
  }
  } catch(error) {
    if(error instanceof ProviderError) throw error;
    throw new ProviderError(null,error.name==='TimeoutError'||error.name==='AbortError'?'provider_timeout':'provider_network');
  }
  let json;
  try { json=JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ProviderError(response.status,'invalid_json'); }
  if (json?.code !== 200) throw new ProviderError(Number.isInteger(json?.code)?json.code:response.status,'provider_json_error',response.headers.get('retry-after'));
  return {kind:'page',json,observation:{...observation,code:json.code,bytes,wallMs:Math.round(performance.now()-start)}};
}
