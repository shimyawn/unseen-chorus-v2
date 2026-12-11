// 氣色 — where things live (2 Dec, docs/FLOW.md). One place for the two addresses every screen needs.
//   page:  the visitor's page (me.html) as it is hosted for phones. The one QR points here.
//   cloud: the record service (cloud/worker.js on Cloudflare). '' = this computer's own stand-in (scripts/serve.py /cloud),
//          used for tests and when the show runs without internet.
// The exhibition screens can override both with ?page= / ?cloud= and admin.html (saved per computer).
// The PHONE page cannot (security review, 2 Dec): a link with ?cloud=evil would hand the visitor's key to another server. On a phone
// the service is QI_DEFAULTS.cloud, written here before me.html is put online; '' is allowed only when the page itself is served by
// the exhibition computer (localhost or a private network address), where '' means that computer's stand-in.
export const QI_DEFAULTS = { page: 'https://shimyawn.github.io/unseen-chorus-v2/me.html', cloud: 'https://qi-record.shimyeon.workers.dev',
  plaza: '' };   // 11 Dec: the Auraverse (docs/AURAVERSE.md). '' = closed: me.html shows no way in. Put the wss:// address of cloud/plaza-worker.js here once it is deployed   // 6 Dec: GitHub Pages (main). To move to shimhayeon.com/qi, change it here and in admin   // ← put the Worker address in `cloud` before hosting me.html (cloud/README.md)
const PRIVATE = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-z0-9-]+\.local)$/i;
export function qiConfig({ phone = false } = {}){
  if (phone){ const cloud = String(QI_DEFAULTS.cloud || '').replace(/\/+$/, '');
    // null = no safe record service from here: the page must not ask for the record at all
    // 7 Dec: a page served by the exhibition computer itself (tests, a phone on the venue network) reads that computer ('' = its
    // stand-in); visitors open the hosted page, which reads the record service.
    if (PRIVATE.test(location.hostname)) return { page: QI_DEFAULTS.page, cloud: '' };
    return { page: QI_DEFAULTS.page, cloud: cloud && /^https:\/\//.test(cloud) ? cloud : null }; }
  const q = new URLSearchParams(location.search); let saved = {};
  try { saved = JSON.parse(localStorage.getItem('qi-config') || '{}') || {}; } catch (_) {}
  const pick = k => q.get(k) ?? saved[k] ?? QI_DEFAULTS[k];
  return { page: pick('page'), cloud: String(pick('cloud') || '').replace(/\/+$/, '') }; }
