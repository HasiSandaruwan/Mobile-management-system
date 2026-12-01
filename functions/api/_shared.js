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

// Validate & normalise a lab-report row payload.
export function cleanLab(body) {
  const month = String(body?.month ?? '').trim();
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: 'A valid month (YYYY-MM) is required.' };

  // Accepts '1' or '18,19,20' (spaces tolerated).
  const rawDays = String(body?.days ?? '').trim();
  const nums = rawDays.match(/\d+/g);
  if (!nums || !nums.length) return { error: 'Day is required, e.g. 1 or 18,19,20' };
  for (const n of nums) {
    const v = Number(n);
    if (v < 1 || v > 31) return { error: `Day ${n} is not between 1 and 31.` };
  }
  const days = nums.join(',');
  const sort_day = Number(nums[0]);

  const venue = String(body?.venue ?? '').trim();
  if (!venue) return { error: 'Venue is required.' };

  const num = (v) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
  };
  const patients = num(body?.patients);
  const fbs = num(body?.fbs);
  const scho = num(body?.scho);
  const scr = num(body?.scr);
  if ([patients, fbs, scho, scr].some((v) => v === null))
    return { error: 'Counts must be whole numbers of 0 or more.' };

  return { month, days, sort_day, venue, patients, fbs, scho, scr };
}
