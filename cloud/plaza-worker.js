// 氣色 — the Auraverse's server: a small Cloudflare Worker with one Durable Object per room (docs/AURAVERSE.md).
// It is a separate Worker from the record service (cloud/worker.js): a separate name, no R2, no token, nothing stored.
// Deploy only when Hayeon says so: `cd cloud && npx wrangler deploy -c plaza.wrangler.toml`. Local: `npx wrangler dev -c plaza.wrangler.toml`.
//
//   GET /plaza?room=N   → WebSocket into room N (1…ROOMS). The first message must be { t: 'join', look }.
//                         A full room answers { t: 'full' }; the phone tries the next one.
//   GET /health         → { ok: true }
// Only the page's own origin(s) may open a socket (QI_ORIGIN, plus localhost while testing). No request is logged.
import { PlazaRoom, CFG } from './plaza-lib.js';

const ROOMS = 12, TICK = .1;

function allowed(req, env) {
  const o = req.headers.get('Origin') || '';
  const list = String(env.QI_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  if (list.includes(o)) return true;
  return env.PLAZA_DEV === '1' && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/health') return Response.json({ ok: true, rooms: ROOMS, cap: CFG.cap });
    if (u.pathname !== '/plaza') return new Response('not found', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    if (!allowed(req, env)) return new Response('forbidden', { status: 403 });
    const n = Math.max(1, Math.min(ROOMS, parseInt(u.searchParams.get('room') || '1', 10) || 1));
    const stub = env.PLAZA.get(env.PLAZA.idFromName('room-' + n));
    return stub.fetch(req);
  },
};

export class Plaza {
  constructor(state) { this.state = state; this.room = new PlazaRoom(Date.now() % 100000 + 1); this.socks = new Map(); this.timer = null; this.t0 = Date.now(); this.n = 0; }
  now() { return (Date.now() - this.t0) / 1000; }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept(); const id = 'p' + (++this.n).toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    let joined = false;
    server.addEventListener('message', ev => {
      let m; try { if (typeof ev.data !== 'string' || ev.data.length > 600) return; m = JSON.parse(ev.data); } catch (_) { return; }
      if (!joined) { if (m && m.t === 'join') { const out = this.room.join(id, m.look, this.now()); if (this.room.people.has(id)) { joined = true; this.socks.set(id, server); this.start(); } else { this.sendTo(server, out); try { server.close(1000, 'full'); } catch (_) {} return; } this.send(out); } return; }
      this.send(this.room.handle(id, m, this.now()));
    });
    const gone = () => { if (!this.socks.has(id)) return; this.socks.delete(id); this.send(this.room.leave(id)); if (!this.socks.size) this.stop(); };
    server.addEventListener('close', gone); server.addEventListener('error', gone);
    return new Response(null, { status: 101, webSocket: client });
  }
  start() { if (this.timer) return; this.last = this.now(); this.timer = setInterval(() => { const now = this.now(), out = this.room.tick(now - this.last, now); this.last = now; this.send(out);
    for (const [id, ws] of this.socks) if (!this.room.people.has(id)) { this.socks.delete(id); try { ws.close(1000, 'idle'); } catch (_) {} } if (!this.socks.size) this.stop(); }, TICK * 1000); }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  sendTo(ws, out) { for (const o of out) try { ws.send(JSON.stringify(o.msg)); } catch (_) {} }
  send(out) {
    for (const { to, msg } of out) {
      const s = JSON.stringify(msg);
      if (to === '*') { for (const ws of this.socks.values()) try { ws.send(s); } catch (_) {} }
      else if (to.startsWith('*-')) { const skip = to.slice(2); for (const [id, ws] of this.socks) if (id !== skip) try { ws.send(s); } catch (_) {} }
      else { const ws = this.socks.get(to); if (ws) try { ws.send(s); } catch (_) {} }
    }
  }
}
