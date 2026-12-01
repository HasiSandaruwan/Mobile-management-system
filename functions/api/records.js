// GET  /api/records?month=YYYY-MM   -> list records (optionally filtered to a month)
// POST /api/records                 -> create OR update the record for a day (upsert by day)
import { json, bad, cleanPayload } from './_shared.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const month = url.searchParams.get('month'); // YYYY-MM

  let stmt;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    stmt = env.DB
      .prepare('SELECT * FROM records WHERE day LIKE ?1 ORDER BY day ASC')
      .bind(`${month}-%`);
  } else {
    stmt = env.DB.prepare('SELECT * FROM records ORDER BY day ASC');
  }

  const { results } = await stmt.all();
  return json({ records: results ?? [] });
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return bad('Invalid JSON body.');
  }

  const data = cleanPayload(body);
  if (data.error) return bad(data.error);

  // Upsert by day: one record per date (matches the sheet: one row per day).
  await env.DB
    .prepare(
      `INSERT INTO records (day, status, officer, place, area)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(day) DO UPDATE SET
         status = excluded.status,
         officer = excluded.officer,
         place = excluded.place,
         area = excluded.area,
         updated_at = datetime('now')`
    )
    .bind(data.day, data.status, data.officer, data.place, data.area)
    .run();

  const row = await env.DB.prepare('SELECT * FROM records WHERE day = ?1').bind(data.day).first();
  return json({ record: row }, 201);
}
