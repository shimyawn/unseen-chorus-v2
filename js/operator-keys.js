// CLOSER — Version NEW: the operator's keys, the same on the camera screen (aura.html) and the world (world.html). Hayeon, 9 Nov.
// Every key is Shift + Option (Alt) + a letter, so it never collides with a visitor typing a name or a birthday on the keypad.
// e.code is used, not e.key: on a Mac, Option + a letter types a special character.
// The manual: docs/OPERATOR-KEYS.md (keep the two in step).
//
//   Shift+Alt+T  play the teaser (both windows)          Shift+Alt+L  load the latest data (both windows)
//   Shift+Alt+R  restart from 0 visitors, press twice     Shift+Alt+N  a random test visitor
//   Shift+Alt+F  fullscreen                               Shift+Alt+X  leave fullscreen (Esc also works)
//   Shift+Alt+A  open the admin page                      Shift+Alt+C  clear the cache and restart, press twice
//   (aura only) Shift+Alt+U  webcam picture upside down → turn it half a turn (kept)
//   Shift+Alt+H  show / hide this list                    (world only) Shift+Alt+O  the operator menu
// R sends a backup, then moves today's record folder (data/<day>/) to data/_set-aside/<day>-<time>/ and starts empty (9 Dec). C keeps the record.

export const KEYS = [
  ['T', 'teaser', 'Play the teaser — on both screens'],
  ['L', 'latest', 'Load the latest data (settings; the world: the newest saved state) — on both screens'],
  ['R', 'reset', 'Start the day fresh — press twice within 3 s: 0 visitors, today\'s record moved to data/_set-aside/ (nothing deleted)'],
  ['Z', 'zero', 'Zero the camera on the empty room (영점): with nobody in front, the room as it is now is learned; anything there is never taken for a person or a QR'],
  ['F', 'full', 'Fullscreen (no browser bars)'],
  ['X', 'exitFull', 'Leave fullscreen (Esc also works)'],
  ['A', 'admin', 'Open the admin page (a new tab)'],
  ['N', 'test', 'A random test visitor'],
  ['C', 'clear', 'Clear the cache and restart from scratch — press twice within 3 s (settings and backups are kept)'],
  ['H', 'help', 'Show / hide this list of keys'],
];
const BY_CODE = Object.fromEntries(KEYS.map(([k, act]) => ['Key' + k, act]));
const TWICE = new Set(['reset', 'clear']);

let toastEl = null, helpEl = null, toastTimer = 0;
const css = 'position:fixed;z-index:99999;font:500 14px/1.5 "IBM Plex Mono",ui-monospace,monospace;color:#141824;background:rgba(246,244,239,.94);border:1px solid rgba(20,24,36,.18);border-radius:12px;box-shadow:0 6px 30px rgba(20,24,36,.18);';
export function toast(text, ms = 2600) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.style.cssText = css + 'left:50%;bottom:28px;transform:translateX(-50%);padding:10px 18px;pointer-events:none;white-space:pre;'; document.body.append(toastEl); }
  toastEl.textContent = text; toastEl.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, ms);
}
function toggleHelp(title) {
  if (!helpEl) {
    helpEl = document.createElement('div'); helpEl.style.cssText = css + 'left:50%;top:50%;transform:translate(-50%,-50%);padding:22px 28px;max-width:760px;';
    const h = document.createElement('div'); h.textContent = `${title} · operator keys (Shift + Option/Alt + …)`; h.style.cssText = 'font-weight:600;margin-bottom:10px;'; helpEl.append(h);
    for (const [k, , what] of KEYS) { const row = document.createElement('div'); row.textContent = `Shift+Alt+${k}   ${what}`; helpEl.append(row); }
    document.body.append(helpEl); return;
  }
  helpEl.style.display = helpEl.style.display === 'none' ? 'block' : 'none';
}

export const enterFullscreen = () => { const d = document.documentElement; return (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : Promise.reject()).catch(() => toast('Fullscreen was refused — click the page once, then press the key again.')); };
export const exitFullscreen = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };

/**
 * Clear what this browser keeps for the piece, except the operator's settings (and anything listed in keep), then reload `to`.
 * The server's record and backups live on disk (data/), not here, so they are untouched.
 */
/** what Shift+Alt+C must keep: the operator's settings, the day's visitor numbers, the year-long face memory (QA 10 Dec: it was wiped,
 * from either screen, since both share the browser's store) and the camera's mount settings (half-turn, rotation) */
export const KEEP_ON_CLEAR = ['uc-settings-b3', 'uc-day-count', 'uc-anon-count', 'qi-face-mem', 'qi-face-mem-aside', 'qi-face-mean', 'qi-cam-flip', 'qi-cam-rotate', 'qi-bg'];   // qi-bg: the empty room (Shift+Alt+Z), QA 10 Dec
export async function clearAndRestart(to, keep = KEEP_ON_CLEAR) {
  try { const saved = keep.map(k => [k, localStorage.getItem(k)]); localStorage.clear(); saved.forEach(([k, v]) => { if (v != null) localStorage.setItem(k, v); }); } catch (e) {}
  try { sessionStorage.clear(); } catch (e) {}
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
  try { if (indexedDB.databases) for (const d of await indexedDB.databases()) if (d.name) indexedDB.deleteDatabase(d.name); } catch (e) {}
  location.replace(to);
}

/**
 * Bind the keys. actions: { teaser, latest, reset, test, clear, admin? } → functions (missing ones say "not on this screen").
 * title: the screen's name in the key list. Returns the dispatcher, so a message from the other window can run an action.
 */
export function bindOperatorKeys(actions, { title = 'CLOSER' } = {}) {
  const armed = {};
  const run = (act, { remote = false } = {}) => {
    if (act === 'help') return toggleHelp(title);
    if (act === 'full') return enterFullscreen();
    if (act === 'exitFull') return exitFullscreen();
    if (act === 'admin' && !actions.admin) { window.open('admin.html', 'closer-admin'); return toast('Admin page opened in a new tab'); }
    if (TWICE.has(act) && !remote) {
      const now = performance.now(); if (!(now - (armed[act] || -1e9) < 3000)) { armed[act] = now; return toast(act === 'reset' ? 'Restart from 0 visitors? Press Shift+Alt+R again within 3 s.' : 'Clear the cache and restart? Press Shift+Alt+C again within 3 s.', 3000); }
      armed[act] = 0;
    }
    const f = actions[act]; if (!f) return toast(`${act}: not on this screen`);
    try { const msg = f({ remote }); if (typeof msg === 'string') toast(msg); } catch (e) { console.warn('operator key', act, e); toast(`${act}: failed — see the console`); }
  };
  addEventListener('keydown', e => {
    if (!(e.shiftKey && e.altKey) || e.ctrlKey || e.metaKey) return;
    const act = BY_CODE[e.code]; if (!act) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) run(act);
  }, { capture: true });
  return run;
}
