/* 氣色 — each screen's sound from its own TV (Hayeon, 8 Dec 15:21: "사운드는 월드쪽은 큰티비에서, 카메라쪽은 작은티비에서").
   A classic script, loaded before Tone.js: every AudioContext and every <audio> on the page is sent to the output whose name contains
   ?sound=… (scripts/start-mac.command passes each window its screen's name, e.g. &sound=LG). Without ?sound, or if no output matches,
   the Mac's own sound output is used as before. window.__soundOut says what happened (also in the console). */
(function () {
  const want = (new URLSearchParams(location.search).get('sound') || '').trim().toLowerCase();
  const st = window.__soundOut = { want, id: '', label: '', note: want ? 'looking' : 'system output' };
  if (!want || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  let found = null;
  const pick = async () => {
    let outs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput');
    if (outs.every(d => !d.label)){   // names are only shown once the page may use a microphone (the kiosk accepts on its own)
      try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); } catch (_) {}
      outs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput'); }
    const d = outs.find(o => o.deviceId !== 'default' && o.deviceId !== 'communications' && o.label.toLowerCase().includes(want));
    if (d){ st.id = d.deviceId; st.label = d.label; st.note = 'sound → ' + d.label; }
    else st.note = 'no output named "' + want + '" — using the Mac output (have: ' + outs.map(o => o.label).filter(Boolean).join(' · ') + ')';
    console.info('[sound]', st.note); return st.id; };
  const ready = () => found || (found = pick().catch(e => { st.note = 'error ' + e; return ''; }));
  const sink = async x => { const id = await ready(); if (id && x.setSinkId) try { await x.setSinkId(id); } catch (e){ st.note += ' · setSinkId failed: ' + (e && e.name); } };
  const AC = window.AudioContext;
  if (AC){ const Routed = class extends AC { constructor(...a){ super(...a); sink(this); } }; window.AudioContext = Routed; window.webkitAudioContext = Routed; }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a){ if (this.__sunk) return play.apply(this, a); this.__sunk = true;
    return sink(this).then(() => play.apply(this, a)); };
  navigator.mediaDevices.addEventListener && navigator.mediaDevices.addEventListener('devicechange', () => { found = null; });   // a TV switched on again: look again for the next sound
  ready();
})();
