-- Copies of Instagram video covers, because Instagram image addresses expire within days. Never holds video files.
CREATE TABLE instagram_covers (
 code TEXT NOT NULL REFERENCES instagram_review(code),
 file TEXT NOT NULL,
 type TEXT NOT NULL CHECK(type IN ('image/jpeg','image/png','image/webp')),
 bytes BLOB NOT NULL CHECK(length(bytes) BETWEEN 1 AND 524288),
 saved_at INTEGER NOT NULL,
 PRIMARY KEY(code,file)
);
