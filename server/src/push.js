// Subbi's push server, its workings (src/index.js is the Worker, which exports nothing else: the runtime takes every export as a handler).
// A Cloudflare Worker that pings a phone at the times its page gave it, and does nothing else. It never sees a word of
// what's shown: the page works out what's coming as you leave (js/notify.js), keeps the words on the phone (js/notestore.js), and sends here
// only the phone's push address and the times. Each minute, a cron sends an empty push to every phone with a time come due, and the
// phone's service worker shows what's due from its own store.
//   POST /schedule {endpoint, times}: these times in place of any before · POST /cancel {endpoint}: none
// Stored, in D1: one row a time (endpoint, at), gone once it's sent, or once the push service says the phone's let the subscription go.
import { signingKey, vapidToken } from './vapid.js';

export const MAX_TIMES = 24, AHEAD = 48 * 3600e3, BEHIND = 5 * 60e3, MAX_BODY = 8192, MAX_ROWS = 50000, PER_RUN = 40, RETRY = 10 * 60e3, TTL = 3600;
// (the push services browsers use: Chrome and Android, Firefox, Safari, Edge)
const HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'], ENDS = ['.push.apple.com', '.notify.windows.com'];

export function okEndpoint(e) {
  if (typeof e !== 'string' || e.length > 1024) return false;
  let u; try { u = new URL(e); } catch (x) { return false; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password) return false;
  return HOSTS.includes(u.hostname) || ENDS.some(s => u.hostname.endsWith(s));
}

// (only the app's own pages may ask; a request with no Origin isn't from a page, and anything can claim one, so this keeps other sites out
// and nothing more)
function origin(req, env) {
  const o = req.headers.get('Origin'), allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = !o || allowed.includes(o);
  return { ok, headers: o && ok ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' } };
}
const reply = (status, headers, body) => new Response(body == null ? null : body, { status, headers });
async function readJson(req) {
  if ((+req.headers.get('Content-Length') || 0) > MAX_BODY) return null;
  const t = await req.text();
  if (t.length > MAX_BODY) return null;
  try { return JSON.parse(t); } catch (e) { return null; }
}

// (the times, rounded, in the next two days, the soonest 24, in place of any before)
export async function schedule(db, endpoint, times, now) {
  const ts = [...new Set(times.filter(Number.isFinite).map(Math.round))].filter(t => t >= now - BEHIND && t <= now + AHEAD).sort((a, b) => a - b).slice(0, MAX_TIMES);
  await db.batch([db.prepare('DELETE FROM pings WHERE endpoint = ?1').bind(endpoint),
    ...ts.map(t => db.prepare('INSERT INTO pings (endpoint, at) VALUES (?1, ?2)').bind(endpoint, t))]);
  return ts.length;
}
export const cancel = (db, endpoint) => db.prepare('DELETE FROM pings WHERE endpoint = ?1').bind(endpoint).run();

export async function handle(req, env, now) {
  const url = new URL(req.url), o = origin(req, env);
  if (req.method === 'OPTIONS') return reply(o.ok ? 204 : 403, o.headers);
  if (req.method === 'GET' && url.pathname === '/') return reply(200, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Subbi’s push server.');
  if (req.method !== 'POST') return reply(405, o.headers);
  if (!o.ok) return reply(403, o.headers);
  if (url.pathname !== '/schedule' && url.pathname !== '/cancel') return reply(404, o.headers);
  const b = await readJson(req);
  if (!b || !okEndpoint(b.endpoint)) return reply(400, o.headers);
  if (url.pathname === '/cancel') { await cancel(env.DB, b.endpoint); return reply(204, o.headers); }
  if (!Array.isArray(b.times) || b.times.length > MAX_TIMES) return reply(400, o.headers);
  // (full: something's filling it that isn't the app)
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM pings').first('n');
  if (n >= MAX_ROWS) return reply(503, o.headers);
  return reply(200, Object.assign({ 'Content-Type': 'application/json' }, o.headers), JSON.stringify({ times: await schedule(env.DB, b.endpoint, b.times, now) }));
}

// (one push, with nothing in it: 'sent', 'gone' (the phone's let the subscription go, or it was never ours), or 'later' (try again))
async function push(endpoint, env, key, tokens, now, send) {
  const aud = new URL(endpoint).origin;
  if (!tokens[aud]) tokens[aud] = vapidToken(key, aud, env.VAPID_SUBJECT, now);
  try {
    const res = await send(endpoint, { method: 'POST', headers: { TTL: String(TTL), Urgency: 'high', Authorization: `vapid t=${await tokens[aud]}, k=${env.VAPID_PUBLIC}` } });
    if (res.ok) return 'sent';
    return res.status === 429 || res.status >= 500 ? 'later' : 'gone';
  } catch (e) { return 'later'; }
}

// (each minute: every phone with a time come due, pinged once however many have, soonest first, forty at most; the times sent taken out,
// a phone that's gone taken out altogether, and one that couldn't be reached tried again for ten minutes)
export async function run(env, now, send = fetch) {
  const db = env.DB;
  const { results } = await db.prepare('SELECT endpoint FROM pings WHERE at <= ?1 GROUP BY endpoint ORDER BY MIN(at) LIMIT ?2').bind(now, PER_RUN).all();
  const out = { sent: 0, gone: 0, later: 0 };
  if (!results.length) return out;
  const key = await signingKey(env.VAPID_PUBLIC, env.VAPID_PRIVATE), tokens = {};
  const said = await Promise.all(results.map(r => push(r.endpoint, env, key, tokens, now, send)));
  await db.batch(results.map((r, i) => {
    out[said[i]]++;
    return said[i] === 'gone' ? db.prepare('DELETE FROM pings WHERE endpoint = ?1').bind(r.endpoint)
      : db.prepare('DELETE FROM pings WHERE endpoint = ?1 AND at <= ?2').bind(r.endpoint, said[i] === 'sent' ? now : now - RETRY);
  }));
  return out;
}
