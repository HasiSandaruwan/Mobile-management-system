-- Lab report (Mobile Medical Laboratory Service — Day Vice Summary)
-- Safe to run on an existing database: it only ADDS a table, never drops records.
-- Safe to run twice: the unique index + INSERT OR IGNORE prevent duplicate seed rows.

CREATE TABLE IF NOT EXISTS lab_tests (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  month      TEXT NOT NULL,                 -- YYYY-MM (report month)
  days       TEXT NOT NULL,                 -- '1'  or  '18,19,20'
  sort_day   INTEGER NOT NULL,              -- first day number, for row ordering
  venue      TEXT NOT NULL,
  patients   INTEGER NOT NULL DEFAULT 0,    -- NO OF PATIENTS
  fbs        INTEGER NOT NULL DEFAULT 0,    -- FBS/RBS/PPBS/CBS
  scho       INTEGER NOT NULL DEFAULT 0,    -- S.CHO.
  scr        INTEGER NOT NULL DEFAULT 0,    -- SCr
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lab_month ON lab_tests (month, sort_day);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lab_unique ON lab_tests (month, days, venue);

-- Seed: September 2026, exactly as in the existing report sheet.
INSERT OR IGNORE INTO lab_tests (month, days, sort_day, venue, patients, fbs, scho, scr) VALUES
  ('2026-09', '1',        1,  'PMCU Pallewela',                     94,  98, 102, 38),
  ('2026-09', '3',        3,  'PMCU Thihariya',                    100, 102, 106, 32),
  ('2026-09', '7',        7,  'Sri Sanghabodhi College Nittabuwa', 100, 101, 104, 22),
  ('2026-09', '8',        8,  'PMCU Wekada',                       132, 134, 138, 66),
  ('2026-09', '10',      10,  'PMCU Akaragama',                    105, 108, 110, 42),
  ('2026-09', '14',      14,  'urban council panadura',             62,  64,  68, 28),
  ('2026-09', '15',      15,  'PMCU Dewalapo',                      60,  62,  64, 25),
  ('2026-09', '17',      17,  'PMCU Pasyala',                      110, 114, 118, 40),
  ('2026-09', '18,19,20',18,  'Mahara M.V Sooriyawewa',            188, 198, 213, 26),
  ('2026-09', '21',      21,  'PMCU kaleliya',                     101, 105, 110, 34),
  ('2026-09', '22',      22,  'PMCU Puguda',                        82,  84,  88, 56),
  ('2026-09', '24',      24,  'PMCU Urapola',                       64,  68,  70, 34),
  ('2026-09', '28',      28,  'Halpe Meerigama',                    75,  80,  82, 40),
  ('2026-09', '29',      29,  'PMCU Kochchikade',                  102, 104, 106, 50);
