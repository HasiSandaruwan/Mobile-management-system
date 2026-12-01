-- November 2026 lab report, transcribed from the handwritten notebook page
-- and corrected by Hasitha (rows 01, 05/06, 19, 22, 25).
-- Safe to re-run: duplicates are ignored by the unique index.

INSERT OR IGNORE INTO lab_tests (month, days, sort_day, venue, patients, fbs, scho, scr) VALUES
  ('2026-11', '1',   1, 'Sumangala College Panadura',     78,  80,  80,  89),
  ('2026-11', '5',   5, 'Gampaha Pradeshiya Sabha',       68,  70,  70,  70),
  ('2026-11', '6',   6, 'Gampaha Pradeshiya Sabha',       70,  72,  74,  74),
  ('2026-11', '9',   9, 'Kadawala Katana',                74,  76,  80,  52),
  ('2026-11', '10', 10, 'Biyagama Hospital',              82,  84,  86,  60),
  ('2026-11', '12', 12, 'Malwathuhiripitiya',             72,  74,  76,  46),
  ('2026-11', '13', 13, 'Dodangoda Pradeshiya Sabha',     64,  70,  72,  75),
  ('2026-11', '14', 14, 'CFC Pharmacy Navinna',           72,  80,  82,  60),
  ('2026-11', '16', 16, 'PMCU Badalgama',                 96,  98, 102,  62),
  ('2026-11', '17', 17, 'Madelgamuwa',                    92,  94, 100,  48),
  ('2026-11', '19', 19, 'Handala',                       116, 118, 120,  40),
  ('2026-11', '20', 20, 'Dipo - Aluthgama',               90,  95,  96,  74),
  ('2026-11', '21', 21, 'Polgasowita Temple',             75,  80,  84,  16),
  ('2026-11', '22', 22, 'Bellanwila',                    173, 175, 180, 180),
  ('2026-11', '23', 23, 'Mandawela',                     138, 140, 144,  78),
  ('2026-11', '24', 24, 'Ja-Ela',                        170, 172, 178,  52),
  ('2026-11', '25', 25, 'Urban Council Boralasgamuwa',    69,  73,  75,  78),
  ('2026-11', '26', 26, 'Doonagaha',                      58,  60,  62,  64),
  ('2026-11', '27', 27, 'Paliyawatta',                    55,  60,  62,  62),
  ('2026-11', '28', 28, 'Thaldiyawatta',                  52,  54,  56,  56),
  ('2026-11', '29', 29, 'Kerawalapitiya Vidyalok M.V',   232, 240, 240,  62);
