// 氣色 — the visitor-facing words, as edited in the copy sheet (7 Dec, Hayeon: "이 시트에서 글 수정해서 주면 바로 반영 가능한").
// The code keeps its own first draft of every line; a line that someone rewrote in the sheet lands here and wins.
// Written by scripts/copy-apply.py, never by hand: docs/COPY.md says how a sheet goes in.
//   key → { en?, ko?, zh?, cn? }   (zh = 繁體 · cn = 简体)
//   me.<key> · me.rel.<key> · name.<stem> · words.<stem> · noun.<1-10> · role.<stem> · bless.<id>
// In a template, {n} {a} {b} stand for the name and the two element words; {a:이/가} attaches the Korean particle that fits {a}.
// A list is written with " / " between its parts (the hero's words, which rise one by one) or " · " (the three keywords).
export const COPY = {
};

/** Korean particle: the first form after a final consonant (나무가 / 물이) */
export function josa(w, withC, without){ const c = String(w).charCodeAt(String(w).length - 1); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? withC : without; }

/** a template from the sheet → a function of the same arguments as the line it replaces: tpl('{n}의 아우라', ['n']) */
export function tpl(s, args){
  return (...vals) => { const v = Object.fromEntries(args.map((k, i) => [k, vals[i]]));
    return String(s).replace(/\{(\w)(?::([^/}]*)\/([^}]*))?\}/g, (m, k, a, b) => a === undefined ? (v[k] ?? '') : josa(v[k] ?? '', a, b)); };
}

/** the sheet's line for key in lang, or undefined */
export const copyOf = (key, lang) => (COPY[key] || {})[lang];
