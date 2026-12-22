ALTER TABLE photos ADD COLUMN model_revision INTEGER;
--> statement-breakpoint
ALTER TABLE photos ADD COLUMN reviewed_at TEXT;
--> statement-breakpoint
CREATE TABLE model_clock (
  singleton INTEGER PRIMARY KEY CHECK (singleton=1),
  revision INTEGER NOT NULL
);
