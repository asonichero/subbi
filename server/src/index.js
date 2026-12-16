// Subbi's push server, the Worker: requests to src/push.js's handle, and each minute's cron to its run.
import { handle, run } from './push.js';

export default {
  fetch: (req, env) => handle(req, env, Date.now()),
  scheduled: (ev, env, ctx) => { ctx.waitUntil(run(env, Date.now()).then(o => { if (o.sent || o.gone || o.later) console.log(JSON.stringify(o)); })); }
};
