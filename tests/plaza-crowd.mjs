// A crowd of simulated phones against a running Auraverse server (local only):
//   cd cloud && npx wrangler dev -c plaza.wrangler.toml --var PLAZA_DEV:1 --port 8791
//   node tests/plaza-crowd.mjs ws://127.0.0.1:8791 [phones=60]
// Checks: everyone gets in (a full room sends the next ones to room 2), walking reaches the others, gifts arrive at both ends,
// a bloom happens, the wrong origin is refused, a bad first message is refused, leaving is seen. Prints ALL PASSED.
import assert from 'node:assert/strict';
const base = process.argv[2] || 'ws://127.0.0.1:8791', N = +(process.argv[3] || 60), ORIGIN = 'http://localhost:8080';
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

function phone(i, room = 1, look = null) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${base}/plaza?room=${room}`, { headers: { Origin: ORIGIN } });
    const P = { i, ws, room, inbox: [], me: null, people: new Map() };
    const lk = look || { stem: STEMS[i % 10], month: STEMS[(i * 3) % 10], year: STEMS[(i * 7) % 10], useful: STEMS[(i + 4) % 10], has: [1, i % 2, 1, 0, i % 3 ? 1 : 0], name: 'P' + i };
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', look: lk }));
    ws.onmessage = ev => { const m = JSON.parse(ev.data); P.inbox.push(m);
      if (m.t === 'hi') { P.me = m.you; for (const q of m.people) P.people.set(q.id, q); resolve(P); }
      else if (m.t === 'full') { ws.close(); resolve(phone(i, room + 1, lk)); }
      else if (m.t === 'in') P.people.set(m.p.id, m.p); else if (m.t === 'out') P.people.delete(m.id); };
    ws.onerror = e => reject(new Error('socket ' + i + ' ' + (e.message || 'error')));
    setTimeout(() => reject(new Error('timeout ' + i)), 15000);
  });
}

// 1. a wrong origin and a bad first message are refused
{ const ws = new WebSocket(`${base}/plaza?room=1`, { headers: { Origin: 'https://evil.example' } }); const opened = await new Promise(res => { ws.onopen = () => res(true); ws.onerror = () => res(false); setTimeout(() => res('hang'), 5000); }); assert.equal(opened, false, 'another site is refused'); }
{ const h = await fetch(base.replace('ws', 'http') + '/health').then(r => r.json()); assert.equal(h.ok, true); }
{ const ws = new WebSocket(`${base}/plaza?room=3`, { headers: { Origin: ORIGIN } }); const got = await new Promise(res => { ws.onopen = () => ws.send(JSON.stringify({ t: 'join', look: { stem: 'zz' } })); ws.onmessage = ev => res(JSON.parse(ev.data)); setTimeout(() => res(null), 5000); }); assert.equal(got && got.t, 'no'); ws.close(); }

// 2. a crowd joins at once
const t0 = Date.now(); const phones = await Promise.all(Array.from({ length: N }, (_, i) => phone(i)));
const rooms = new Map(); for (const p of phones) rooms.set(p.room, (rooms.get(p.room) || 0) + 1);
console.log(`  ${N} phones in ${Date.now() - t0} ms, rooms:`, Object.fromEntries(rooms));
assert.ok((rooms.get(1) || 0) <= 40); if (N > 40) assert.ok(rooms.get(2) > 0);
await sleep(400);
const r1 = phones.filter(p => p.room === 1); assert.ok(r1[0].people.size >= r1.length, 'everyone in room 1 sees everyone (others may already be there)');

// 3. walk two people together and give; both ends hear it
const [a, b] = r1; const B = a.people.get(b.me.id);
a.ws.send(JSON.stringify({ t: 'go', x: b.me.x + 40, y: b.me.y }));
await sleep(2500);
a.ws.send(JSON.stringify({ t: 'give', to: b.me.id })); await sleep(400);
const mine = m => m.t === 'gift' && m.from === a.me.id && m.to === b.me.id, ga = a.inbox.find(mine), gb = b.inbox.find(mine);   // (bots may be giving too)
assert.ok(ga && gb, 'the gift reaches both phones'); assert.equal(gb.from, a.me.id); assert.ok(gb.gain > 0);
console.log(`  gift: ${ga.skill} (${ga.kind}) +${ga.gain}`);
// a second gift at once is refused, politely
a.ws.send(JSON.stringify({ t: 'give', to: b.me.id })); await sleep(300); assert.ok(a.inbox.some(m => m.t === 'cant'));

// 4. a bloom: everyone in room 1 walks to b and gives
for (const p of r1.slice(1)) if (p !== b) p.ws.send(JSON.stringify({ t: 'go', x: b.me.x + (p.i % 5) * 10, y: b.me.y + 20 }));
await sleep(6000);
for (const p of r1) if (p !== b && p !== a) p.ws.send(JSON.stringify({ t: 'give', to: b.me.id }));
await sleep(800);
assert.ok(b.inbox.some(m => m.t === 'bloom' && m.id === b.me.id), 'b blooms');
console.log('  bloom ok');

// 5. leaving is seen
const leaver = r1[r1.length - 1]; leaver.ws.close(); await sleep(500);
assert.ok(!a.people.has(leaver.me.id), 'the others see them go');

// 6. nothing a phone receives ever carries more than the look
for (const m of a.inbox) { const ps = m.t === 'hi' ? m.people : m.t === 'in' ? [m.p] : []; for (const q of ps) for (const k of Object.keys(q)) assert.ok(['npc', 'id', 'stem', 'month', 'year', 'useful', 'strong', 'has', 'name', 'x', 'y', 'tx', 'ty', 'glow'].includes(k), k); }
const bytes = a.inbox.reduce((s, m) => s + JSON.stringify(m).length, 0);
console.log(`  phone a received ${a.inbox.length} messages, ${(bytes / 1024).toFixed(1)} KB`);
for (const p of phones) try { p.ws.close(); } catch (_) {}
console.log('ALL PASSED'); process.exit(0);
