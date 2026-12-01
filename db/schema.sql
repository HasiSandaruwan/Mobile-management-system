-- Mobile Management System — D1 (SQLite) schema
-- One row per date. Mirrors the Google Sheet columns:
--   date | status | officer | place | area

DROP TABLE IF EXISTS records;

CREATE TABLE records (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  day        TEXT NOT NULL UNIQUE,          -- YYYY-MM-DD (one entry per day)
  status     TEXT NOT NULL,                 -- Mobile | Hospital | Leave | Duty Leave | Short Leave
  officer    TEXT,                          -- Kalpani | Mathungan | Kalpani/Mathu
  place      TEXT,                          -- e.g. PMCU Kadawala Katana
  area       TEXT,                          -- short area note
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_records_day ON records (day);

-- Seed: November 2026 (from the current sheet) so the dashboard opens populated.
INSERT INTO records (day, status, officer, place, area) VALUES
  ('2026-11-01', 'Mobile',     'Kalpani',   'Panadura Sumangala Boys School', NULL),
  ('2026-11-02', 'Leave',      NULL,        NULL, NULL),
  ('2026-11-03', 'Hospital',   'Kalpani',   NULL, NULL),
  ('2026-11-04', 'Leave',      NULL,        NULL, NULL),
  ('2026-11-05', 'Mobile',     'Mathungan', 'Gampaha Pradeshiya Sabha', NULL),
  ('2026-11-06', 'Duty Leave', NULL,        NULL, NULL),
  ('2026-11-07', 'Hospital',   'Kalpani',   NULL, NULL),
  ('2026-11-08', 'Hospital',   'Kalpani',   NULL, NULL),
  ('2026-11-09', 'Mobile',     'Kalpani',   'PMCU Kadawala Katana', 'Kadawala Katana'),
  ('2026-11-10', 'Mobile',     'Mathungan', 'Divisional Hospital Biyagama', 'Biyagama'),
  ('2026-11-11', 'Leave',      NULL,        NULL, NULL),
  ('2026-11-12', 'Mobile',     'Kalpani',   'PMCU Malwathuhiripitiya', 'Malwathuhiripitiya'),
  ('2026-11-13', 'Mobile',     'Kalpani',   'Dodangoda Pradeshiya Sabha', NULL),
  ('2026-11-14', 'Mobile',     'Kalpani',   'CFC Pharmacy Navinna', NULL),
  ('2026-11-15', 'Hospital',   'Kalpani',   NULL, NULL),
  ('2026-11-16', 'Mobile',     'Kalpani',   'PMCU Badalgama', NULL),
  ('2026-11-17', 'Mobile',     'Mathungan', 'PMCU Madelgamuwa', NULL),
  ('2026-11-18', 'Leave',      NULL,        NULL, NULL),
  ('2026-11-19', 'Mobile',     'Kalpani',   'PMCU Handala', NULL);
