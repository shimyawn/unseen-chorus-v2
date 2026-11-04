// Unseen Chorus — Version B: a name typed on a phone. No dependencies: name.html loads this file on the visitor's phone.
// The phone checks for a friendly message; aura.html and world.html check again, because only they decide
// what appears on the wall.
export const NAME_RULES = { maxChars: 12, codeLength: 6, pollMs: 2000 };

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
export function newNameCode(R = NAME_RULES, random = Math.random){
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  for (let i = 0; i < R.codeLength; i++) s += abc[Math.floor(random() * abc.length)];
  return s;
}
/** text → safe inside innerHTML */
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Screens only: follow the names arriving at scripts/serve.py. onName(code, name) gets only usable names.
 * Without that server (or with phone naming off) this quietly does nothing, and the automatic name stays.
 */
export function followNames(onName, R = NAME_RULES){
  let since = null;
  const tick = async () => {
    try {
      const res = await fetch(`/api/names?since=${since ?? 0}`); if (!res.ok) return;
      const data = await res.json();
      if (since !== null) for (const n of data.names){ const name = cleanName(n.name); if (name) onName(n.code, name); }
      since = data.seq;
    } catch (_){}
  };
  tick(); return setInterval(tick, R.pollMs);
}
/** Screens only: where a phone can reach this computer, or null */
export async function phoneAddress(){
  try { const res = await fetch('/api/lan'); if (!res.ok) return null; const d = await res.json(); return d.ip ? `http://${d.ip}:${d.port}` : null; } catch (_){ return null; }
}
