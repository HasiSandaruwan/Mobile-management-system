// GET /api/summary?month=YYYY-MM -> monthly summary metrics (mirrors the sheet's summary panel)
import { json } from './_shared.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const month = url.searchParams.get('month');
  const pattern = month && /^\d{4}-\d{2}$/.test(month) ? `${month}-%` : '%';

  const { results } = await env.DB
    .prepare('SELECT status, officer FROM records WHERE day LIKE ?1')
    .bind(pattern)
    .all();

  const rows = results ?? [];
  const has = (o, name) => (o || '').includes(name);

  const summary = {
    mobileTotal:     rows.filter((r) => r.status === 'Mobile').length,
    kalpaniMobile:   rows.filter((r) => r.status === 'Mobile' && has(r.officer, 'Kalpani')).length,
    mathunganMobile: rows.filter((r) => r.status === 'Mobile' && has(r.officer, 'Mathungan')).length,
    bothMobile:      rows.filter((r) => r.status === 'Mobile' && r.officer === 'Kalpani/Mathu').length,
    hospital:        rows.filter((r) => r.status === 'Hospital').length,
    leave:           rows.filter((r) => r.status === 'Leave').length,
    dutyLeave:       rows.filter((r) => r.status === 'Duty Leave').length,
    shortLeave:      rows.filter((r) => r.status === 'Short Leave').length,
    totalEntries:    rows.length,
  };

  return json({ month: month || null, summary });
}
