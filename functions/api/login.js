// POST   /api/login -> check the password, start a session
// DELETE /api/login -> sign out
import { makeToken, safeEqual, sessionCookie } from '../_auth.js';

const reply = (body, status, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return reply({ error: 'Invalid request.' }, 400); }

  const given = String(body?.password ?? '');
  const real = String(env.APP_PASSWORD ?? '');
  if (!real) return reply({ error: 'Server has no password configured.' }, 500);

  if (!safeEqual(given, real)) return reply({ error: 'Wrong password.' }, 401);

  const token = await makeToken(real);
  return reply({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, token) });
}

export async function onRequestDelete({ request }) {
  return reply({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, '') });
}
