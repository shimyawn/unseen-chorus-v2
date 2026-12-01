// 氣色 — where things live (2 Dec, docs/FLOW.md). One place for the two addresses every screen needs.
//   page:  the visitor's page (me.html) as it is hosted for phones. The one QR points here.
//   cloud: the record service (cloud/worker.js on Cloudflare). '' = this computer's own stand-in (scripts/serve.py /cloud),
//          used for tests and when the show runs without internet.
// Both can be overridden with ?page= and ?cloud= on any page, and in admin.html (saved per computer).
export const QI_DEFAULTS = { page: 'https://shimhayeon.com/qi/', cloud: '' };
export function qiConfig(){ const q = new URLSearchParams(location.search); let saved = {};
  try { saved = JSON.parse(localStorage.getItem('qi-config') || '{}') || {}; } catch (_) {}
  const pick = k => q.get(k) ?? saved[k] ?? QI_DEFAULTS[k];
  return { page: pick('page'), cloud: String(pick('cloud') || '').replace(/\/+$/, '') }; }
