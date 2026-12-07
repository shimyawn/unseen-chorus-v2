// 氣色 — every visitor-facing line as the code shows it now (drafts + js/copy.js), one row per line, for the copy sheet (docs/COPY.md).
//   node scripts/copy-dump.mjs > /tmp/lines.json
// A row: { key, sec, where, ko, en, zh, cn, note }. Templates show their blanks as {n} {a} {b} and Korean particles as {a:이/가}.
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { COPY } = await import(path.join(ROOT, 'js/copy.js'));
const { ROLE } = await import(path.join(ROOT, 'js/roles.js'));
const { LINES } = await import(path.join(ROOT, 'js/bless.js'));
const L = ['ko', 'en', 'zh', 'cn'];

// me.html's own tables, read from its source (the page is not a module that node can import)
const src = fs.readFileSync(path.join(ROOT, 'me.html'), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const code = `const CONTACT = '${(src.match(/const CONTACT = '([^']*)'/) || [, ''])[1]}'; function J(w, a, b){ return a; }\n`
  + cut('const T = {', '// Korean particles') + cut('const SP = {', 'const EL = [[') + cut('const NOUNS = {', 'const CN_TERM') + '\nreturn { T, SP, WORDS, NOUNS };';
const { T, SP, WORDS, NOUNS } = new Function(code)();

// a function line → its template: n => `Aura of ${n}` → "Aura of {n}"; ${J(a, '이', '가')} → {a:이/가}
const asTemplate = f => { const s = String(f), m = s.match(/`([\s\S]*)`/); if (!m) return s;
  return m[1].replace(/\$\{J\((\w), '([^']*)', '([^']*)'\)\}/g, '{$1:$2/$3}').replace(/\$\{(\w)\}/g, '{$1}'); };
const show = (v, k) => typeof v === 'function' ? asTemplate(v) : Array.isArray(v) ? v.join(k === 'hero' ? ' / ' : ' · ') : v;
const eff = (key, lang, draft) => { const c = (COPY[key] || {})[lang]; return c != null && c !== '' ? c : draft; };

const rows = [];
const add = (key, sec, where, vals, note = '') => rows.push({ key, sec, where, ko: vals.ko ?? '', en: vals.en ?? '', zh: vals.zh ?? '', cn: vals.cn ?? '', note });
const per = (key, f) => Object.fromEntries(L.map(l => [l, eff(key, l, f(l))]));

const STEMS = Object.keys(ROLE);
for (const s of STEMS) add('role.' + s, '캐릭터 대사 · 월드에서 하는 일', '폰 결과 화면 · 월드 입장', per('role.' + s, l => ROLE[s][l]));
for (const s of STEMS) add('name.' + s, '아우라 이름', '폰 · 카메라 · 월드', per('name.' + s, l => SP[l][s]));
for (const s of STEMS) add('words.' + s, '아우라 키워드 세 개', '폰 결과 화면', per('words.' + s, l => WORDS[l][s].join(' · ')), '세 개를 " · "로 나눠 주세요');
for (const [id, text] of Object.entries(LINES)) add('bless.' + id, '아우라스코프 음성·자막', '카메라 (영어만)', { en: text }, '고치면 자막은 바로, 음성은 다시 녹음해야 바뀌어요');
for (const k of Object.keys(T.en.rel)) add('me.rel.' + k, '폰 · 둘의 관계 문장', '폰 · 내 방문', per('me.rel.' + k, l => show(T[l].rel[k])), '{a}=나의 기운 · {n}=상대 이름 · {b}=상대의 기운 · {a:이/가}=조사. { } 안은 그대로');
for (const k of Object.keys(T.en)) { if (['rel', 'elw', 'yy2'].includes(k)) continue;
  const fn = typeof T.en[k] === 'function';
  add('me.' + k, '폰 · 화면 문구', '폰', per('me.' + k, l => show(T[l][k], k)), k === 'hero' ? '단어를 " / "로 나눠 주세요 (하나씩 떠올라요)' : fn ? '{ } 안의 기호는 그대로 두세요 (이름·숫자가 들어가요)' : ''); }
for (let i = 0; i < 10; i++) add('noun.' + (i + 1), '이름을 안 적었을 때 자동 이름', '폰 · 이름 칸', per('noun.' + (i + 1), l => NOUNS[l][i]));

// the camera screen's words: literals in its source (English only), replaced in place by scripts/copy-apply.py
const JUNK = /^(VIDEO|IMAGE|Backspace|Space|Enter|NumpadEnter|Escape|QI0-|Anonymous 1|POST|Content-Type|YYYYMMDD|CLOSER|STAND|SHIM YEON  심연|THE COLOUR OF QI|Key\w|Numpad\w|Arrow\w)/;
const seen = new Set(), CAMKEYS = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'copy-cam-keys.json'), 'utf8')); } catch (_) { return {}; } })();   // text → the key it had in the sheet before a rewrite
for (const f of ['js/camera-new.js', 'js/camera-flow.js']) fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
  if (f === 'js/camera-new.js' && i + 1 >= 230 && i + 1 <= 250) return;   // the operator menu
  for (const m of line.matchAll(/'((?:[A-Z]|No |Show|Your|One|Let|Now|Stand|Come|With|There|Then|What|Hello|Walk|Got|Keep|Hold|Two)[^'\\]{3,110})'/g)) {
    const t = m[1]; if (seen.has(t) || JUNK.test(t) || /[{}<>=;]|\.js|http|Arial|Inter|Plex|Serif|rgba|px/.test(t) || t.startsWith('Aura of')) continue;
    seen.add(t); add(CAMKEYS[t] || 'cam.' + crypto.createHash('sha1').update(t).digest('hex').slice(0, 8), '아우라스코프 화면 문구', `카메라 (영어만) · ${f.split('/')[1]}`, { en: t }); } });

process.stdout.write(JSON.stringify(rows, null, 1));
