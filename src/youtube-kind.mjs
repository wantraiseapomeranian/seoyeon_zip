// Public category for reviewed YouTube videos, decided from the title and channel when the feed is read.
// The reviewed category stays stored; a video whose text does not support it is listed as a fan edit.
// Words and channels come from the kept videos read on 2026-12-28 (docs/SPEC.md).
export const youtubeCategories=['fancam','appearance','cosmo_live','official','other','fan_edit'];
const edits=['모음','편집','요약','티어리스트','compilation','moments',' edit','subliminal','reaction'];
const cams=['직캠','fancam','focus','facecam','세로캠','4k','8k'];
const events=['팬싸','팬사인','fansign','콘서트','concert','andless','축제','festival','출국','입국','공항','airport','사운드체크','음악중심','kgma','aaa'];
const songs=['rising','addicted','mr.mr','mr. mr','미스터미스터','girls never die','걸스네버다이','capitalism','complexity','복합성','dream drip','baby flower','babyflower','love2love','bionic power'];
// Channels that film or broadcast stages but do not always say so in the title.
const filming=['비니콩','펌킨이야','kioku','mbckpop','sbskpop zoom','kbs kpop','m2'];
const live=['cosmo live','코스모 라이브','signal live','시그널 라이브'];
// Real guest appearances: the programme's own channel, or a programme named in the title.
const guestChannels=['onf official','한국관광공사tv','musinsa tv'];
const guest=['special mc','스페셜 mc','musiccore','음악중심','ep.','sungjae','라디오','radio','인터뷰','interview'];
const official=['official mv','secret base','secretbase'];
// Single videos the user named; their titles alone would pass the rules below.
const fanEditVideos=['mRpv3NDJHVE'];

const title="COALESCE(json_extract(y.metadata_json,'$.title'),'')",channel="lower(COALESCE(json_extract(y.metadata_json,'$.channelTitle'),''))";
// D1 allows an expression depth of 100, so word lists are compared as rows and not as an OR chain.
const has=words=>`EXISTS(SELECT 1 FROM json_each('${JSON.stringify(words)}') w WHERE ${title} LIKE '%'||w.value||'%')`;
const from=names=>`${channel} IN (${names.map(n=>`'${n}'`).join(',')})`;
// Expects the youtube_videos row to be aliased as y.
export const youtubeCategorySql=`CASE
 WHEN y.video_id IN (${fanEditVideos.map(id=>`'${id}'`).join(',')}) THEN 'fan_edit'
 WHEN ${from(['triples official','플레이콜마'])} THEN CASE WHEN y.category='cosmo_live' AND NOT ${has(live)} THEN 'official' ELSE y.category END
 WHEN ${has(edits)} THEN 'fan_edit'
 WHEN y.category IN ('fancam','other') AND NOT (${has([...cams,...events,...songs])} OR ${title} GLOB '*2[0-9][01][0-9][0-3][0-9]*' OR ${from(filming)}) THEN 'fan_edit'
 WHEN y.category='cosmo_live' AND (y.format='shorts' OR NOT (${has(live)} OR ${from(['cosmo zip'])})) THEN 'fan_edit'
 WHEN y.category='official' AND NOT ${has(official)} THEN 'fan_edit'
 WHEN y.category='appearance' AND NOT (${has(guest)} OR ${from(guestChannels)}) THEN 'fan_edit'
 ELSE y.category END`;
// The same decision in the words of the shared kind filter; expects the post row to be aliased as p.
export const youtubeKindSql=`(SELECT CASE ${youtubeCategorySql} WHEN 'fancam' THEN 'fansite' WHEN 'cosmo_live' THEN 'cosmo' WHEN 'official' THEN 'official' ELSE 'other' END FROM youtube_videos y WHERE y.video_id=substr(p.id,4))`;
