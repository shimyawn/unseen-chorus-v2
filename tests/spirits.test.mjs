// Run: node tests/spirits.test.mjs
// Version B: what each of the ten spirits does in the city.
import assert from 'node:assert/strict';
import { createSpirits, SPIRIT_WALK, SPIRIT_FX } from '../js/world-spirits.js';
import { STEM_ORDER } from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
console.log('world-spirits.js');

// any canvas call works
const canvas = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k.startsWith?.('create') ? () => ({ addColorStop(){} }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
function city(dtSec = 1 / 30){
  const people = [], marks = [], blooms = [], notes = [], t = canvas();
  const env = { people: () => people, W: () => 1600, H: () => 900, PERSON: () => 20, dt: () => dtSec, trail: () => t, glow: () => null, mark: (...a) => marks.push(a), bloom: (...a) => blooms.push(a), audio: { sing: (...a) => notes.push(a) },
    stems: Object.fromEntries(STEM_ORDER.map(s => [s, { c1: { h: 200, s: 60, l: 60 }, c2: { h: 40, s: 60, l: 70 } }])) };
  const add = (id, stem, x, y, grey) => { const p = { id, x, y, big: 1, pause: 0, frame: 0, walking: true, dir: 1, arrT: id, target: 0 }; if (grey) p.hidden = stem; else { p.stem = stem; p.resident = { id }; } people.push(p); return p; };
  const fx = createSpirits(env);
  const run = (sec, enabled = true, step = 0) => { for (let i = 0, n = Math.round(sec / dtSec); i < n; i++){ fx.update(dtSec, step + i * dtSec, enabled); for (const p of people) if (p.resident){ p.frame += .1; if (p.pause > 0) p.pause -= dtSec; } } };
  return { env, people, marks, blooms, notes, add, fx, run };
}

test('all ten spirits have their own way, in words and in walking', () => {
  for (const s of STEM_ORDER){ assert.ok(SPIRIT_WALK[s], s); assert.ok(SPIRIT_WALK[s].word.length > 10, s); assert.ok(SPIRIT_WALK[s].speed > 0, s); }
  assert.equal(new Set(STEM_ORDER.map(s => SPIRIT_WALK[s].word)).size, 10);
});
test('every spirit runs and draws without trouble', () => {
  for (const s of STEM_ORDER){
    const C = city(), p = C.add(1, s, 400, 400); for (let i = 0; i < 12; i++) C.add(100 + i, '甲', 380 + i * 6, 395 + i, true);
    C.run(30); const ctx = canvas();
    p.fxOn = true; p.pause = 1; p.standK = 1; p.plant = { x: 1, y: 1, u: .5 };
    C.fx.under(ctx, p, 5); C.fx.over(ctx, p, 5); C.fx.overlay(ctx, 5);
    p.pause = 0; p.plant = null; assert.ok(Number.isFinite(C.fx.pose(p, 5).dx), s);
  }
});
test('癸 surfs: it weaves and tilts, and the crowd ahead parts', () => {
  const C = city(), p = C.add(1, '癸', 400, 400), q = C.add(2, '甲', 425, 403, true), y0 = q.y;
  assert.ok(SPIRIT_WALK.癸.speed > 1.2);
  p.frame = 3; const a = C.fx.pose(p, 1); assert.notEqual(a.dx, 0); assert.notEqual(a.tilt, 0);
  C.run(1); assert.ok(q.y > y0 + 3, `moved aside ${q.y - y0}`); assert.ok(q.target > 0);
});
test('丙 shines: whoever it passes takes colour', () => {
  const C = city(), near = (C.add(1, '丙', 400, 400), C.add(2, '甲', 430, 410, true)), far = C.add(3, '甲', 900, 410, true);
  C.run(1); assert.ok(near.target >= .8); assert.ok(near.tintT > 0); assert.equal(far.target, 0);
});
test('丁 hands small flames to passers-by, one at a time, and they burn out', () => {
  const C = city(), a = (C.add(1, '丁', 400, 400), C.add(2, '甲', 415, 405, true)), b = C.add(3, '乙', 385, 395, true);
  C.run(1); assert.ok(a.flameT > 0 || b.flameT > 0); assert.equal(C.fx.touched, 1, 'one flame at a time');
  C.run(3); assert.ok(a.flameT > 0 && b.flameT > 0);
  C.people.length = 1; C.run(14); assert.equal(C.fx.touched, 0);
});
test('戊 stands, and people nearby stop and lean in', () => {
  const C = city(), p = C.add(1, '戊', 400, 400), q = C.add(2, '甲', 425, 405, true);
  assert.ok(SPIRIT_WALK.戊.speed < .7); p.fxAt = .1; C.run(2); assert.ok(p.standK > 0); assert.ok(q.pause > 0 || q.target > 0); assert.equal(q.dir, -1);
});
test('甲 plants, 己 sows, 乙 flowers: marks are left on the street', () => {
  for (const s of ['甲', '己', '乙']){ const C = city(), p = C.add(1, s, 400, 400); p.fxOn = true; C.run(40); assert.ok(C.marks.length >= 1, s); }
});
test('壬 washes the street', () => { const C = city(); C.add(1, '壬', 400, 400); C.run(12); assert.ok(C.blooms.length >= 2); });
test('辛 stops to flash, and things near it glint', () => {
  const C = city(), p = C.add(1, '辛', 400, 400), q = C.add(2, '甲', 420, 405, true); p.fxAt = .1; C.run(.5); assert.ok(p.flashAt != null); assert.ok(q.glintT > 0); C.run(5, true, 1); assert.equal(C.fx.touched, 0);
});
test('庚 walks straight and strikes sparks', () => {
  const C = city(), p = C.add(1, '庚', 400, 400); p.fxOn = true; assert.equal(SPIRIT_WALK.庚.straight, true);
  C.run(.1); let most = 0; for (let i = 0; i < 40; i++){ C.run(.05, true, i * .05); most = Math.max(most, C.fx.particles); } assert.ok(most >= 3, `sparks ${most}`);
});
test('during the chorus, and while busy, nobody does their own thing', () => {
  const C = city(), p = C.add(1, '癸', 400, 400), q = C.add(2, '甲', 425, 403, true), y0 = q.y;
  C.run(2, false); assert.equal(q.y, y0); assert.equal(C.fx.pose(p, 1).dx, 0);
  const D = city(), r = D.add(1, '癸', 400, 400), g = D.add(2, '甲', 425, 403, true), y1 = g.y; r.meet = {}; D.run(2); assert.equal(g.y, y1);
  r.meet = null; r.danceT = 3; D.run(2); assert.equal(g.y, y1); r.danceT = 0; r.entryT = 3; D.run(2); assert.equal(g.y, y1);
});
test('a full city stays within its budgets', () => {
  const C = city(); let i = 0;
  for (const s of STEM_ORDER) for (let n = 0; n < 30; n++) C.add(++i, s, 50 + (i * 37) % 1500, 50 + (i * 53) % 800);
  for (let n = 0; n < 300; n++) C.add(1000 + n, '甲', 50 + (n * 41) % 1500, 50 + (n * 29) % 800, true);
  C.run(1); assert.equal(C.people.filter(p => p.fxOn).length, SPIRIT_FX.full);
  C.marks.length = C.notes.length = 0; C.run(20);
  assert.ok(C.marks.length <= 20 * SPIRIT_FX.marksPerSec + 3, `marks ${C.marks.length}`); assert.ok(C.notes.length <= 20 * SPIRIT_FX.notesPerSec + 2, `notes ${C.notes.length}`);
  assert.ok(C.fx.particles <= SPIRIT_FX.maxParticles); assert.ok(C.fx.touched <= SPIRIT_FX.maxTouched);
});
console.log(`\n${passed} passed`);
