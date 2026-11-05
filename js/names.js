// Unseen Chorus — Version B: a name typed on a phone. No dependencies: name.html loads this file on the visitor's phone.
// The phone checks for a friendly message; aura.html and world.html check again, because only they decide
// what appears on the wall.
// The code now opens a visitor's photo, so it is long and comes from the crypto generator: it must not be guessable.
export const NAME_RULES = { maxChars: 12, codeLength: 14, pollMs: 2000 };

// Common insults only, English and Korean, compared after removing spaces and symbols.
// A list can't catch everything, so the operator can always reset a name in admin.html.
const BLOCKED = [
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'rape', 'nazi', 'hitler',
  '씨발', '시발', '씨팔', '시팔', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '좆', '존나', 'ㅈㄴ', '개새끼', '새끼', '지랄', 'ㅈㄹ', '창녀', '걸레', '보지', '자지', '니미', '느금', '한남', '김치녀', '일베',
];
const squash = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** raw text → the name to show, or null if it can't be used */
export function cleanName(raw, R = NAME_RULES){
  if (typeof raw !== 'string') return null;
  const s = raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}<>&"'`\\]/gu, '').replace(/\s+/g, ' ').trim();
  const letters = Array.from(s);
  if (!letters.length || letters.length > R.maxChars || !/[\p{L}\p{N}]/u.test(s)) return null;
  const flat = squash(s);
  if (BLOCKED.some(w => flat.includes(w))) return null;
  return s;
}
/** a short code that ties a phone to one visitor; carries nothing about them */
export function newNameCode(R = NAME_RULES, random = cryptoRandom){
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  for (let i = 0; i < R.codeLength; i++) s += abc[Math.floor(random() * abc.length)];
  return s;
}
function cryptoRandom(){ return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32; }
/** text → safe inside innerHTML */
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Screens only: follow what phones ask for through scripts/serve.py. onName(code, name) gets only usable names;
 * on.enter(code), on.dance(code), on.birth(code, { stem }) and on.watching(codes) are optional. Without that server (or with phones off)
 * this quietly does nothing, and the automatic name stays. Polls one at a time, so a slow answer can't pile up.
 */
export function followNames(onName, on = {}, R = NAME_RULES){
  let since = null, busy = false;
  const tick = async () => {
    if (busy) return; busy = true;
    try {
      const res = await fetch(`/api/names?since=${since ?? 0}`); if (!res.ok) return;
      const data = await res.json();
      if (since !== null) for (const n of data.names){
        if ((n.kind || 'name') === 'name'){ const name = cleanName(n.name); if (name) onName(n.code, name); }
        else if (on[n.kind]) on[n.kind](n.code, n);
      }
      since = data.seq;
      if (on.watching) on.watching(data.watching || []);
    } catch (_){} finally { busy = false; }
  };
  tick(); return setInterval(tick, R.pollMs);
}
/**
 * Screens only: tell a visitor's phone something. Fire and forget: a phone is never worth stalling a screen for.
 * News goes in batches, so a hundred phones cost one request a third of a second, not a hundred.
 */
const phoneNews = new Map(); let newsTimer = null, newsBusy = false;
function sendNews(){
  newsTimer = null; if (newsBusy || !phoneNews.size) return;
  const items = [...phoneNews].map(([code, fields]) => ({ code, ...fields })); phoneNews.clear(); newsBusy = true;
  fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) }).catch(() => {}).finally(() => { newsBusy = false; if (phoneNews.size && !newsTimer) newsTimer = setTimeout(sendNews, 300); });
}
export function tellPhone(code, fields){
  if (!code) return;
  phoneNews.set(code, { ...(phoneNews.get(code) || {}), ...fields });
  if (!newsTimer) newsTimer = setTimeout(sendNews, 300);
}
/** Screens only: one line in the exhibition's record (scripts/serve.py). No birth date, ever. */
export function recordVisit(fields){
  fetch('/api/record', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields), keepalive: true }).catch(() => {});
}
/** Screens only: where a phone can reach this computer, or null */
export async function phoneAddress(){
  try { const res = await fetch('/api/lan'); if (!res.ok) return null; const d = await res.json(); return d.ip ? `http://${d.ip}:${d.port}` : null; } catch (_){ return null; }
}
