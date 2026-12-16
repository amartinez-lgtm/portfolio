CREATE TABLE IF NOT EXISTS bust_previews (
  ticket TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  visitor TEXT NOT NULL,
  task TEXT
);
CREATE INDEX IF NOT EXISTS bust_daily ON bust_previews(day,visitor);
