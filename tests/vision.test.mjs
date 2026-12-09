// Run: node tests/vision.test.mjs
// Pure parts of vision.js: colour vote, stem reading, frame matrix, body geometry.
import assert from 'node:assert/strict';
import { classifyPixel, isYin, inSkinRange, isSkinPixel, skinModelFrom, whiteBalanceGains, readStem, readWithAccent, hairFrom, frameMatrix, bodyGeometry, hslToRgb, SIM_SHIRTS, CONFIG } from '../js/vision.js';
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
    ['vivid red', [355, 80, 48], '丙'], ['orange', [25, 90, 55], '丙'], ['burgundy', [345, 60, 25], '丙'], ['purple', [290, 45, 40], '丙'], ['pink', [340, 70, 78], '丁'], ['peach', [20, 80, 80], '丁'],
    ['mustard', [48, 75, 45], '戊'], ['brown', [25, 45, 28], '戊'], ['khaki', [55, 30, 45], '戊'], ['beige', [36, 45, 80], '己'], ['pale yellow', [52, 80, 82], '己'],
    ['grey', [0, 0, 50], '庚'], ['charcoal', [210, 6, 26], '癸'], ['light grey', [210, 8, 70], '辛'], ['white', [0, 0, 96], '辛'], ['ivory', [45, 30, 92], '辛'],
    ['vivid blue', [215, 85, 50], '甲'], ['navy', [228, 55, 22], '壬'], ['black', [0, 0, 6], '壬'], ['pale sky', [200, 60, 80], '乙'], ['slate', [210, 22, 45], '乙'], ['teal', [175, 60, 35], '甲'], ['periwinkle', [265, 55, 75], '癸'], ['indigo', [262, 60, 40], '壬'], ['black in warm light', [30, 35, 22], '壬'], ['black in blue light', [215, 30, 18], '壬'],
  ];
  for (const [name, hsl, stem] of cases) assert.equal(stemOf(hsl), stem, name);
});

test('one yin/yang rule for every element: deep is Yang, pale is Yin', () => {
  // the same step in lightness flips every element at the same place
  for (const h of [130, 5, 45, 215, 265]){ const dark = stemOf([h, 60, 40]), pale = stemOf([h, 60, 75]); assert.equal(STEM_ORDER.indexOf(pale), STEM_ORDER.indexOf(dark) + 1, `hue ${h}: ${dark} ${pale}`); assert.equal(STEM_ORDER.indexOf(dark) % 2, 0); }
  assert.equal(stemOf([0, 0, 50]), '庚'); assert.equal(stemOf([0, 0, 75]), '辛'); assert.equal(stemOf([0, 0, 6]), '壬');
  assert.ok(isYin(60, 80)); assert.ok(!isYin(59, 80)); assert.ok(isYin(50, 20), 'dusty'); assert.ok(!isYin(30, 20), 'dark stays Yang');
});

test('skin is left out of the vote, clothes are not', () => {
  const skins = [[232, 195, 165], [222, 180, 145], [205, 160, 125], [185, 140, 110], [150, 108, 82], [240, 208, 182]];   // warm East Asian tones, lit to shaded
  for (const s of skins) assert.ok(inSkinRange(...s), 'skin ' + s);
  const clothes = { navy: [228, 55, 22], green: [130, 50, 35], white: [0, 0, 96], grey: [210, 5, 50], black: [0, 0, 6], blue: [215, 85, 50], red: [355, 80, 48], purple: [290, 45, 40], mint: [150, 45, 75], teal: [175, 60, 35] };
  for (const [n, c] of Object.entries(clothes)) assert.ok(!inSkinRange(...hslToRgb(...c)), n + ' is not skin');
});

test('a person\'s own face makes the skin test tighter, and a face mask is ignored', () => {
  const face = Array.from({ length: 12 }, () => [222, 180, 145]), m = skinModelFrom(face);
  assert.ok(m); assert.ok(isSkinPixel(205, 165, 132, m), 'their neck in shade'); assert.ok(!isSkinPixel(...hslToRgb(44, 55, 80), m), 'a beige shirt is not their skin');
  assert.equal(skinModelFrom(Array.from({ length: 12 }, () => [235, 235, 238])), null, 'white mask'); assert.equal(skinModelFrom([[222, 180, 145]]), null, 'too few');
});

test('more than half the body looking like skin means skin-coloured clothes', () => { assert.ok(CONFIG.skin.maxShare <= .5); });

test('warm room light does not turn a white shirt into Earth', () => {
  const warm = [255, 225, 170], g = whiteBalanceGains(150, 128, 95);   // a warm-lit background
  assert.ok(g[0] < 1 && g[2] > 1); assert.ok(g.every(v => v >= .78 && v <= 1.28));
  const shirt = warm.map((v, i) => Math.min(255, v * g[i])); assert.equal(STEM_ORDER[classifyPixel(...shirt)], '辛', shirt.join());
  assert.deepEqual(whiteBalanceGains(0, 0, 0), [1, 1, 1]);
  assert.equal(STEM_ORDER[classifyPixel(...warm)], '己', 'without it, the same shirt read as Earth');
});

test('Version B: a strong colour on colourless clothes names the spirit', () => {
  //              甲 乙 丙 丁 戊 己 庚 辛 壬 癸
  const coat =  [ 0, 0,.2, 0, 0, 0,.8, 0, 0, 0], red = [0, 0,.2, 0, 0, 0, 0, 0, 0, 0];
  const r = readWithAccent(coat, red, .8);
  assert.equal(r.stem, '丙'); assert.equal(r.accent, true); assert.equal(r.trace, '金');
  assert.equal(r.ratio[0][0], '金', 'the ratio still tells the truth');
  const plain = readWithAccent(coat, new Array(10).fill(0), .8);
  assert.equal(plain.stem, '庚', 'bins given as 庚'); assert.equal(plain.accent, undefined);
  const faint = readWithAccent(coat, [0, 0, .03, 0, 0, 0, 0, 0, 0, 0], .8);
  assert.equal(faint.stem, '庚', 'noise does not rename anyone');
  const greenShirt = readWithAccent([.8, 0, .2, 0, 0, 0, 0, 0, 0, 0], [.8, 0, .2, 0, 0, 0, 0, 0, 0, 0], 0);
  assert.equal(greenShirt.stem, '甲', 'colourful clothes read as before');
});

test('Hayeon: mostly black is Water, even with colour on it', () => {
  //                 甲 乙 丙 丁 戊 己 庚 辛 壬 癸
  const black =    [ 0, 0,.2, 0, 0, 0, 0, 0,.8, 0];
  assert.equal(readWithAccent(black, [0, 0, .2, 0, 0, 0, 0, 0, 0, 0], .8).stem, '壬', 'a red logo on a black hoodie');
  assert.equal(readWithAccent([.1, 0, .1, 0, 0, 0, 0, 0, .3, .5], new Array(10).fill(0), .8).stem, '癸', 'charcoal more than black');
});
test('Hayeon: the gains favour Wood and Water when the vote is close, and the ratio stays true', () => {
  //                 甲 乙 丙 丁 戊 己 庚 辛 壬 癸
  const close =    [.45,0,.55,0, 0, 0, 0, 0, 0, 0];
  assert.equal(readStem(close).stem, '丙', 'without gains');
  const r = readWithAccent(close, new Array(10).fill(0), 0);
  assert.equal(r.stem, '甲'); assert.equal(r.ratio.find(x => x[0] === '火')[1], .55);
  assert.equal(readWithAccent([0, 0, .9, 0, 0, 0, 0, 0, .1, 0], new Array(10).fill(0), 0).stem, '丙', 'a red shirt is still red');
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
  // (QA 10 Dec) the upside-down mount: Shift+Alt+U adds 180, which used to fall through to the identity
  const u = frameMatrix(640, 480, 180, false); assert.deepEqual([u.fw, u.fh], [640, 480]); assert.deepEqual(ap(u, 0, 0), [640, 480]); assert.deepEqual(ap(u, 640, 480), [0, 0]);
  const um = frameMatrix(640, 480, 180, true); assert.deepEqual(ap(um, 0, 0), [0, 480]); assert.deepEqual(ap(um, 640, 0), [640, 480]);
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
  // (9 Dec) one shoulder hidden: mirrored across the nose; no shoulders, a face: a body set under it; neither: nobody
  assert.equal(bodyGeometry({ ...kp, rsh: P(600, 400, .1) }, 1000, 1000).bw, 200);
  const faceOnly = { nose: P(500, 800), leye: P(470, 780), reye: P(530, 780), lear: P(440, 790), rear: P(560, 790) }, gf = bodyGeometry(faceOnly, 1000, 1000);
  assert.ok(gf && gf.cy > 800 && gf.bw > 200 && gf.faceSeen, 'a face low in the picture is a person');
  assert.equal(bodyGeometry({ lhip: P(420, 680), rhip: P(580, 680) }, 1000, 1000), null);
});

test('CONFIG keeps Step 1 within 5 people (Hayeon, 7 Dec 21:44)', () => assert.equal(CONFIG.maxPeople, 5));

console.log(`\n${passed} passed`);
