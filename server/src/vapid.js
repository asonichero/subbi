// Subbi's push server: VAPID (RFC 8292), the push service's check that a ping comes from the server the phone subscribed with. A short
// ES256 token, signed with WebCrypto (as in Workers, so in Node too), for each push service's origin.
const enc = new TextEncoder();
export const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

// (the key to sign with, from the public key, uncompressed and base64url, and the private scalar, base64url)
export async function signingKey(pub, d) {
  const p = unb64u(pub || '');
  if (p.length !== 65 || p[0] !== 4) throw new Error('VAPID_PUBLIC should be an uncompressed P-256 public key, base64url');
  if (!d) throw new Error('VAPID_PRIVATE is not set');
  return crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64u(p.slice(1, 33)), y: b64u(p.slice(33)), d },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}

// (good for twelve hours: the spec allows a day, and some push services are stricter)
export async function vapidToken(key, aud, sub, now) {
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return head + '.' + body + '.' + b64u(sig);
}

// (a new pair: the public key for the app and the server, the private one for the server's secret alone)
export async function newKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publicKey: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), privateKey: (await crypto.subtle.exportKey('jwk', k.privateKey)).d };
}
