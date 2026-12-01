// PUT    /api/lab/:id -> update a report row
// DELETE /api/lab/:id -> delete a report row
import { json, bad, cleanLab } from '../_shared.js';

export async function onRequestPut({ request, env, params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return bad('Invalid id.');

  let body;
  try { body = await request.json(); } catch { return bad('Invalid JSON body.'); }

  const d = cleanLab(body);
  if (d.error) return bad(d.error);

  const existing = await env.DB.prepare('SELECT id FROM lab_tests WHERE id = ?1').bind(id).first();
  if (!existing) return bad('Row not found.', 404);

  try {
    await env.DB
      .prepare(
        `UPDATE lab_tests
            SET month = ?1, days = ?2, sort_day = ?3, venue = ?4,
                patients = ?5, fbs = ?6, scho = ?7, scr = ?8, updated_at = datetime('now')
          WHERE id = ?9`
      )
      .bind(d.month, d.days, d.sort_day, d.venue, d.patients, d.fbs, d.scho, d.scr, id)
      .run();
  } catch (e) {
    if (String(e).includes('UNIQUE')) return bad('That venue is already recorded for those days.', 409);
    throw e;
  }

  return json({ ok: true });
}

export async function onRequestDelete({ env, params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return bad('Invalid id.');
  await env.DB.prepare('DELETE FROM lab_tests WHERE id = ?1').bind(id).run();
  return json({ ok: true });
}
