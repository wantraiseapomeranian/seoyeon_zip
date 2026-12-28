import {youtubeKindSql} from './youtube-kind.mjs';
// Public label for X posts by accounts that shoot their own photos. Applied when the feed is read,
// so stored data and collection eligibility (verifiedDirect) stay unchanged.
// The owner's own choice (x_kind_overrides, set on the review page) wins over these rules.
// Accounts were confirmed by the user, words against captions and images, on 2026-12-28 (docs/SPEC.md).
const directAccounts=['pumpkin030806','seowoo_0501','first0806_','merongseo806','myeongsim_','or1gin030806','hamhamm806','wev86_','yeoniverse_bb','gorgeouseoyeon'];
const never=['fromm','behind','비하인드','objekt','오브젝트','teaser','티저','cheering kit','슬로건','전광판','birthday cafe','생일 카페','생일카페'];
// These two also repost official or broadcast material.
const yeoniverse=['powercircles','매거진','인스타그램','기사사진','special post','메시지'];
const gorgeous=['off stage','hellolive'];
// GorgeouSeoyeon dates its own shots, so its posts also need a date or an event.
const events=['fansign','fan sign','팬싸','팬사인','직찍','직캠','fancam','airport','공항'];

const kind="json_extract(p.data,'$.contentKind')",author="lower(json_extract(p.data,'$.authorHandle'))",caption="COALESCE(json_extract(p.data,'$.caption'),'')";
const has=words=>'('+words.map(w=>`${caption} LIKE '%${w}%'`).join(' OR ')+')';
const glob=patterns=>'('+patterns.map(p=>`${caption} GLOB '*${p}*'`).join(' OR ')+')';
const applies=`${kind} IN ('other','fansite') AND COALESCE(json_extract(p.data,'$.platform'),'x')='x' AND ${author} IN (${directAccounts.map(a=>`'${a}'`).join(',')})`;
const label=`CASE WHEN ${has(never)}
 OR ${author}='yeoniverse_bb' AND (${has(yeoniverse)} OR ${glob(['[0-9][0-9][0-9][AZ]'])})
 OR ${author}='gorgeouseoyeon' AND (${has(gorgeous)} OR NOT (${has(events)} OR ${glob(['2[0-9][01][0-9][0-3][0-9]','AAA','KGMA'])}))
 THEN 'other' ELSE 'fansite' END`;
// Collection marks official posts only when it reads the official account itself; the author decides here.
const official=`${kind}='other' AND ${author}='triplescosmos'`;
// These expressions expect the post row to be aliased as p.
export const kindOverrideSql='(SELECT o.kind FROM x_kind_overrides o WHERE o.post_id=p.id)';
export const kindSql=`COALESCE(${kindOverrideSql},CASE WHEN ${applies} THEN ${label} WHEN ${official} THEN 'official' WHEN p.id GLOB 'yt:*' THEN ${youtubeKindSql} ELSE ${kind} END)`;
export const labelledDataSql=`CASE WHEN ${kindSql} IS NOT ${kind} THEN json_set(p.data,'$.contentKind',${kindSql}) ELSE p.data END`;
