// CLOSER — Version NEW: the phone as a small gallery (Hayeon, 13 Nov). Shared by name.html (on the gallery's Wi-Fi) and keep.html (forever).
// A few plates, one at a time, full screen: tap to turn to the next, swipe back. No bars, no headings — a plate and its label.
//   I   the aura, an artwork of its own (js/aura-art.js) with the words that go with it (js/poems.js)
//   II  the avatar in the world
//   III the photo from the camera                  IV  together: my code, their code, our two auras
import { run, printOf, css, setTheme, PW, PH } from './aura-art.js';
// (20 Nov 15:52, Hayeon: "이걸로 아바타 겸 아트웍") the figure of light is the artwork now; the plates of 13–19 Nov stay in js/aura-art.js (soloArt, pairArt)
import { figureArt as soloArt, pairFigureArt as pairArt } from './figure.js';
import { figureStory } from './figure-story.js';
import { identityOf, pairPoem, monthBranch } from './poems.js';
import { storyOf } from './story.js';
import { W as WD, lang, setLang, LANGS } from './words.js';
import { STEM } from './elements.js';
import { SAJU } from './saju.js';
import { stemName, fateFor } from './reading.js';
export { soloArt, identityOf, css };
/** English, 繁體中文 or 한국어 (19 Nov): ?lang=, else what this phone chose last time, else the phone's own language. Fills every [data-t]. */
export function initLang() {
  let l = new URLSearchParams(location.search).get('lang'); if (!LANGS.includes(l)) { try { l = localStorage.getItem('closer-lang'); } catch (e) { l = null; } }
  if (!LANGS.includes(l)) { const n = (navigator.language || 'en').toLowerCase(); l = n.startsWith('ko') ? 'ko' : n.startsWith('zh') ? 'zh' : 'en'; }
  setLang(l); document.documentElement.lang = l === 'zh' ? 'zh-Hant' : l; document.body.classList.remove('lang-en', 'lang-zh', 'lang-ko'); document.body.classList.add('lang-' + l);
  const U = WD().UI; document.querySelectorAll('[data-t]').forEach(e => { const v = U[e.dataset.t]; if (typeof v === 'string') e.textContent = v; });
  document.querySelectorAll('[data-lang]').forEach(b => { b.classList.toggle('on', b.dataset.lang === l); b.onclick = ev => { ev.stopPropagation(); try { localStorage.setItem('closer-lang', b.dataset.lang); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); }; });
  return l;
}
/** light or dark (19 Nov): ?theme=dark, else what this phone chose last time. Call before any artwork is made. → 'light' | 'dark' */
export function initTheme() {
  let t = new URLSearchParams(location.search).get('theme'); if (t !== 'dark' && t !== 'light') { try { t = localStorage.getItem('closer-theme'); } catch (e) { t = null; } }
  t = t === 'dark' ? 'dark' : 'light'; setTheme(t); document.body.classList.toggle('dark', t === 'dark');
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === 'dark' ? '#05060a' : '#F6F4EF';
  document.querySelectorAll('[data-theme]').forEach(b => { b.classList.toggle('on', b.dataset.theme === t); b.onclick = () => { try { localStorage.setItem('closer-theme', b.dataset.theme); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete('theme'); location.replace(u.toString()); }; });
  return t;
}
import { codeRead } from './keep.js';

const ELN = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' };

/** the plates under `root` (.plate elements, some may be hidden), the dots in `dots`. → { go(i), next(), refresh(), current() } */
export function plates(root, dots, { onChange = () => {}, onTap = () => false } = {}) {
  let cur = 0, key = null, touched = false;
  const all = () => [...root.querySelectorAll('.plate')], vis = () => all().filter(p => !p.hidden);
  function paint(keep) {
    const v = vis(); if (!v.length) return;
    // (20 Nov) plates may appear later (the photo comes first): stay on the plate being looked at; untouched → the first one
    if (keep === true && !touched) cur = 0; else if (keep === true && key) { const i = v.findIndex(p => p.dataset.k === key); if (i >= 0) cur = i; }
    cur = Math.max(0, Math.min(cur, v.length - 1)); const T = (WD().UI.tabs) || {};
    all().forEach(p => p.classList.toggle('on', p === v[cur]));
    dots.replaceChildren(...v.map((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot' + (i === cur ? ' on' : ''); b.setAttribute('aria-label', p.dataset.label || 'plate ' + (i + 1)); b.textContent = T[p.dataset.k] || '';   // a menu to tap (Hayeon, 20 Nov)
      b.onclick = e => { e.stopPropagation(); go(i); }; return b; }));
    const k = v[cur].dataset.k; if (k !== key) { key = k; onChange(k); }
  }
  function go(i) { const v = vis(); if (!v.length) return; cur = (i + v.length) % v.length; if (!touched) { touched = true; root.classList.add('touched'); } paint(); }
  const busy = el => el.closest('button, a, input, textarea, form, label, .stay');
  root.addEventListener('click', e => { if (busy(e.target) || document.body.classList.contains('sheet-open')) return; if (!touched) { touched = true; root.classList.add('touched'); } if (onTap(key)) return; go(cur + 1); });
  let sx = 0, sy = 0, st = 0;
  root.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); }, { passive: true });
  root.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && performance.now() - st < 700 && !busy(e.target)) { e.preventDefault(); go(cur + (dx < 0 ? 1 : -1)); } });
  document.addEventListener('keydown', e => { if (e.target.closest('input, textarea')) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
  paint();
  return { go, next: () => go(cur + 1), refresh: () => paint(true), current: () => key };
}

/** size a sheet canvas to the box it sits in (the sheet's own proportions), sharp on the phone's screen */
export function fit(canvas, ratio = PH / PW) {
  const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(10, Math.min(box.width, box.height / ratio)), dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = w + 'px'; canvas.style.height = w * ratio + 'px';
  const W = Math.round(w * dpr); if (canvas.width !== W) { canvas.width = W; canvas.height = Math.round(W * ratio); }
}

/** a plate that keeps drawing while it is the one on show. → { set(plate), plate() } */
export function stage(canvas, isOn) {
  let pl = null, stop = null;
  return { set(p) { pl = p; if (stop) stop(); stop = run(canvas, p, () => isOn() && !document.hidden); }, plate: () => pl };
}

/** what a person's two-word label says: 丙火 · the sun, born in bright spring days */
export function labelOf(stem, chart) {
  if (!STEM[stem]) return { spirit: '', season: '' };
  const ti = chart && chart.term ? (Number.isInteger(chart.term) ? chart.term : chart.term.i) : null;
  const w = WD(); return { spirit: `${stemName(stem)} · ${w.SPIRIT[stem]}`, season: Number.isInteger(ti) ? w.bornIn(w.TERM[ti]) : '' };
}

/** someone's code, read → the person to draw (a kept-style chart: stems only) */
export function personFromCode(str) {
  const k = codeRead(str); if (!k) return null;
  const chart = k.m && k.y ? { day: [k.s, null], month: [k.m, Number.isInteger(k.mi) ? monthBranch(k.mi) : null], year: [k.y, null], mi: k.mi, floor: k.m, term: null, kept: true } : null;
  return { stem: k.s, chart };
}
/** what our two day stems do together, in a line and a quiet second line */
export function matchWords(me, them) {
  const w = pairPoem(me.stem, them.stem), f = fateFor(me.chart && me.chart.day ? me.chart : null, { stem: me.stem }), extra = [], wd = WD();
  if (f.partner === them.stem) extra.push(wd.fate);
  else if (f.need && SAJU.stemEl(f.need) === SAJU.stemEl(them.stem)) extra.push(wd.carries);
  return { line: w.line, sub: `${stemName(me.stem)} × ${stemName(them.stem)}` + (extra.length ? ' · ' + extra.join(' · ') : ''), rel: w };
}
/** a plate's own background follows its artwork's colours, so the colour fills the whole screen */
export function paint(plateEl, art) {
  if (art && art.pa && art.pb) { plateEl.style.background = `linear-gradient(90deg, ${css(art.pa.fill.mid)} 30%, ${css(art.pb.fill.mid)} 70%)`; return; }
  const f = art && (art.fill || (art.pa || art.pb || {}).fill); plateEl.style.background = f ? `linear-gradient(${css(f.top)} 0%, ${css(f.mid)} 50%, ${css(f.bot)} 100%)` : ''; }

/** wire the match plate: their code in, the two auras out */
export function matchPlate({ canvas, input, line, sub, me, mySeed, isOn, plateEl = null, words = WD().UI, onShow = () => {} }) {
  const st = stage(canvas, isOn); let who = me(), last = '';
  const show = them => {
    const m = who && who.stem ? who : { stem: null };
    const art = pairArt(m, them || { stem: null }, mySeed, them ? them.seed : 5); st.set(art); if (plateEl) paint(plateEl, art);
    if (them && m.stem) { const w = matchWords(m, them); line.textContent = w.line; sub.textContent = w.sub; }
    else { line.textContent = words.idle; sub.textContent = words.ask; }
    onShow(them && m.stem ? them : null, m);
  };
  const read = () => {
    const raw = input.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 5);
    const shown = raw.length > 3 ? raw.slice(0, 3) + ' ' + raw.slice(3) : raw; if (input.value !== shown) input.value = shown;
    if (raw === last) return; last = raw;
    if (raw.length < 5) { if (raw.length === 0) show(null); return; }
    const p = personFromCode(raw);
    if (!p) { sub.textContent = words.bad; input.classList.add('bad'); return; }
    input.classList.remove('bad'); input.blur(); let s = 7; for (const ch of raw) s = (s * 31 + ch.charCodeAt(0)) % 99991; p.seed = s; p.key = raw; show(p);
  };
  input.addEventListener('input', read);
  show(null);
  return { clear() { input.value = ''; last = ''; show(null); input.focus(); }, update() { const n = me(); if (n && (!who || n.stem !== who.stem)) { who = n; last = ''; read(); if (!last) show(null); } }, plate: () => st.plate() };
}

/**
 * The story plate (19 Nov): the same artwork, one part lit at a time, with the lines that say why (js/story.js).
 * A tap shows the next part; after the last one the tap goes on to the next plate. → { set(who, seed), tap() → consumed?, reset() }
 */
export function storyPlate({ canvas, plateEl, count, title, body, note, isOn }) {
  const st = stage(canvas, isOn); let steps = [], i = 0, art = null;
  const show = () => { const s = steps[i]; if (!s || !art) return; art.focus = s.focus; count.textContent = `${i + 1} / ${steps.length}`;
    for (const [el, v] of [[title, s.title], [body, s.body], [note, s.note || '']]) { el.classList.remove('in'); void el.offsetWidth; el.textContent = v; el.classList.add('in'); } };
  return { set(who, seed) { art = soloArt(who, seed); st.set(art); paint(plateEl, art); steps = figureStory(who.stem, who.chart || null); i = 0; plateEl.hidden = !steps.length; show(); },
    tap() { if (i < steps.length - 1) { i++; show(); return true; } return false; }, reset() { i = 0; show(); } };
}

/** share (phones) or download a canvas as a PNG; on iPhones without sharing, show it to press and hold */
export async function saveImage(cv, name, viewer) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: '氣色 The Colour of Qi' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob);
  if (/iPhone|iPad/.test(navigator.userAgent) && viewer) { viewer.querySelector('img').src = url; viewer.hidden = false; return; }
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 6000);
}
export { printOf };
