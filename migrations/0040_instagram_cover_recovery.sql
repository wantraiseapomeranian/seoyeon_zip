-- One row is one approved paid lookup for expired video covers. An operator adds the row; nothing adds rows automatically.
CREATE TABLE instagram_cover_recovery (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 state TEXT NOT NULL DEFAULT 'requested' CHECK(state IN ('requested','starting','waiting','saving','done','error')),
 codes_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(codes_json)),
 run_id TEXT,
 result_json TEXT CHECK(result_json IS NULL OR json_valid(result_json)),
 requested_at INTEGER NOT NULL DEFAULT (unixepoch()),
 started_at INTEGER
);
