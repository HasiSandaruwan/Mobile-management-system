// Shared helpers for the Pages Functions API.

export const STATUSES = ['Mobile', 'Hospital', 'Leave', 'Duty Leave', 'Short Leave'];
export const OFFICERS = ['Kalpani', 'Mathungan', 'Kalpani/Mathu'];

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

export const bad = (message, status = 400) => json({ error: message }, status);

// Validate & normalise an incoming record payload.
export function cleanPayload(body) {
  const day = String(body?.day ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: 'A valid date (YYYY-MM-DD) is required.' };

  const status = String(body?.status ?? '').trim();
  if (!STATUSES.includes(status)) return { error: `status must be one of: ${STATUSES.join(', ')}` };

  let officer = body?.officer == null ? null : String(body.officer).trim();
  if (officer === '') officer = null;
  if (officer && !OFFICERS.includes(officer)) return { error: `officer must be one of: ${OFFICERS.join(', ')}` };

  const place = body?.place == null ? null : String(body.place).trim() || null;
  const area = body?.area == null ? null : String(body.area).trim() || null;

  return { day, status, officer, place, area };
}
