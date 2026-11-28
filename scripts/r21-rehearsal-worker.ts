// Practice-only harness: real handlers/journal, isolated fixture categories and DO names.
// Never used by the production configuration. No test route exists in the shipped Worker.
import app from '../worker/routes';
import { DayRegistry as ActualDayRegistry } from '../worker/day-registry';
import { Registry as ActualRegistry } from '../worker/registry';
export { ImageCache } from '../worker/registry';
export class Registry extends ActualRegistry {
  constructor(ctx: any, env: any) {
    super(ctx, { ...env, NTFY_TOPIC: undefined });
  }
}
import { ensureSpecials } from '../worker/specials';
import { constantEqual } from '../worker/identity';
const ids = ['r21-ship-old-v2', 'r21-ship-new-v2'];
function scoped(env: any, id = env.R21_REHEARSAL_ID) {
  if (env.STAGING !== 'true' || !ids.includes(id)) throw Error('Practice fixture only');
  return {
    ...env,
    NTFY_TOPIC: undefined,
    DB: {
      prepare: (sql: string) => env.DB.prepare(sql.replaceAll("id='practice'", `id='${id}'`)),
      batch: (q: any) => env.DB.batch(q),
      exec: (q: string) => env.DB.exec(q),
    },
    DAY_REGISTRY: {
      idFromName: (name: string) => env.DAY_REGISTRY.idFromName(name === 'practice' ? id : name),
      get: (key: any) => env.DAY_REGISTRY.get(key),
    },
  };
}
export class DayRegistry extends ActualDayRegistry {
  private fixtureContext: any;
  constructor(ctx: any, env: any) {
    const id = ids.find((id) => env.DAY_REGISTRY.idFromName(id).toString() === ctx.id.toString());
    super(ctx, id ? scoped(env, id) : env);
    this.fixtureContext = ctx;
  }
  async stopRehearsal() {
    await this.fixtureContext.storage.deleteAlarm();
    for (const ws of this.fixtureContext.getWebSockets()) ws.close(1000, 'Rehearsal complete');
    return { ok: true };
  }
  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    return super.webSocketMessage(ws, message);
  }
  webSocketClose(ws: WebSocket, code: number) {
    return super.webSocketClose(ws, code);
  }
  async alarm() {
    return super.alarm();
  }
  async fetch(req: Request) {
    if (
      new URL(req.url).pathname === '/api/__r21/cleanup' &&
      this.env.STAGING === 'true' &&
      (await constantEqual(
        req.headers.get('authorization') || '',
        'Bearer ' + this.env.ADMIN_TOKEN,
      ))
    ) {
      return Response.json(await this.stopRehearsal());
    }
    return super.fetch(req);
  }
}
export default {
  async fetch(req: Request, env: any, ctx: any) {
    if (new URL(req.url).pathname.startsWith('/api/__r21/')) {
      if (
        env.STAGING !== 'true' ||
        req.method !== 'POST' ||
        !(await constantEqual(req.headers.get('authorization') || '', 'Bearer ' + env.ADMIN_TOKEN))
      )
        return new Response('Not found', { status: 404 });
      if (new URL(req.url).pathname === '/api/__r21/status')
        return Response.json({ id: env.R21_REHEARSAL_ID, build: env.R21_REHEARSAL_BUILD });
      if (new URL(req.url).pathname === '/api/__r21/commit') {
        const c = await env.DB.prepare('SELECT * FROM categories WHERE id=?')
          .bind(env.R21_REHEARSAL_ID)
          .first();
        let s: any;
        try {
          s = await ensureSpecials(env, c);
        } catch (e) {
          return Response.json({ error: String(e) }, { status: 500 });
        }
        return Response.json({
          commitment: s.commitment,
          committedAt: s.committed_at,
          count: JSON.parse(s.golden_json).length,
          bonus: s.policy_json ? JSON.parse(s.policy_json).bonus : 100,
          policyDigest: s.policy_digest || null,
        });
      }
      if (new URL(req.url).pathname === '/api/__r21/cleanup') {
        try {
          for (const id of ids) {
            await env.DAY_REGISTRY.get(env.DAY_REGISTRY.idFromName(id)).stopRehearsal();
          }
        } catch (e) {
          return Response.json({ error: String(e) }, { status: 500 });
        }
        return Response.json({ ok: true });
      }
      return new Response('Not found', { status: 404 });
    }
    return app.fetch(req, scoped(env), ctx);
  },
  // Rehearsal does not run calendar jobs or notification automation.
};
