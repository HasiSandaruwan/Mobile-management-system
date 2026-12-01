// GET /api/places -> distinct places already used, most-used first,
// each with the area note last recorded for it (for auto-fill).
import { json } from './_shared.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB
    .prepare(
      `SELECT r.place AS place,
              COUNT(*) AS uses,
              (SELECT r2.area FROM records r2
                WHERE r2.place = r.place AND r2.area IS NOT NULL AND TRIM(r2.area) <> ''
                ORDER BY r2.day DESC LIMIT 1) AS area
         FROM records r
        WHERE r.place IS NOT NULL AND TRIM(r.place) <> ''
        GROUP BY r.place
        ORDER BY uses DESC, r.place ASC`
    )
    .all();

  return json({ places: results ?? [] });
}
