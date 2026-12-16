// Subbi's push server (server/src/push.js): what it takes, what it keeps, and the pings it sends, against SQLite standing in for D1 and a push
// service that records what it's sent.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nodeCrypto = require('node:crypto');
// (node:sqlite says it's experimental each time; it's only standing in for D1 here)
const warn = process.emitWarning;
process.emitWarning = (w, ...a) => (/SQLite/.test(String(w)) ? undefined : warn.call(process, w, ...a));
const { DatabaseSync } = require('node:sqlite');

// (D1's shape: prepare(sql).bind(...).run() / .all() / .first(col), and batch() in one transaction)
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(path.join(__dirname, '..', 'server', 'schema.sql'), 'utf8'));
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    run: async () => db.prepare(sql).run(...args),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async col => { const r = db.prepare(sql).get(...args); return r == null ? null : col ? r[col] : r; }
  });
  return {
    raw: db,
    prepare: sql => stmt(sql),
    batch: async list => { db.exec('BEGIN'); try { const out = list.map(s => db.prepare(s.sql).run(...s.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } }
  };
}
const rows = db => db.raw.prepare('SELECT endpoint, at FROM pings ORDER BY at').all().map(r => [r.endpoint, r.at]);

let S, V;
const NOW = Date.UTC(2026, 11, 16, 12, 0), MIN = 60000;
const FCM = 'https://fcm.googleapis.com/fcm/send/abc123', MOZ = 'https://updates.push.services.mozilla.com/wpush/v2/xyz', APPLE = 'https://web.push.apple.com/QWERTY';
let ENV;
test.before(async () => {
  S = await import('../server/src/push.js');
  V = await import('../server/src/vapid.js');
  const k = await V.newKeys();
  ENV = { ALLOWED_ORIGINS: 'https://asonichero.github.io, http://localhost:8124', VAPID_PUBLIC: k.publicKey, VAPID_PRIVATE: k.privateKey, VAPID_SUBJECT: 'https://asonichero.github.io/subbi/' };
});
const env = () => Object.assign({ DB: fakeD1() }, ENV);
const post = (where, body, origin = 'https://asonichero.github.io') => new Request('https://push.example.workers.dev' + where,
  { method: 'POST', headers: Object.assign({ 'Content-Type': 'text/plain' }, origin ? { Origin: origin } : {}), body: typeof body === 'string' ? body : JSON.stringify(body) });

test('only the push services browsers use, over https, are taken as a phone’s address', () => {
  for (const e of [FCM, MOZ, APPLE, 'https://api.push.apple.com/x', 'https://wns2-db5p.notify.windows.com/w/?token=abc']) assert.ok(S.okEndpoint(e), e);
  for (const e of ['http://fcm.googleapis.com/fcm/send/a', 'https://fcm.googleapis.com.evil.example/x', 'https://evil.example/fcm.googleapis.com', 'https://fcm.googleapis.com:8443/x',
    'https://user@fcm.googleapis.com/x', 'https://push.apple.com.evil.example/x', 'notaurl', '', null, 42, 'https://fcm.googleapis.com/' + 'a'.repeat(1100)]) assert.equal(S.okEndpoint(e), false, String(e));
});

test('a schedule replaces the one before, kept to the next two days and the soonest 24; a cancel takes them all', async () => {
  const E = env();
  let r = await S.handle(post('/schedule', { endpoint: FCM, times: [NOW + 30 * MIN, NOW + 90 * MIN, NOW + 30 * MIN, NOW - 60 * MIN, NOW + 49 * 3600e3, 'x', NOW + 5 * MIN + 0.4] }), E, NOW);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://asonichero.github.io');
  assert.deepEqual(await r.json(), { times: 3 });
  assert.deepEqual(rows(E.DB), [[FCM, NOW + 5 * MIN], [FCM, NOW + 30 * MIN], [FCM, NOW + 90 * MIN]]);
  await S.handle(post('/schedule', { endpoint: MOZ, times: [NOW + 10 * MIN] }), E, NOW);
  r = await S.handle(post('/schedule', { endpoint: FCM, times: [NOW + 60 * MIN] }), E, NOW);
  assert.deepEqual(rows(E.DB), [[MOZ, NOW + 10 * MIN], [FCM, NOW + 60 * MIN]]);
  r = await S.handle(post('/cancel', { endpoint: FCM }), E, NOW);
  assert.equal(r.status, 204);
  assert.deepEqual(rows(E.DB), [[MOZ, NOW + 10 * MIN]]);
  // (an empty list is a cancel too)
  await S.handle(post('/schedule', { endpoint: MOZ, times: [] }), E, NOW);
  assert.deepEqual(rows(E.DB), []);
});

test('other sites, other addresses, too many times and too big a body are turned away', async () => {
  const E = env();
  const ok = { endpoint: FCM, times: [NOW + MIN] };
  assert.equal((await S.handle(post('/schedule', ok, 'https://evil.example'), E, NOW)).status, 403);
  assert.equal((await S.handle(post('/schedule', ok, 'http://localhost:8124'), E, NOW)).status, 200);
  assert.equal((await S.handle(post('/schedule', ok, null), E, NOW)).status, 200, 'no Origin: not from a page, so not another site’s');
  assert.equal((await S.handle(post('/schedule', { endpoint: 'https://evil.example/x', times: [NOW + MIN] }), E, NOW)).status, 400);
  assert.equal((await S.handle(post('/schedule', { endpoint: FCM, times: Array.from({ length: 25 }, (_, i) => NOW + i * MIN) }), E, NOW)).status, 400);
  assert.equal((await S.handle(post('/schedule', { endpoint: FCM, times: 'soon' }), E, NOW)).status, 400);
  assert.equal((await S.handle(post('/schedule', '{"endpoint":', ), E, NOW)).status, 400);
  assert.equal((await S.handle(post('/schedule', JSON.stringify({ endpoint: FCM, times: [], pad: 'x'.repeat(9000) })), E, NOW)).status, 400);
  assert.equal((await S.handle(post('/nope', ok), E, NOW)).status, 404);
  assert.equal((await S.handle(new Request('https://push.example.workers.dev/schedule'), E, NOW)).status, 405);
  assert.equal((await S.handle(new Request('https://push.example.workers.dev/'), E, NOW)).status, 200);
  const pre = await S.handle(new Request('https://push.example.workers.dev/schedule', { method: 'OPTIONS', headers: { Origin: 'https://asonichero.github.io' } }), E, NOW);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('Access-Control-Allow-Methods'), 'POST');
  assert.deepEqual(rows(E.DB), [[FCM, NOW + MIN]]);
});

test('each minute: one empty ping a phone with a time come due, signed, and the times sent taken out', async () => {
  const E = env(), sent = [];
  await S.handle(post('/schedule', { endpoint: FCM, times: [NOW + MIN, NOW + 2 * MIN, NOW + 60 * MIN] }), E, NOW);
  await S.handle(post('/schedule', { endpoint: APPLE, times: [NOW + 2 * MIN] }), E, NOW);
  const send = async (url, o) => { sent.push([url, o]); return new Response(null, { status: 201 }); };
  assert.deepEqual(await S.run(E, NOW, send), { sent: 0, gone: 0, later: 0 }, 'nothing due yet');
  assert.deepEqual(await S.run(E, NOW + 2 * MIN, send), { sent: 2, gone: 0, later: 0 });
  assert.deepEqual(sent.map(x => x[0]).sort(), [APPLE, FCM].sort(), 'one ping each, however many came due');
  assert.deepEqual(rows(E.DB), [[FCM, NOW + 60 * MIN]]);
  for (const [url, o] of sent) {
    assert.equal(o.method, 'POST');
    assert.equal(o.body, undefined, 'nothing in it');
    assert.equal(o.headers.TTL, '3600');
    assert.equal(o.headers.Urgency, 'high');
    const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(o.headers.Authorization);
    assert.ok(m, o.headers.Authorization);
    assert.equal(m[4], ENV.VAPID_PUBLIC);
    const claims = JSON.parse(Buffer.from(m[2], 'base64url'));
    assert.equal(claims.aud, new URL(url).origin);
    assert.equal(claims.sub, ENV.VAPID_SUBJECT);
    assert.equal(claims.exp, Math.floor((NOW + 2 * MIN) / 1000) + 12 * 3600);
    assert.deepEqual(JSON.parse(Buffer.from(m[1], 'base64url')), { typ: 'JWT', alg: 'ES256' });
    // (signed by the private key that goes with the public one the phone subscribed with)
    const pub = Buffer.from(ENV.VAPID_PUBLIC, 'base64url');
    const key = nodeCrypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
    assert.ok(nodeCrypto.verify('sha256', Buffer.from(m[1] + '.' + m[2]), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3], 'base64url')), 'the signature checks out');
  }
});

test('a phone that’s let its subscription go is forgotten; one that can’t be reached is tried again for ten minutes', async () => {
  const E = env();
  await S.handle(post('/schedule', { endpoint: FCM, times: [NOW + MIN, NOW + 60 * MIN] }), E, NOW);
  await S.handle(post('/schedule', { endpoint: MOZ, times: [NOW + MIN, NOW + 60 * MIN] }), E, NOW);
  const status = { [FCM]: 410, [MOZ]: 503 };
  const send = async url => new Response(null, { status: status[url] });
  assert.deepEqual(await S.run(E, NOW + MIN, send), { sent: 0, gone: 1, later: 1 });
  assert.deepEqual(rows(E.DB), [[MOZ, NOW + MIN], [MOZ, NOW + 60 * MIN]], 'the gone one, all of it; the other kept to try again');
  assert.deepEqual(await S.run(E, NOW + 5 * MIN, async () => { throw new Error('offline'); }), { sent: 0, gone: 0, later: 1 });
  assert.equal(rows(E.DB).length, 2);
  await S.run(E, NOW + 12 * MIN, send);
  assert.deepEqual(rows(E.DB), [[MOZ, NOW + 60 * MIN]], 'given up on after ten minutes');
});

test('the keys script’s pair signs, and a bad public key is said so', async () => {
  const k = await V.newKeys();
  assert.equal(Buffer.from(k.publicKey, 'base64url').length, 65);
  assert.equal(Buffer.from(k.privateKey, 'base64url').length, 32);
  await V.signingKey(k.publicKey, k.privateKey);
  await assert.rejects(V.signingKey('abc', k.privateKey), /uncompressed P-256/);
  await assert.rejects(V.signingKey(k.publicKey, ''), /VAPID_PRIVATE/);
});
