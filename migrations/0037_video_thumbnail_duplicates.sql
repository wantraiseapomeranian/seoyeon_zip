-- Video and GIF thumbnails join the same groups as photos: posts sharing one X video (same thumbnail file) or merged
-- as near thumbnails show once. Maintenance only pairs video thumbnails with other video thumbnails.
-- src/x-review-query.mjs (visible) applies the same kinds.
DROP VIEW x_photo_rows;
CREATE VIEW x_photo_rows AS
 SELECT p.id,m.key AS position,m.value AS data,COALESCE(f.confirmed_hash,f.hash) AS hash,
 CASE WHEN COALESCE(f.confirmed_hash,f.hash) IS NULL THEN 1 ELSE ROW_NUMBER() OVER(PARTITION BY COALESCE(f.confirmed_hash,f.hash) ORDER BY lower(COALESCE(json_extract(p.data,'$.authorHandle'),''))='triplescosmos' DESC,p.id,CAST(m.key AS INTEGER)) END AS rank
 FROM x_eligible p,json_each(p.data,'$.media') m
 LEFT JOIN x_fingerprints f ON f.url=json_extract(m.value,'$.previewUrl') AND json_extract(m.value,'$.kind') IN ('image','video','gif');
