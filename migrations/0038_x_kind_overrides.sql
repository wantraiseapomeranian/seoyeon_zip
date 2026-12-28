-- Owner's own 직찍/기타 choice per X post. It wins over src/direct-kind.mjs; no row means the automatic label.
-- Visibility decisions (x_quality) and collected data are separate and unchanged.
CREATE TABLE x_kind_overrides (
 post_id TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('fansite','other')),
 updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
