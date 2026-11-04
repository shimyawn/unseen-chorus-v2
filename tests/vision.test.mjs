// Run: node tests/vision.test.mjs
// Pure parts of vision.js: colour vote, stem reading, frame matrix, body geometry.
import assert from 'node:assert/strict';
import { classifyPixel, readStem, readWithAccent, hairFrom, frameMatrix, bodyGeometry, hslToRgb, SIM_SHIRTS, CONFIG } from '../js/vision.js';
import { STEM_ORDER } from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
const stemOf = hsl => STEM_ORDER[classifyPixel(...hslToRgb(...hsl))];

console.log('vision.js');

test('each sim shirt reads as its own stem', () => {
  for (const [stem, hsl] of Object.entries(SIM_SHIRTS)) assert.equal(stemOf(hsl), stem, `${stem} shirt hsl(${hsl})`);
});

test('PLAN §3 colour words land on the right spirit', () => {
  const cases = [
    ['deep green', [130, 50, 28], '甲'], ['olive', [75, 45, 35], '甲'], ['mint', [150, 45, 75], '乙'], ['pastel green', [110, 40, 78], '乙'],
    ['vivid red', [355, 80, 48], '丙'], ['orange', [25, 90, 55], '丙'], ['burgundy', [345, 60, 25], '丁'], ['purple', [290, 45, 40], '丁'],
    ['mustard', [48, 75, 45], '戊'], ['brown', [25, 45, 28], '戊'], ['khaki', [55, 30, 45], '戊'], ['beige', [36, 45, 80], '己'], ['pale yellow', [52, 80, 82], '己'],
    ['grey', [0, 0, 50], '庚'], ['charcoal', [210, 6, 26], '庚'], ['silver', [210, 8, 70], '庚'], ['white', [0, 0, 96], '辛'], ['ivory', [45, 30, 92], '辛'],
    ['vivid blue', [215, 85, 50], '壬'], ['navy', [228, 55, 22], '壬'], ['black', [0, 0, 6], '癸'], ['pale sky', [200, 60, 80], '癸'], ['slate', [210, 22, 45], '癸'],
  ];
  for (const [name, hsl, stem] of cases) assert.equal(stemOf(hsl), stem, name);
});

test('Version B: a strong colour on colourless clothes names the spirit', () => {
  //              甲 乙 丙 丁 戊 己 庚 辛 壬 癸
  const coat =  [ 0, 0,.2, 0, 0, 0, 0, 0, 0,.8], red = [0, 0,.2, 0, 0, 0, 0, 0, 0, 0];
  const r = readWithAccent(coat, red);
  assert.equal(r.stem, '丙'); assert.equal(r.accent, true); assert.equal(r.trace, '水');
  assert.equal(r.ratio[0][0], '水', 'the ratio still tells the truth');
  const plain = readWithAccent(coat, new Array(10).fill(0));
  assert.equal(plain.stem, '癸'); assert.equal(plain.accent, undefined);
  const faint = readWithAccent(coat, [0, 0, .03, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(faint.stem, '癸', 'noise does not rename anyone');
  const blueShirt = readWithAccent([0, 0, .2, 0, 0, 0, 0, 0, .8, 0], [0, 0, .2, 0, 0, 0, 0, 0, .8, 0]);
  assert.equal(blueShirt.stem, '壬', 'colourful clothes read as before');
});

test('Version B: skin-like colour is never kept as hair', () => {
  assert.equal(hairFrom(25, 45, 70), null);
  assert.deepEqual(hairFrom(30, 20, 12), { h: 20, s: 12, l: 16 });
  assert.ok(hairFrom(320, 60, 50).h === 320, 'dyed hair stays');
  assert.ok(hairFrom(0, 3, 70).s === 3, 'grey hair stays');
});

test('readStem: majority element, yin/yang, trace and ratio', () => {
  //         甲 乙 丙 丁 戊 己 庚 辛 壬 癸
  const b = [ 0, 21, 8, 0, 0, 0, 0, 9, 40, 22];
  const r = readStem(b);
  assert.equal(r.element, '水'); assert.equal(r.stem, '壬'); assert.equal(r.yin, false);
  assert.equal(r.trace, '木');
  assert.deepEqual(r.ratio.map(x => x[0]), ['水', '木', '金', '火']);
  assert.ok(Math.abs(r.ratio[0][1] - .62) < .01);
  assert.equal(readStem(new Array(10).fill(0)), null);
  assert.equal(readStem([0, 0, 0, 0, 0, 0, 0, 0, 1, 9]).stem, '癸');
  assert.equal(readStem([95, 0, 5, 0, 0, 0, 0, 0, 0, 0]).trace, null);   // below traceMin
});

test('frameMatrix: mirror and rotation map video corners to frame corners', () => {
  const ap = ({ m }, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const a = frameMatrix(640, 480, 0, true);
  assert.deepEqual([a.fw, a.fh], [640, 480]); assert.deepEqual(ap(a, 0, 0), [640, 0]);
  const b = frameMatrix(640, 480, 90, false);
  assert.deepEqual([b.fw, b.fh], [480, 640]); assert.deepEqual(ap(b, 0, 0), [480, 0]); assert.deepEqual(ap(b, 640, 480), [0, 640]);
  const c = frameMatrix(640, 480, -90, false);
  assert.deepEqual(ap(c, 0, 0), [0, 640]); assert.deepEqual(ap(c, 640, 480), [480, 0]);
  const d = frameMatrix(640, 480, 90, true);
  assert.deepEqual(ap(d, 0, 0), [0, 0]); assert.deepEqual(ap(d, 640, 0), [0, 640]);
});

test('bodyGeometry: torso below shoulders, face above, hands up', () => {
  const P = (x, y, v = 1) => ({ x: x / 1000, y: y / 1000, v });
  const kp = { nose: P(500, 300), leye: P(480, 290), reye: P(520, 290), lsh: P(400, 400), rsh: P(600, 400),
    lhip: P(420, 680), rhip: P(580, 680), lwr: P(380, 650), rwr: P(620, 650) };
  const g = bodyGeometry(kp, 1000, 1000);
  assert.equal(g.bw, 200); assert.equal(g.cx, 500); assert.equal(g.cy, 400);
  assert.ok(g.quad.every(([, y]) => y > 400), 'quad under the shoulder line');
  assert.ok(g.face.y < 400 && g.face.r > 50);
  assert.equal(g.handsUp, 0);
  const up = { ...kp, lwr: P(380, 150), rwr: P(620, 150) };
  assert.equal(bodyGeometry(up, 1000, 1000).handsUp, 1);
  // mirrored person (left shoulder on the right) still points down
  const flip = { ...kp, lsh: P(600, 400), rsh: P(400, 400) };
  assert.ok(bodyGeometry(flip, 1000, 1000).quad.every(([, y]) => y > 400));
  assert.equal(bodyGeometry({ ...kp, rsh: P(600, 400, .1) }, 1000, 1000), null);   // shoulder not visible
});

test('CONFIG keeps Step 1 within 4 people', () => assert.equal(CONFIG.maxPeople, 4));

console.log(`\n${passed} passed`);
