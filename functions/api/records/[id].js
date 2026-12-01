// PUT    /api/records/:id  -> update a record by id
// DELETE /api/records/:id  -> delete a record by id
import { json, bad, cleanPayload } from '../_shared.js';

export async function onRequestPut({ request, env, params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return bad('Invalid id.');

  let body;
  try {
    body = await request.json();
  } catch {
    return bad('Invalid JSON body.');
  }

  const data = cleanPayload(body);
  if (data.error) return bad(data.error);

  const existing = await env.DB.prepare('SELECT id FROM records WHERE id = ?1').bind(id).first();
  if (!existing) return bad('Record not found.', 404);

  await env.DB
    .prepare(
      `UPDATE records
         SET day = ?1, status = ?2, officer = ?3, place = ?4, area = ?5, updated_at = datetime('now')
       WHERE id = ?6`
    )
    .bind(data.day, data.status, data.officer, data.place, data.area, id)
    .run();

  const row = await env.DB.prepare('SELECT * FROM records WHERE id = ?1').bind(id).first();
  return json({ record: row });
}

export async function onRequestDelete({ env, params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) return bad('Invalid id.');

  await env.DB.prepare('DELETE FROM records WHERE id = ?1').bind(id).run();
  return json({ ok: true });
}
