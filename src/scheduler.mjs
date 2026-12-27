import { fetchPage,normalizePage,lastOwnPostAt,ProviderError } from './collection.mjs';
import { sources } from './sources.mjs';
import { startCycle,advanceCycle,advanceLatest,retryAt,notFoundRetryAt } from './collection-cycle.mjs';
import { acquireDueSource,commitPage,recordFailure } from './collection-state.mjs';
import { withProviderRetry,ProviderCooldownError } from './provider-retry.mjs';

const CATCH_UP_AFTER=7200;
// ponytail: two extra pages (about 60 posts in total). On 2026-12-28 that covered about 2.5 days of the busiest source; raise it if 'limited' shows up in runs.
const CATCH_UP_PAGES=2;

// After a long gap the first page may not reach the last stored one, so posts in between would be lost for good.
// Older pages are added to the first page and stored in the same commit. A failure never costs the first page.
async function catchUp(env,source,state,first,now) {
  const since=state.last_latest_success_at;
  if(state.next_lane!=='latest' || state.history_paused!==1 || since==null || now-since<CATCH_UP_AFTER) return null;
  const withReplies=Boolean(first.observation.fallbackFrom);
  const results=[...first.json.results];
  let last=first;
  const reached=()=>{
    const at=last.lastOwnAt===undefined?lastOwnPostAt(last.json.results,source.handle):last.lastOwnAt;
    return last.json.cursor.bottom===null || (at!==null && at<=since);
  };
  if(reached()) return null;
  let status='limited',error;
  for(let i=0;i<CATCH_UP_PAGES;i++) {
    try {
      const page=await withProviderRetry(env.DB,()=>fetchPage(source.handle,last.json.cursor.bottom,{withReplies}));
      if(page.kind!=='page') throw new ProviderError(204,'unexpected_204');
      try { normalizePage(page.json,source); } catch { throw new ProviderError(null,'provider_schema'); }
      last=page;
    } catch(failure) {
      if(!(failure instanceof ProviderError) && !(failure instanceof ProviderCooldownError)) throw failure;
      status='failed';error=failure.status==null?failure.code:`${failure.code}:${failure.status}`;break;
    }
    if(!last.json.results.length && last.json.cursor.bottom!==null && last.lastOwnAt==null) break;
    results.push(...last.json.results);
    if(reached()) { status='reached';break; }
  }
  return {status,error,json:{...first.json,results}};
}

export async function runDueSource(env) {
  if(env.COLLECTION_ENABLED!=='true') return {status:'disabled'};
  const lease=await acquireDueSource(env.DB,crypto.randomUUID());
  if(!lease) return {status:'idle'};
  const state=startCycle(lease,lease.db_now);
  const source=sources.find(s=>s.handle===lease.source);
  let fetched,page,older;
  try {
    if(!source) throw new ProviderError(null,'unknown_source');
    const latestPage=state.next_lane==='latest';
    // Until history stops, the latest page may seed the history cursor, so only the normal timeline is used.
    fetched=await withProviderRetry(env.DB,()=>fetchPage(source.handle,latestPage?null:state.next_cursor,
      {repliesFallback:latestPage&&state.history_paused===1}));
    if(fetched.kind==='not-modified') throw new ProviderError(204,'unexpected_204');
    try { page=normalizePage(fetched.json,source); }
    catch { throw new ProviderError(null,'provider_schema'); }
    older=await catchUp(env,source,state,fetched,lease.db_now);
    if(older) page=normalizePage(older.json,source);
  } catch(error) {
    if(!(error instanceof ProviderError) && !(error instanceof ProviderCooldownError)) throw error;
    // A profile 404 is ambiguous; keep its checkpoint and use its own short backoff.
    const retryNotFound=error.status===404 &&
      ['provider_http_error','provider_json_error'].includes(error.code);
    // FxEmbed outages also answer live profiles with 403, so it must not park a source for good.
    const retry=retryNotFound || error.status===403 || error.status===429 || (error.status>=500 && error.status<=599) ||
      ['provider_timeout','provider_network'].includes(error.code);
    const status=retry?'retry':'needs_attention';
    const now=(await env.DB.prepare('SELECT unixepoch() AS now').first()).now;
    // Only an explicitly recognized provider cursor-expiration code may restart a cycle.
    // FxEmbed's generic HTTP 400 is not such evidence.
    const resetCursor=state.next_lane==='history' && error.code==='cursor_expired' && state.cursor_resets<2;
    if(resetCursor) {
      state.next_cursor=null;state.cursor_resets++;
    }
    const outcome=resetCursor?'retry':status;
    const errorCode=error.status==null?error.code:`${error.code}:${error.status}`;
    const nextDueAt=error instanceof ProviderCooldownError?error.nextDueAt:
      retryNotFound?notFoundRetryAt(now,state.not_found_failures??0):retryAt(now,state.failures,error.retryAfter);
    try { await recordFailure(env.DB,lease,state,{code:errorCode,
      nextDueAt,status:outcome}); }
    catch(failure){if(failure.message==='stale_lease')return {status:'stale'};throw failure;}
    const result={status:outcome,source:lease.source,error:errorCode,
      ...(retryNotFound && (state.not_found_failures??0)>=2?{warning:'repeated_provider_not_found'}:{})};
    console.log(JSON.stringify({event:'collection_failure',...result}));
    return result;
  }
  const now=(await env.DB.prepare('SELECT unixepoch() AS now').first()).now;
  const latest=state.next_lane==='latest';
  const next=latest&&!source.historyOnly?advanceLatest(state,page,now):advanceCycle(state,page,now);
  const stopAfterPage=source.historyOnly&&(next.history_paused===1||next.cycle_started_at===null);
  // Keep the old mark until the gap is read, so the next successful run tries again.
  if(older?.status==='failed')next.last_latest_success_at=state.last_latest_success_at;
  if(source.historyOnly)next.next_lane='history';
  // Normalize the entire response, but never persist posts outside the fixed requested range.
  const boundary=latest?0:state.cycle_boundary_at;
  const eligible={...page,reviewPosts:(page.reviewPosts||[]).filter(r=>Date.parse(r.post.publishedAt)/1000>=boundary),posts:page.posts.filter(p=>Date.parse(p.publishedAt)/1000>=boundary)};
  let results;
  try { results=await commitPage(env.DB,lease,eligible,next,{stopAfterPage}); }
  catch(error){
    if(error.message==='stale_lease')return {status:'stale'};
    // The page transaction rolled back: retry from the original cursor, not next.
    const failureNow=(await env.DB.prepare('SELECT unixepoch() AS now').first()).now;
    try { await recordFailure(env.DB,lease,state,{code:'storage_error',
      nextDueAt:retryAt(failureNow,state.failures),status:'retry'}); }
    catch(failure){if(failure.message==='stale_lease')return {status:'stale'};throw failure;}
    const result={status:'retry',source:lease.source,error:'storage_error'};
    console.log(JSON.stringify({event:'collection_failure',...result}));
    return result;
  }
  const observation={status:'stored',source:lease.source,lane:state.next_lane,received:page.receivedCount,stored:eligible.posts.length,
    cycleStatus:next.catchup_status,...fetched.observation,
    ...(older?{catchUp:older.status,...(older.error?{catchUpError:older.error}:{})}:{}),
    sqlScope:'page_commit',sqlStatements:results.length,
    rowsRead:results.reduce((n,r)=>n+(r.meta.rows_read??0),0),
    rowsWritten:results.reduce((n,r)=>n+(r.meta.rows_written??0),0)};
  try {
    const log=await env.DB.prepare('INSERT INTO runs(id,finished_at,data) VALUES(?,?,?)')
      .bind(crypto.randomUUID(),new Date(now*1000).toISOString(),JSON.stringify(observation)).run();
    observation.rowsRead+=log.meta.rows_read??0;observation.rowsWritten+=log.meta.rows_written??0;
    observation.sqlScope='page_commit_and_observation_log';observation.sqlStatements++;
  } catch {
    observation.warning='observation_log_failed';observation.rowsRead=null;observation.rowsWritten=null;
  }
  console.log(JSON.stringify({event:'collection_page',...observation}));
  return observation;
}
