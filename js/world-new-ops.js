// CLOSER · Version NEW — the world page around js/world-new-world.js: the channel from the camera, the phones,
// the hidden operator menu, snapshots, the live loop with a watchdog and level of detail, deterministic exports.
// See docs/WORLD-NEW.md.
import { createWorld } from './world-new-world.js';
import { UW, UH, setDark, P as PAL, KEYS as STEMS } from './world-new-art.js';
import { createQiField } from './qi-field.js';
import { createAuraInk } from './aura-ink.js';
import { mountIdle } from './idle-screen.js';
import { SAJU } from './saju.js';
import { AURA_SOUND } from './aura-sound.js';
import { WORLD_MUSIC } from './world-music.js';
import { createChannel } from './channel.js';
import { loadSettings } from './settings.js';
import { followNames, tellPhone } from './names.js';
import { bindOperatorKeys, clearAndRestart, KEEP_ON_CLEAR } from './operator-keys.js';
import { initWebMap } from './web-map.js';

const QS = new URLSearchParams(location.search);
const SNAP_KEY = 'closer.world.new';
const NOUN = { '甲': 'a great tree', '乙': 'a vine in blossom', '丙': 'the sun', '丁': 'a candle flame', '戊': 'a mountain', '己': 'a garden', '庚': 'a rock', '辛': 'a jewel', '壬': 'the ocean', '癸': 'a drop of rain' };
const SPIRIT = { '甲': 'Great Tree', '乙': 'Vine & Blossom', '丙': 'Sun', '丁': 'Candle & Star', '戊': 'Mountain', '己': 'Field & Garden', '庚': 'Rock & Iron', '辛': 'Jewel', '壬': 'Ocean & River', '癸': 'Rain & Dew' };

export function startWorld() {
  const settings = loadSettings();
  // ── sound: only after a key (S) or the kiosk's autoplay flag ──
  const sound = {
    on: false,
    async toggle() { if (!this.on) { try { await AURA_SOUND.start(); this.on = true; setVolume(); await WORLD_MUSIC.start(() => world.auraHolders()); } catch (e) { console.warn('[world] sound', e); } } else { this.on = false; WORLD_MUSIC.stop(); } },   /* 9 Dec: the world's own music (js/world-music.js) */
    call(day, branch, at, opts) { if (this.on && branch) try { AURA_SOUND.call(day, branch, at, opts); } catch (e) {} },
    noticed() { if (this.on) try { AURA_SOUND.UI.noticed(); } catch (e) {} },
    meeting(S) { if (!this.on || !S.ev) return; try { const A = { day: S.a.day, branch: S.a.branch || '子' }, B = { day: S.b.day, branch: S.b.branch || '子' };
      if (S.ev.inner) AURA_SOUND.meeting(S.ev, A, B); else AURA_SOUND.relation(S.ev.outer, A, B); } catch (e) { console.warn(e); } },
  };
  /* (9 Dec 08:32) the world plays by itself: Chrome is started with the autoplay flag, so the sound starts with the page;
     if this browser still wants a gesture, the first key or click starts it (S still turns it off and on) */
  setTimeout(() => { if (!sound.on && !/[?&]sound=0/.test(location.search)) sound.toggle(); }, 1500);
  const firstGesture = () => { if (!sound.on && !/[?&]sound=0/.test(location.search)) sound.toggle(); removeEventListener('pointerdown', firstGesture); };
  addEventListener('pointerdown', firstGesture);
  const setVolume = () => { try { const v = Math.max(.001, (settings.vnew && settings.vnew.soundVolume) ?? settings.worldVolume ?? .7); window.Tone.Destination.volume.value = 20 * Math.log10(v); } catch (e) {} };
  // ── storage: a snapshot in localStorage (same Chrome as aura.html; small: ≤ ~100 people × ~0.4 kB) ──
  const storage = {
    save(d) { try { localStorage.setItem(SNAP_KEY, JSON.stringify(d)); } catch (e) {} },
    load() { try { return JSON.parse(localStorage.getItem(SNAP_KEY) || 'null'); } catch (e) { return null; } },
    clear() { try { localStorage.removeItem(SNAP_KEY); } catch (e) {} },
  };
  // ── the phones (Version B's relay through scripts/serve.py: /api/names, /api/state) ──
  let watched = new Set(); const liveSent = new Map(), liveSec = settings.liveSec || 300;
  const report = p => {
    if (!p || !p.code) return;
    const met = p.lastMet ? { name: p.lastMet.name || null, stem: p.lastMet.day, noun: NOUN[p.lastMet.day], relation: p.lastMet.outer ? p.lastMet.outer.type : null } : null;
    const r = { state: 'world', v: 'new', stem: p.day, hanja: p.day, spirit: SPIRIT[p.day], name: p.name || null, liveUntil: p.liveUntil || 0, now: meetLine(p), feed: [], sayTo: null,
      dancing: (p.findUntil || 0) > world.W.t, arriving: p.state === 'convert' || p.state === 'enterNew', onStage: p.state === 'stage', chorus: world.W.teaser.on,
      waiting: world.W.queue.includes(p.id) && p.state !== 'stage', teaser: world.W.teaser.on, met: p.metList || [], lastMet: met,
      chart: p.full ? { year: p.chart.pillars.year, month: p.chart.pillars.month, day: p.chart.pillars.day, term: p.chart.term, useful: p.chart.useful } : null };
    const text = JSON.stringify(r); if (liveSent.get(p.code) !== text) { liveSent.set(p.code, text); tellPhone(p.code, r); }
  };
  const onEvent = (kind, a, b, ev) => {
    if (kind === 'arrived' && a.code) { a.liveUntil = Date.now() / 1000 + liveSec; report(a); }
    if (kind === 'meet' || kind === 'parted') { for (const p of [a, b]) if (p && p.code) report(p); }
    if (kind === 'waiting' && a.code) report(a);
    if (kind === 'teaser') { document.body.classList.toggle('teaser', !!a); for (const p of world.auraHolders()) if (p.code && (p.liveUntil || 0) > Date.now() / 1000) report(p); }
  };
  const world = createWorld({ SAJU, sound, storage, onEvent });
  world.applyVnew(settings.vnew || {});   // operator settings (js/settings.js · docs/SETTINGS-NEW.md); CFG holds the defaults
  if (QS.has('cap')) world.CFG.auraCap = +QS.get('cap');
  function meetLine(p) {
    const S = world.W.stage; if (!(S.a === p || S.b === p) || !S.ev) return null;
    const o = p === S.a ? S.b : S.a, who = o.name || NOUN[o.day], me = p === S.a ? 'A' : 'B', x = S.ev.outer;
    if (x.type === '合') return { title: `You and ${who} fuse into ${x.into}.` };
    if (x.type === '生') return { title: x.from === me ? `You feed ${who}.` : `${who} feeds you.` };
    if (x.type === '剋') return { title: x.from === me ? `You hold ${who} in your colour.` : `${who} holds you in their colour.` };
    if (x.type === '比和') return { title: `You and ${who} are the same element.` };
    if (x.type === '沖') return { title: `You and ${who} spring apart — and spark.` };
    return null;
  }
  if (QS.get('names') !== '0') {
    followNames((code, name) => { world.rename(code, name); const p = world.find(code); if (p) report(p); },
      { dance: code => { world.findMe(code, 6); report(world.find(code)); }, say: () => {}, watching: codes => { watched = new Set(codes); } });
    setInterval(() => { for (const code of watched) { const p = world.find(code); if (p && (p.liveUntil || 0) > Date.now() / 1000) report(p); } for (const c of liveSent.keys()) if (!watched.has(c)) liveSent.delete(c); }, 1000);
  }
  // ── the camera screen: Version NEW 'enter', and Version B 'arrival' (stem only) ──
  createChannel({ onMessage: m => {
    if (m.type === 'enter') world.enter(m);
    if (m.type === 'arrival') world.enter({ id: m.id, stem: m.stem, name: m.name || null, code: m.code || null, no: m.no ?? null });
    if (m.type === 'find' && m.id) world.findMe(m.id, 6);
    if (m.type === 'name' && m.id) world.rename(m.id, m.name);
  } });
  // ── admin.html, over its own channel ──
  const adminCh = createChannel({ name: 'unseen-chorus-admin', onMessage: m => {
    if (m.type === 'op' && m.from !== 'world' && runOp) runOp(m.act, { remote: true });   // an operator key pressed on the camera screen
    if (m.type === 'hide') world.hide(m.id);
    if (m.type === 'clear') { storage.clear(); world.reset({ seed: Date.now() % 100000 }); }
    if (m.type === 'chorus' || m.type === 'teaser') world.playTeaser();
    if (m.type === 'simulate') testArrival();
    if (m.type === 'config' && m.settings) { Object.assign(settings, m.settings); world.applyVnew(settings.vnew || {}); setVolume(); }
  } });
  function testArrival() { const r = Math.random, d = SAJU.chart(1955 + Math.floor(r() * 54), 1 + Math.floor(r() * 12), 1 + Math.floor(r() * 28));
    world.enter({ type: 'enter', id: 'k' + Date.now().toString(36) + Math.floor(r() * 1e4), name: null, chart: { year: d.pillars.year, month: d.pillars.month, day: d.pillars.day, term: d.term, useful: d.useful, strong: d.strong } }); }

  // ── the hidden operator menu: Shift+Alt+O, or hold ` for 3 s ──
  const op = document.getElementById('op'), $ = id => document.getElementById(id); let resetArmed = 0, tickHeld = 0;
  const opOpen = v => { op.style.display = v ? 'block' : 'none'; if (v) opStatus(); };
  function opReset() { if (performance.now() - resetArmed < 3000) { storage.clear(); world.reset({ seed: Date.now() % 100000 }); resetArmed = 0; $('opReset').textContent = '1 · Reset to 0 visitors (press twice)'; }
    else { resetArmed = performance.now(); $('opReset').textContent = '1 · Press again within 3 s to reset'; } }
  function backupData() { const d = world.snapshotData(); return { exported: d.savedAt, note: 'CLOSER world backup — no birthdays are kept', visitors: d.people.map(p => ({ id: p.id, name: p.name, code: p.code, pillars: p.chart.pillars, term: p.chart.term || null, useful: p.chart.useful, created: p.created })), snapshot: d }; }
  function opBackup() { const out = backupData(), d = { savedAt: out.exported };
    try { const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'closer-world-backup-' + d.savedAt.replace(/[:.]/g, '-') + '.json'; a.click(); } catch (e) {}
    fetch('/api/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) }).catch(() => {}); }
  function opStatus() { if (op.style.display !== 'block') return; const s = world.stats(), up = (performance.now() - started) / 1000;
    $('opStatus').textContent = `fps ${world.dbg.fps.toFixed(0)} · frame ${world.dbg.frameMs.toFixed(1)} ms · lod ${s.lod}\npeople: grey ${s.grey} · aura ${s.aura}/${world.CFG.auraCap}\nqueue ${s.queue} · held ${s.held}\nstage ${s.stage}\nteaser ${s.teaser ? 'playing' : 'idle'}\nuptime ${Math.floor(up / 60)} min · errors ${s.errors}\nsound ${sound.on ? 'on' : 'off'}`; }
  $('opReset').onclick = opReset; $('opBackup').onclick = opBackup; $('opTeaser').onclick = () => world.playTeaser(); $('opClose').onclick = () => opOpen(false);
  addEventListener('keydown', e => {
    if (e.shiftKey && e.altKey && e.code === 'KeyO') { opOpen(op.style.display !== 'block'); e.preventDefault(); return; }
    if (e.key === '`' && !e.repeat) tickHeld = performance.now();
    if (e.key === '`' && e.repeat && tickHeld && performance.now() - tickHeld > 3000) { opOpen(true); tickHeld = 0; }
    if (op.style.display === 'block') { if (e.key === '1') opReset(); if (e.key === '2') opBackup(); if (e.key === '3') world.playTeaser(); if (e.key === 'Escape') opOpen(false); return; }
    if (e.key === 'd' || e.key === 'D') world.dbg.on = !world.dbg.on;
    if (e.key === 's' || e.key === 'S') sound.toggle();
    if (world.W.teaser.on) return;   // no interaction while the teaser plays
    if (e.key === 'n' || e.key === 'N') testArrival();
  });
  addEventListener('keyup', e => { if (e.key === '`') tickHeld = 0; });

  // ── operator keys, Shift+Alt+… (js/operator-keys.js · docs/OPERATOR-KEYS.md). T, L and R also reach the camera screen. ──
  const shared = act => adminCh.post({ type: 'op', act, from: 'world' });
  const backupNow = () => fetch('/api/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(backupData()), keepalive: true }).catch(() => {});   // keepalive: C reloads right after (QA 10 Dec)
  // (9 Dec 20:19) the world also leaves a backup on the computer every 5 minutes when its people changed, so a new profile or a lost
  // browser store still finds the latest crowd (the browser's own save, every 3 s, stays the first choice when it is newer)
  let lastBack = ''; setInterval(() => { try { const ps = world.snapshotData().people || [], sig = ps.length + ':' + (ps.length ? ps[ps.length - 1].id : ''); if (sig !== lastBack && world.W.t > 60){ lastBack = sig; backupNow(); } } catch (_) {} }, 5 * 60 * 1000);
  async function loadLatest() {
    Object.assign(settings, loadSettings()); world.applyVnew(settings.vnew || {}); setVolume();
    const local = storage.load(); let server = null;
    try { const r = await fetch('/api/backup', { cache: 'no-store' }); if (r.ok) server = (await r.json()).snapshot || null; } catch (e) {}
    const pick = server && (!local || String(server.savedAt) > String(local.savedAt)) ? server : local;
    return pick && world.restoreSnapshot(pick) ? `Loaded the latest data (${pick === server ? 'server backup' : 'this browser'}, ${pick.savedAt.slice(0, 16).replace('T', ' ')})` : 'Settings reloaded · no saved world found';
  }
  var runOp = bindOperatorKeys({
    teaser: ({ remote }) => { if (!remote) shared('teaser'); world.playTeaser(); return remote ? null : 'Teaser playing'; },
    zero: ({ remote }) => { if (!remote) shared('zero'); return remote ? null : 'Zeroing the camera on the empty room…'; },   // the Aurascope does it (9 Dec 22:26)
    latest: ({ remote }) => { if (!remote) shared('latest'); loadLatest().then(t => remote || toastLater(t)); return remote ? null : 'Loading the latest data…'; },
    /* (Hayeon, 9 Dec 11:57) the world's backup goes first, then today's record folder is set aside on the server (data/_set-aside/…) and
       the day starts empty — nothing is deleted. Whichever screen the keys were pressed on, the world does this once. */
    reset: ({ remote }) => { if (!remote) shared('reset'); backupNow().finally(() => fetch('/api/set-aside', { method: 'POST' }).then(r => r.json()).then(j => toastLater('Today\'s record set aside → data/_set-aside/' + j.folder)).catch(() => {}));
      storage.clear(); world.reset({ seed: Date.now() % 100000 }); return remote ? null : 'Restarted from 0 visitors · today\'s record set aside (nothing deleted)'; },
    test: () => { testArrival(); return 'A random test visitor is arriving'; },
    clear: () => { Promise.race([backupNow(), new Promise(r => setTimeout(r, 1500))]).then(() => clearAndRestart('world.html' + location.search + (location.search ? '&' : '?') + 'fresh=1', KEEP_ON_CLEAR)); return 'Clearing the cache and restarting…'; },   // (QA 10 Dec) keeps ?side= ?sound= ?theme=: the reload used to lose the TV's sound output
  }, { title: 'World' });
  const toastLater = t => import('./operator-keys.js').then(m => m.toast(t));

  // ── exports: deterministic, with scripted arrivals (?script=1, window.renderKV) ──
  const SCRIPT = () => [[5, { id: 's1', name: 'a river at noon', birthday: '1995-03-12' }], [26, { id: 's2', name: 'first frost', birthday: '1989-07-23' }], [28.5, { id: 's3', name: 'a quiet lamp', birthday: '1999-08-03' }],
    [31, { id: 's4', name: 'morning field', birthday: '2001-05-20' }], [33.5, { id: 's5', name: 'the jewel', birthday: '1993-10-09' }], [36, { id: 's6', name: 'salt wind', birthday: '1986-01-15' }]];
  const scripted = () => { world.reset({ seed: 2026, script: SCRIPT(), residents: 8 }); world.CFG.auraCap = 12; world.W.autoTeaser = false; world.W.exportMode = true; };
  function simTo(t) { if (!world.W || !world.W.exportMode || t < world.W.t) scripted(); while (world.W.t < t - 1e-6) world.step(Math.min(1 / 30, t - world.W.t)); }
  window.renderKV = (c, scale, t, grain = true) => { window.__exporting = true; simTo(t); c.width = UW * scale; c.height = UH * scale; const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0);
    world.drawScene(g, t, scale);
    if (grain) { const img = g.getImageData(0, 0, c.width, c.height), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0); }
    world.drawFooter(g); };
  window.__world = world; window.__enter = m => world.enter(m);

  // ── the live loop: fixed step 30 Hz, draw ≤ 60 fps, watchdog, level of detail ──
  const cv = document.getElementById('kv'); cv.width = UW; cv.height = UH;
  // 7 Dec (Hayeon: "최소 65인치 4K … 월드 속 캐릭터들 해상도 낮아보이지 않게 제대로 작은 점까지"): the canvas is drawn at the panel's own
  // pixels, up to 3840 × 2160 (RS = 2), not at 1920 × 1080 stretched. If a frame takes too long the resolution steps down by itself,
  // after the level of detail has; ?rs=1 pins the old size.
  let RS = 1; const wantRS = () => Math.max(1, Math.min(2, QS.get('rs') ? +QS.get('rs') : Math.round((cv.clientWidth || innerWidth) * (devicePixelRatio || 1) / UW * 4) / 4));
  let field = null; const fc = document.createElement('canvas');
  const sizeTo = rs => { RS = rs; cv.width = Math.round(UW * RS); cv.height = Math.round(UH * RS); if (field) field.setSize(cv.width, cv.height); };
  // projectors wash colour out: a little lift, done by the GPU (10:41); ?grade=0 turns it off
  // the dark theme for projection (19 Nov): black ground, the colours at full strength
  // (19 Nov 02:18: the world's dark is the point) dark by default; ?theme=light for the paper
  // (27 Nov 16:55, Hayeon after the mid-term: most of the room preferred the bright picture, in the dark too) bright paper by default; ?theme=dark for the black ground
  const dark = QS.get('theme') === 'dark'; setDark(dark); if (dark) { document.documentElement.style.background = document.body.style.background = '#040508'; }
  initWebMap(cv);   // projection mapping in the browser (Shift+Option+M) — js/web-map.js, 20 Nov
  const grade = QS.get('grade') !== '0'; if (grade) cv.style.filter = dark ? 'saturate(1.3) contrast(1.08) brightness(1.06)' : 'saturate(1.25) contrast(1.05)'; world.setClearPaper(grade);
  const g0 = cv.getContext('2d'); const started = performance.now();
  // the field of qi (js/qi-field.js, 7 Dec): fine threads of colour drawn by the auras in the room, as the ground under everyone;
  // ?field=0 turns it off; not on the dark theme
  // the ground: the aura-orb field (Hayeon 13:05). ?field=ink: aura ink (js/aura-ink.js, 7 Dec, judged too busy at 14:19); ?field=threads
  const fk = QS.get('field');
  // (15:04, Hayeon: "왜 저 그래픽이 상시 진행중 … 회색개체랑 같이 진행되면 안되고 돌아가면서 나와야") no colour field under the walking world any more:
  // the world is its own paper picture again, and the aura graphic is only the quiet-moment screen (js/idle-screen.js). ?field=orbs | ink | threads to see the tries.
  if (fk && fk !== '0' && !dark){ try { field = fk === 'ink' ? createAuraInk(fc, { fixed: [UW, UH], orbs: false }) : createQiField(fc, { mode: 'world', fixed: [UW, UH], style: fk === 'threads' ? 'threads' : 'orbs', calm: fk !== 'busy' }); }   /* Hayeon 14:19: the ink was too busy — back to the orb field she liked (13:05) */
    catch (e) { console.warn('[world] field off', e); field = null; }
    if (field) world.setUnderlay(g => g.drawImage(fc, 0, 0, UW, UH)); }
  window.__fieldWarm = n => { if (field) for (let i = 0; i < n; i += 6){ field.setSources(world.fieldSources(world.W.t, 32)); if (field.setPushers){ field.setPushers(world.fieldPushers()); field.setStream(world.fieldStream()); } field.frame(1 / 60, field.setPushers ? 6 : 1); } };   // tests and stills: the trails as they are after n frames at 60 fps
  sizeTo(wantRS()); addEventListener('resize', () => sizeTo(wantRS()));
  if (QS.get('script') === '1') scripted();
  // (27 Nov 14:04, Hayeon: "아무도 없을 때의 작품이 안 예뻐") ?demo=N opens the world with N sample Auravatars made from generated charts — no visitor data — so an empty room can be shown full
  else if (+QS.get('demo') > 0) world.reset({ seed: Date.now() % 100000, residents: Math.min(60, +QS.get('demo')) });
  else if (QS.get('fresh') === '1' || !world.restoreSnapshot()) world.reset({ seed: Date.now() % 100000 });
  /* (Hayeon, 9 Dec 20:19: "재부팅 시 / 시간이 많이 지나도 따로 초기화 안 했으면 최근 데이터로 불러오기") on opening, after this browser's own save,
     the server's backup is asked too, and the newer of the two is the world — so a reboot, a new browser profile or a cleared cache
     still opens on the latest crowd. Only Shift+Option+R (or ?fresh=1) starts from nobody. */
  if (QS.get('fresh') !== '1' && !(+QS.get('demo') > 0) && QS.get('script') !== '1') (async () => { try {
    const local = storage.load(), r = await fetch('/api/backup', { cache: 'no-store' }); if (!r.ok) return; const server = (await r.json()).snapshot;
    const arrived = world.W.pending.length || world.W.people.some(p => p.pend || (p.isNew && p.born > 0));   // (QA 10 Dec) a visitor who came in these first seconds is not thrown away
    if (server && (!local || String(server.savedAt) > String(local.savedAt)) && world.W.t < 30 && !arrived) world.restoreSnapshot(server); } catch (_) {} })();
  if (QS.has('debug')) world.dbg.on = true;
  const fpsCap = QS.get('fps') === '0' ? 0 : 1000 / 61;
  let prev = performance.now(), acc = 0, last = 0, fpsT = performance.now(), frames = 0;
  // the quiet-moment screen (Hayeon 14:38): when the camera has been empty a few minutes and nothing is arriving, the TV shows the layered
  // auras of whoever is in the world now; it goes the moment anyone comes
  mountIdle({ role: 'world', caption: '', onFlash: sec => world.holdArrivals(sec),   /* (Hayeon, 8 Dec 14:14: "하단부 제목 안 뜨게 · 그냥 움직이는 회화 작품인 것마냥") no title on the big TV's quiet screen */
    quiet: () => { const s = world.stats(); return !s.queue && !s.held; },
    teaser: { play: () => world.playTeaser(), on: () => world.W.teaser.on, auto: v => { if (!v){ if (world.W.autoTeaser !== false || world.W._autoPrev === undefined) world.W._autoPrev = world.W.autoTeaser; world.W.autoTeaser = false; } else { world.W.autoTeaser = world.W._autoPrev; world.W._autoPrev = undefined; } } },
    people: () => world.W.people.filter(p => p.kind === 'aura' && p.day).map(p => ({ day: p.day, month: p.month, age: world.W.t - (p.born || 0) })),
    sinceArrival: () => { let m = 1e9; for (const p of world.W.people) if (p.kind === 'aura' && p.isNew !== undefined && p.born > 0) m = Math.min(m, world.W.t - p.born); return m; } });
  const loop = now => {
    requestAnimationFrame(loop); if (window.__exporting) return;
    if (now - last < fpsCap) return; const dt = Math.min(.25, (now - prev) / 1000); prev = now; last = now;
    try {
      acc += dt; while (acc >= 1 / 30) { world.step(1 / 30); acc -= 1 / 30; }
      if (field){ try { field.setSources(world.fieldSources(world.W.t, 32)); if (field.setPushers){ field.setPushers(world.fieldPushers()); field.setStream(world.fieldStream()); } else field.setLevel(world.fieldBusy() ? .6 : 1); field.frame(dt); }
        catch (e) { console.warn('[world] field stopped', e); field = null; world.setUnderlay(null); } }
      const t0 = performance.now(); g0.setTransform(RS, 0, 0, RS, 0, 0); world.drawScene(g0, world.W.t, RS); world.drawFooter(g0); world.dbg.frameMs = world.dbg.frameMs * .9 + (performance.now() - t0) * .1;
    } catch (err) {   // watchdog: log; restore the last snapshot; if it keeps failing, free the stage only
      console.error('[world] frame error', err); const W = world.W; W.errors.push(performance.now()); W.errors = W.errors.filter(x => performance.now() - x < 10000);
      if (W.errors.length >= 3) world.recover(); else { const errs = W.errors; if (world.restoreSnapshot()) world.W.errors = errs; }
      try { if (g0.reset) g0.reset(); else { g0.globalCompositeOperation = 'source-over'; g0.filter = 'none'; g0.globalAlpha = 1; g0.shadowBlur = 0; } } catch (_) {}   // (QA 10 Dec) a throw mid-figure left multiply/filter on: every later frame drew nothing visible
      acc = 0;
    }
    frames++; if (now - fpsT > 1000) { world.dbg.fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; opStatus();
      const W = world.W; if (world.dbg.frameMs > 13 && W.lod < 2) W.lod++; else if (world.dbg.frameMs < 7 && W.lod > 0) W.lod--;
      else if (!QS.get('rs') && world.dbg.frameMs > 13 && W.lod >= 2 && RS > 1) sizeTo(Math.max(1, RS - .25)); else if (world.dbg.frameMs < 6 && W.lod === 0 && RS < wantRS()) sizeTo(Math.min(wantRS(), RS + .25)); }
  };
  requestAnimationFrame(loop);
  return world;
}
