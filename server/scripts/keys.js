// A new VAPID key pair for Subbi's push server: node scripts/keys.js
// The public key goes in wrangler.toml (VAPID_PUBLIC) and in the app (js/notify.js, Notify.PUSH.key). The private key goes only into the
// Worker's secret (npx wrangler secret put VAPID_PRIVATE): don't commit it or keep it anywhere else. A new pair means every phone turns
// notifications on again, so make one once.
import { newKeys } from '../src/vapid.js';

const k = await newKeys();
console.log(`VAPID_PUBLIC (wrangler.toml, and Notify.PUSH.key in js/notify.js):\n${k.publicKey}\n`);
console.log(`VAPID_PRIVATE (only for: npx wrangler secret put VAPID_PRIVATE):\n${k.privateKey}`);
