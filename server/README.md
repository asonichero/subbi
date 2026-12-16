# Subbi's push server

A Cloudflare Worker that pings a phone at the times the app gave it, and does nothing else. It never sees a word of what's shown. When you leave the app, it works out the next day's notifications (`js/notify.js`) and keeps their words on the phone (`js/notestore.js`). It sends here only:
- the phone's push address;
- the times to ping it.

It runs at `https://subbi-push.subbi-app.workers.dev`, and the app's `js/notify.js` points there.

Each minute a cron sends an empty push to every phone that has a time come due. The phone's service worker then shows what's due from its own store. Coming back to the app cancels the rest.

| File | What it is |
|---|---|
| `src/index.js` | The Worker: requests go to `handle`, and the cron goes to `run`. It exports nothing else, because the runtime takes every export as a handler. |
| `src/push.js` | The workings:<br>• `POST /schedule {endpoint, times}` replaces any times before, keeping those in the next two days, 24 at most;<br>• `POST /cancel {endpoint}` removes them all;<br>• the minute's pings: one per phone however many times came due, 40 a run at most, soonest first. |
| `src/vapid.js` | VAPID: the signed token that proves to the push service that a ping comes from the server the phone subscribed with. |
| `schema.sql` | One table, `pings (endpoint, at)`. A row goes once it's sent. A phone that has let its subscription go loses all its rows; one that can't be reached is tried again for ten minutes. |
| `scripts/keys.js` | Makes a VAPID key pair (`npm run keys`). |

It only accepts:
- push addresses at the push services browsers use: Chrome and Android, Firefox, Safari, Edge;
- requests from the app's own origins (`ALLOWED_ORIGINS`), or with no Origin at all.

A schedule is refused if:
- the body is over 8 KB;
- it has more than 24 times;
- the table already holds 50,000 rows.

The tests are `tests/push.test.js` in the app's `npm test`. They use Node's SQLite in place of D1, and a push service that records what it's sent.

## Setting it up

You need a Cloudflare account. The free plan is enough: a ping a minute is well inside its limits for Workers, cron triggers and D1. Run all of this from `server/`.

1. Sign in:
   ```bash
   npx wrangler@4 login
   ```
2. Make the database:
   ```bash
   npx wrangler@4 d1 create subbi-push
   ```
   Put the `database_id` it prints into `wrangler.toml`, then make the table:
   ```bash
   npx wrangler@4 d1 execute subbi-push --remote --file schema.sql
   ```
3. Make the keys, once only: a new pair means every phone has to turn notifications on again.
   ```bash
   npm run keys
   ```
   Put `VAPID_PUBLIC` into `wrangler.toml`. Keep the private key for step 5 and nowhere else: don't commit it.
4. Check `ALLOWED_ORIGINS` and `VAPID_SUBJECT` in `wrangler.toml` against the app's address, then deploy:
   ```bash
   npx wrangler@4 deploy
   ```
   It prints the Worker's address, `https://subbi-push.<your-subdomain>.workers.dev`.
5. Give it the private key, pasting it when asked:
   ```bash
   npx wrangler@4 secret put VAPID_PRIVATE
   ```
6. In the app:
   - set `PUSH` in `js/notify.js` to `{ url: '<the Worker's address>', key: '<VAPID_PUBLIC>' }`;
   - bump `VERSION` in `sw.js`;
   - push.

   Notifications in the menu's Settings then lets you turn them on. On an iPhone or iPad, add Subbi to the Home Screen first and open it from there (iOS 16.4 or later).

To watch it work:
```bash
npx wrangler@4 tail
```
Each minute that sends anything logs `{"sent":…,"gone":…,"later":…}`.

## Trying it locally

1. Put a private key in `.dev.vars` as `VAPID_PRIVATE="…"`. It's ignored by git.
2. Make the local table:
   ```bash
   npx wrangler@4 d1 execute subbi-push --local --file schema.sql
   ```
3. Run it:
   ```bash
   npm run dev -- --var VAPID_PUBLIC:<the public key>
   ```
4. Fire the cron by hand:
   ```bash
   curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
   ```
