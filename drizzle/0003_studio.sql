CREATE TABLE studio_runner (
  id INTEGER PRIMARY KEY CHECK(id=1),
  key_hash TEXT,
  expires INTEGER,
  seen INTEGER,
  active TEXT
);
--> statement-breakpoint
CREATE TABLE studio_jobs (
  id TEXT PRIMARY KEY,
  photo TEXT UNIQUE REFERENCES photos(id) ON DELETE CASCADE,
  state TEXT NOT NULL CHECK(state IN ('queued','running','ready','uncertain','failed','unchanged')),
  created INTEGER NOT NULL,
  lease TEXT,
  deadline INTEGER,
  report TEXT
);
--> statement-breakpoint
CREATE INDEX studio_waiting ON studio_jobs(state,created);
