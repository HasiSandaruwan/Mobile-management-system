// Gate every request behind the password, except what the login page needs.
import { verifyToken, getCookie } from './_auth.js';

// Pages serves /login.html at /login (it strips .html), so both must be open,
// otherwise the redirect below bounces forever.
const OPEN_PATHS = new Set(['/login', '/login.html', '/styles.css', '/api/login', '/favicon.ico']);

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  const password = env.APP_PASSWORD;
  if (!password) {
    return new Response(
      'APP_PASSWORD is not set.\n\nLocal: put APP_PASSWORD=yourpassword in the .dev.vars file.\nCloudflare: npx wrangler pages secret put APP_PASSWORD\n',
      { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }

  if (OPEN_PATHS.has(path)) return next();

  if (await verifyToken(password, getCookie(request, 'mms_session'))) return next();

  if (path.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'Not signed in.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return Response.redirect(new URL('/login', url).toString(), 302);
}
