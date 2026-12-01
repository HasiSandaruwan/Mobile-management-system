// GET  /api/lab?month=YYYY-MM -> rows for the report + computed totals
// POST /api/lab               -> add a row
import { json, bad, cleanLab } from './_shared.js';

const withTotals = (rows) => {
  const list = rows.map((r) => ({ ...r, total: r.fbs + r.scho + r.scr }));
  const sum = (k) => list.reduce((a, r) => a + r[k], 0);
  return {
    rows: list,
    totals: {
      patients: sum('patients'),
      fbs: sum('fbs'),
      scho: sum('scho'),
      scr: sum('scr'),
      total: sum('total'),
    },
  };
};

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const month = url.searchParams.get('month');
  if (!month || !/^\d{4}-\d{2}$/.test(month)) return bad('A valid month (YYYY-MM) is required.');

  const [rowsQ, monthsQ, venuesQ, mobileQ] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM lab_tests WHERE month = ?1 ORDER BY sort_day ASC, id ASC').bind(month),
    env.DB.prepare('SELECT DISTINCT month FROM lab_tests ORDER BY month DESC'),
    env.DB.prepare(
      `SELECT venue, COUNT(*) AS uses FROM lab_tests
        GROUP BY venue ORDER BY uses DESC, venue ASC`
    ),
    // Mobile days from the daily tracker feed the report's date + venue
    env.DB.prepare(
      `SELECT day, place FROM records
        WHERE status = 'Mobile' AND place IS NOT NULL AND TRIM(place) <> ''
          AND day LIKE ?1
        ORDER BY day ASC`
    ).bind(`${month}-%`),
  ]);

  const rows = rowsQ.results ?? [];

  // Every day number already covered by a report row (handles '18,19,20').
  const covered = new Set();
  for (const r of rows) for (const n of String(r.days).split(',')) covered.add(Number(n));

  // Tracker mobile days still waiting for their test numbers.
  const pending = (mobileQ.results ?? [])
    .map((r) => ({ day: r.day, dayNum: Number(r.day.slice(8, 10)), venue: r.place }))
    .filter((r) => !covered.has(r.dayNum));

  return json({
    month,
    ...withTotals(rows),
    months: (monthsQ.results ?? []).map((r) => r.month),
    venues: venuesQ.results ?? [],
    pending,
  });
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return bad('Invalid JSON body.'); }

  const d = cleanLab(body);
  if (d.error) return bad(d.error);

  try {
    await env.DB
      .prepare(
        `INSERT INTO lab_tests (month, days, sort_day, venue, patients, fbs, scho, scr)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
      )
      .bind(d.month, d.days, d.sort_day, d.venue, d.patients, d.fbs, d.scho, d.scr)
      .run();
  } catch (e) {
    if (String(e).includes('UNIQUE')) return bad('That venue is already recorded for those days.', 409);
    throw e;
  }

  return json({ ok: true }, 201);
}
