import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// Executes production SQL; this adapter does not claim Cloudflare runtime equivalence.
export function testDatabase({beforeYouTubeCategories=false,beforeYouTubeScope=false,beforeProviderRetry=false}={}) {
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  for(const name of ['0001_validation.sql','0002_collection_state.sql','0003_collection_lanes.sql','0004_secondary_sources.sql','0005_official_review.sql','0006_pumpkin_source.sql','0007_source_outcome.sql','0009_instagram_review.sql','0010_x_quality.sql','0011_x_photo_decisions.sql','0012_instagram_feed.sql','0013_management.sql','0014_instagram_media.sql','0015_instagram_sync.sql','0016_wev86_source.sql','0017_diverse_sources.sql','0018_myeongsim_source.sql','0019_review_audit.sql','0020_manual_media.sql','0021_x_review_index.sql','0022_operations_history.sql','0023_operations_alerts.sql','0024_youtube.sql'])
    sqlite.exec(readFileSync(new URL('../../migrations/'+name,import.meta.url),'utf8'));
  if(!beforeYouTubeCategories){sqlite.exec('BEGIN');sqlite.exec(readFileSync(new URL('../../migrations/0025_youtube_categories.sql',import.meta.url),'utf8'));sqlite.exec('COMMIT');sqlite.exec(readFileSync(new URL('../../migrations/0026_youtube_search_scope.sql',import.meta.url),'utf8'));}
  sqlite.exec(readFileSync(new URL('../../migrations/0027_youtube_backfill.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0028_youtube_operations_history.sql',import.meta.url),'utf8'));
  if(!beforeYouTubeCategories&&!beforeYouTubeScope){sqlite.exec('BEGIN');sqlite.exec(readFileSync(new URL('../../migrations/0029_youtube_appearance_scope.sql',import.meta.url),'utf8'));sqlite.exec('COMMIT');}
  sqlite.exec(readFileSync(new URL('../../migrations/0030_instagram_content_kind.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0031_instagram_media_refresh.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0032_instagram_preview_urls.sql',import.meta.url),'utf8'));
  if(!beforeProviderRetry)sqlite.exec(readFileSync(new URL('../../migrations/0033_provider_retry.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0034_gorgeouseoyeon_source.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0035_instagram_confirmed_duplicates.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0036_official_photo_first.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0037_video_thumbnail_duplicates.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0038_x_kind_overrides.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0039_instagram_covers.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0040_instagram_cover_recovery.sql',import.meta.url),'utf8'));
  sqlite.exec(readFileSync(new URL('../../migrations/0041_x_crop_hashes.sql',import.meta.url),'utf8'));
  const DB={
    prepare(sql) {
      return {sql,args:[],bind(...args){this.args=args;return this;},
        async all(){return {results:sqlite.prepare(sql).all(...this.args),meta:{rows_read:0,rows_written:0}};},
        async first(){return sqlite.prepare(sql).get(...this.args)??null;},
        async run(){const result=sqlite.prepare(sql).run(...this.args);return {meta:{changes:Number(result.changes),rows_read:0,rows_written:Number(result.changes)}};}};
    },
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {const results=[];for(const s of statements) results.push(await (sqlite.prepare(s.sql).columns().length?s.all():s.run()));sqlite.exec('COMMIT');return results;}
      catch(e){sqlite.exec('ROLLBACK');throw e;}
    }
  };
  return {sqlite,DB,enable(source='Seowoo_0501'){
    sqlite.exec('UPDATE collection_control SET enabled=1,revision=revision+1');
    sqlite.prepare('UPDATE collection_state SET enabled=1 WHERE source=?').run(source);
  }};
}
