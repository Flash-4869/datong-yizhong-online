CREATE TABLE photos (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT UNIQUE NOT NULL,
  owner_hash TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  place TEXT NOT NULL,
  year INTEGER,
  direction TEXT NOT NULL,
  note TEXT NOT NULL,
  pose TEXT,
  allow_public INTEGER NOT NULL CHECK (allow_public IN (0,1)),
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','used','published')),
  is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public = 0 OR (is_public = 1 AND allow_public = 1 AND status IN ('published','used'))),
  review_note TEXT NOT NULL DEFAULT '',
  UNIQUE (owner_hash, sha256)
);
--> statement-breakpoint
CREATE INDEX photos_owner_seq ON photos (owner_hash, seq);
--> statement-breakpoint
CREATE INDEX photos_public_seq ON photos (is_public, seq);
--> statement-breakpoint
CREATE TABLE photo_slots (
  at_ms INTEGER NOT NULL,
  owner_hash TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX photo_slots_at ON photo_slots (at_ms);
--> statement-breakpoint
CREATE INDEX photo_slots_owner ON photo_slots (owner_hash, at_ms);
