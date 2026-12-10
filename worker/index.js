const MAX_BODY = 16_384;
const TIMEOUT_MS = 12_000;
const WINDOW_MS = 60_000;
const MAX_POSTS = 8;
const recent = new Map(); // Protección básica por instancia; no sustituye un límite global.

function reply(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
function error(code, message, status) { return reply({ ok: false, error: { code, message } }, status); }
function limit(ip, now = Date.now()) {
  const key = ip || 'unknown';
  const entries = (recent.get(key) || []).filter(time => now - time < WINDOW_MS);
  if (entries.length >= MAX_POSTS) return false;
  entries.push(now);
  recent.set(key, entries);
  if (recent.size > 500) for (const [name, times] of recent) if (times.every(time => now - time >= WINDOW_MS)) recent.delete(name);
  return true;
}
function configured(env) {
  return typeof env.API_SECRET === 'string' && env.API_SECRET.length >= 32 &&
    /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(env.APPS_SCRIPT_URL || '');
}
function redirectTarget(location, origin) {
  if (!location) return null;
  const url = new URL(location, origin);
  return url.protocol === 'https:' && (url.hostname === 'script.googleusercontent.com' || url.hostname.endsWith('.googleusercontent.com')) ? url : null;
}
async function upstream(env, body) {
  if (!configured(env)) return error('SERVICE_ERROR', 'Servicio no configurado.', 503);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let response = await fetch(env.APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, secret: env.API_SECRET }), redirect: 'manual', signal: controller.signal });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const target = redirectTarget(response.headers.get('Location'), env.APPS_SCRIPT_URL);
      if (!target) return error('SERVICE_ERROR', 'Respuesta no válida del servicio.', 502);
      // ContentService redirige el resultado JSON. Nunca reenviar cuerpo ni secreto.
      response = await fetch(target, { method: 'GET', redirect: 'manual', signal: controller.signal });
    }
    if (!response.ok || [301, 302, 303, 307, 308].includes(response.status)) return error('SERVICE_ERROR', 'No se pudo consultar el servicio.', 502);
    const text = await response.text();
    if (text.length > 200_000) return error('SERVICE_ERROR', 'Respuesta no válida del servicio.', 502);
    let result;
    try { result = JSON.parse(text); } catch { return error('SERVICE_ERROR', 'Respuesta no válida del servicio.', 502); }
    if (result?.ok === true && result.data && typeof result.data === 'object') return reply(result);
    const code = result?.error?.code;
    const mapping = { VALIDATION_ERROR: 400, SLOT_UNAVAILABLE: 409, BUSY: 503, STORAGE_ERROR: 503, NETWORK_ERROR: 502, SERVICE_ERROR: 502 };
    if (code in mapping) return error(code, typeof result.error.message === 'string' ? result.error.message.slice(0, 180) : 'No se pudo completar la operación.', mapping[code]);
    return error('SERVICE_ERROR', 'No se pudo completar la operación.', 502);
  } catch {
    return error('NETWORK_ERROR', 'No se pudo confirmar la operación. Reintenta para comprobar el resultado.', 502);
  } finally { clearTimeout(timeout); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/availability') {
      if (request.method !== 'GET') return error('METHOD_NOT_ALLOWED', 'Método no permitido.', 405);
      const month = url.searchParams.get('month');
      const timeZone = url.searchParams.get('timeZone');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '') || timeZone !== 'America/Lima') return error('VALIDATION_ERROR', 'Mes o zona horaria no válidos.', 400);
      return upstream(env, { operation: 'availability', month, timeZone });
    }
    if (url.pathname === '/api/bookings') {
      if (request.method !== 'POST') return error('METHOD_NOT_ALLOWED', 'Método no permitido.', 405);
      if (request.headers.get('Origin') !== url.origin) return error('INVALID_REQUEST', 'Solicitud no permitida.', 403);
      if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return error('INVALID_REQUEST', 'Se requiere JSON.', 415);
      if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) return error('INVALID_REQUEST', 'Solicitud demasiado grande.', 413);
      if (!limit(request.headers.get('CF-Connecting-IP'))) return error('RATE_LIMITED', 'Espera un momento antes de reintentar.', 429);
      let payload;
      try {
        const text = await request.text();
        if (new TextEncoder().encode(text).byteLength > MAX_BODY) return error('INVALID_REQUEST', 'Solicitud demasiado grande.', 413);
        payload = JSON.parse(text);
      } catch { return error('INVALID_REQUEST', 'Solicitud JSON inválida.', 400); }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return error('INVALID_REQUEST', 'Solicitud inválida.', 400);
      return upstream(env, { operation: 'booking', payload });
    }
    if (url.pathname.startsWith('/api/')) return error('NOT_FOUND', 'Ruta no encontrada.', 404);
    return env.ASSETS.fetch(request);
  },
};

export { limit, redirectTarget, configured };
