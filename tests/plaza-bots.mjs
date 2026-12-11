// Simulated visitors who wander the Auraverse and give gifts now and then: to see the garden alive while testing (local only).
//   node tests/plaza-bots.mjs ws://127.0.0.1:8791 [count=8] [seconds=600]
const base = process.argv[2] || 'ws://127.0.0.1:8791', N = +(process.argv[3] || 8), SEC = +(process.argv[4] || 600);
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'], NAMES = ['Mina', 'Jun', 'Ari', 'Sol', 'Hana', 'Ken', 'Yuki', 'Lou', 'Bora', 'Tae', 'Iris', 'Min'];
const r = n => Math.floor(Math.random() * n);
const LINES = ['hi everyone', 'who is water here?', '안녕하세요!', '저 불이에요 🔥', 'the Pond is lovely', 'give me some rest please', '같이 정령 살려요', 'my light is 60!'];
for (let i = 0; i < N; i++) {
  const ws = new WebSocket(`${base}/plaza?room=1`, { headers: { Origin: 'http://localhost:8093' } }); let me = null, people = new Map();
  ws.onopen = () => ws.send(JSON.stringify({ t: 'join', look: { stem: STEMS[(i * 3 + 1) % 10], month: STEMS[r(10)], year: STEMS[r(10)], useful: STEMS[r(10)], has: [r(2), r(2), 1, r(2), r(2)], name: NAMES[i % NAMES.length] } }));
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.t === 'hi') { me = m.you.id; for (const p of m.people) people.set(p.id, p); } else if (m.t === 'in') people.set(m.p.id, m.p); else if (m.t === 'out') people.delete(m.id); else if (m.t === 'go') { const p = people.get(m.id); if (p) Object.assign(p, { x: m.tx, y: m.ty }); } };
  setInterval(() => { if (!me) return; const others = [...people.values()].filter(p => p.id !== me);
    if (others.length && Math.random() < .45) { const o = others[r(others.length)]; ws.send(JSON.stringify({ t: 'go', x: o.x + 60 - r(120), y: o.y + 40 - r(80) })); setTimeout(() => ws.send(JSON.stringify({ t: 'give', to: o.id })), 3500); }
    else ws.send(JSON.stringify({ t: 'go', x: 700 + r(1000), y: 450 + r(700) }));
    if (Math.random() < .2) ws.send(JSON.stringify({ t: 'say', text: LINES[r(LINES.length)] })); }, 5000 + r(3000));
}
setTimeout(() => process.exit(0), SEC * 1000);
