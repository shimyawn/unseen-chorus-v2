// Unseen Chorus v2 — link between the two windows (aura.html → world.html).
// BroadcastChannel with a localStorage fallback, as in v0.3 / v0.4. Same Chrome, same origin,
// no server. Swappable for Supabase later without touching the pages.
// Privacy (CLAUDE.md): only the spirit, clothing and hair colour values, one movement word, body ratio,
// seed and pair id cross windows. Never an image, a face or a skin tone.
import { STEM } from './elements.js';

export const CHANNEL = 'unseen-chorus';

/**
 * const ch = createChannel({ onMessage: m => … });  ch.post({ type: 'arrival', … })
 * Storage keys: `${name}-msg` (aura → world), `${name}-city` (world → aura hello).
 */
// 19 Nov (TouchDesigner): every message also goes to scripts/serve.py (/api/relay, this computer only, memory only), and a page
// opened with ?relay=1 listens there instead of — or as well as — BroadcastChannel. That is how world.html inside TouchDesigner's
// Web Render TOP (a browser of its own) still hears aura.html running in Chrome.
const HTTP = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
const LISTEN_RELAY = HTTP && new URLSearchParams(location.search).get('relay') === '1';
const ME = Math.random().toString(36).slice(2, 10);
export function createChannel({ name = CHANNEL, onMessage = null } = {}){
  let bc = null, timer = 0, since = -1, seen = new Set();
  try { if (!LISTEN_RELAY) bc = new BroadcastChannel(name); } catch (e){}
  const handle = m => { if (!m || !m.type || !onMessage) return; if (m._id) { if (seen.has(m._id)) return; seen.add(m._id); if (seen.size > 500) seen = new Set([...seen].slice(-200)); } onMessage(m); };
  if (LISTEN_RELAY) {
    const poll = async () => {
      try { const r = await fetch(`/api/relay?since=${since}`, { cache: 'no-store' }); if (r.ok) { const d = await r.json();
        if (since >= 0) for (const m of d.msgs || []) if (m._from !== ME) handle(m); since = d.seq; } } catch (_){}
      timer = setTimeout(poll, 250);
    };
    poll();
  }
  if (bc) bc.onmessage = e => handle(e.data);
  const onStorage = e => {
    if (e.key !== name + '-msg' && e.key !== name + '-city') return;
    try { handle(JSON.parse(e.newValue)); } catch (_){}
  };
  if (typeof addEventListener === 'function') addEventListener('storage', onStorage);
  return {
    post(msg){
      msg.sentAt = Date.now(); msg._from = ME; msg._id = ME + '-' + msg.sentAt + '-' + Math.random().toString(36).slice(2, 6);
      if (bc) bc.postMessage(msg);
      try { localStorage.setItem(name + '-msg', JSON.stringify(msg)); } catch (_){}   // fallback via the storage event
      if (HTTP) fetch('/api/relay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg), keepalive: true }).catch(() => {});
      return msg;
    },
    close(){ clearTimeout(timer); if (bc) bc.close(); if (typeof removeEventListener === 'function') removeEventListener('storage', onStorage); },
  };
}

/**
 * The arrival message (PLAN §8-2), plus the v0.4 fields its world reads (tag, relEn, relKo).
 * stem: '壬' · ratio: { 水: .62, … } · bw: shoulder width ÷ frame width · time: '14:32'
 * pairId: shared by two people who left while connected · rel: relation(a, b) result or null
 */
export function arrivalMessage({ id, stem, ratio, bw, time, pairId = null, rel = null, now = new Date(), name = null, code = null, no = null, shirt = null, accent = null, hair = null, motion = null }){
  const st = STEM[stem], c = st.aura[0];
  const round = v => v ? { h: Math.round(v.h), s: Math.round(v.s), l: Math.round(v.l) } : null;
  return {
    type: 'arrival',
    id,
    stem, element: st.element, yin: st.yin,
    ratio: Object.fromEntries(Object.entries(ratio || { [st.element]: 1 }).map(([e, v]) => [e, Math.round(v * 100) / 100])),
    color: { h: c.h, s: c.s, l: c.l },
    seed: Math.floor(Math.random() * 1e6),
    bw: Math.round(Math.max(.85, Math.min(1.2, .9 + ((bw || .2) / .2 - 1) * .2)) * 100) / 100,   // sprite width in the world (v0.4)
    partner: pairId,
    relation: rel ? rel.type : null,
    relationId: rel ? rel.id : null,
    relEn: rel ? rel.text.en : null,
    relKo: rel ? rel.text.ko : null,
    tag: name ? `${st.hanja} ${name}` : `${st.hanja} ${time}`,
    // Version B: what makes this resident recognisable. Colour values and one movement word only.
    name, code, no, shirt: round(shirt), accent: round(accent), hair: round(hair), motion,
    at: now.toISOString(),
  };
}

/**
 * Version NEW: the message aura.html sends when a visitor walks into the world.
 * chart: SAJU.chart(y, m, d) — three pillars, the solar term, balance, strength, useful element.
 *        The birthday itself never leaves aura.html (the pillars are sent, not the date).
 * Without a birthday (stand still / clothing colour), chart is null and only `stem` is known.
 * pairId: shared by two people who were connected at the camera when they left.
 */
export function enterMessage({ id, name = null, code = null, no = null, chart = null, stem = null, pairId = null, shirt = null, accent = null, hair = null, motion = null, photo = false, now = new Date() }){
  const round = v => v ? { h: Math.round(v.h), s: Math.round(v.s), l: Math.round(v.l) } : null;
  const c = chart ? { year: chart.pillars.year, month: chart.pillars.month, day: chart.pillars.day, term: chart.term, useful: chart.useful, strong: chart.strong,
    balance: Object.fromEntries(Object.entries(chart.balance).map(([e, v]) => [e, Math.round(v * 100) / 100])) } : null;
  return { type: 'enter', v: 'new', id, name, code, no, chart: c, stem: c ? c.day[0] : stem, pairId, shirt: round(shirt), accent: round(accent), hair: round(hair), motion, photo: !!photo, at: now.toISOString() };
}
