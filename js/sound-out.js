/* 氣色 — each screen's sound from its own TV (Hayeon, 8 Dec 15:21: "사운드는 월드쪽은 큰티비에서, 카메라쪽은 작은티비에서").
   A classic script, loaded before Tone.js: every AudioContext and every <audio> on the page is sent to the output whose name contains
   ?sound=… (scripts/start-mac.command passes each window its screen's name, e.g. &sound=LG). Without ?sound, or until an output matches,
   the Mac's own sound output is used. window.__soundOut says what happened (also in the console and the Aurascope's D panel).
   Names show once this address may use the camera (granted on the Aurascope). No microphone request: that would put a prompt on the
   wall, and the Chrome flag that skips prompts shows an "unsupported command-line flag" bar (8 Dec 15:53).
   (8 Dec 18:03: the camera's sound came from the big TV) the names were not there yet when the page first looked, and it never looked
   again: now it keeps looking (every 2 s for a minute, and when a device comes or goes) and moves everything already playing. */
(function () {
  const want = (new URLSearchParams(location.search).get('sound') || '').trim().toLowerCase();
  const st = window.__soundOut = { want, id: '', label: '', note: want ? 'looking' : 'system output' };
  if (!want || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  const sinks = new Set();   // every context and element made on this page
  const apply = async x => { if (st.id && x.setSinkId && x.__sink !== st.id){ try { await x.setSinkId(st.id); x.__sink = st.id; } catch (e){ st.note = 'sound → ' + st.label + ' · setSinkId failed: ' + (e && e.name); } } };
  let tries = 0, timer = null;
  const pick = async () => { tries++;
    const outs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput');
    const d = outs.find(o => o.deviceId !== 'default' && o.deviceId !== 'communications' && o.label.toLowerCase().includes(want));
    if (d){ if (st.id !== d.deviceId){ st.id = d.deviceId; st.label = d.label; st.note = 'sound → ' + d.label; console.info('[sound]', st.note); for (const x of sinks) apply(x); } return true; }
    st.note = outs.every(o => !o.label) ? 'waiting for the output names (camera permission) — Mac output for now'
      : 'no output named "' + want + '" — Mac output (have: ' + outs.map(o => o.label).filter(Boolean).join(' · ') + ')';
    return false; };
  /* (8 Dec 18:08: still the big TV) Chrome shows sound-output names, and lets a page choose its output, only once the address may use
     the microphone. The Aurascope asks for it once (Allow on its screen, kept by the profile); the microphone is closed straight away.
     The world, at the same address, then sees the names too. */
  let asked = false;
  const askMic = async () => { if (asked || !/aura\.html/.test(location.pathname)) return; asked = true;
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); } catch (e){ st.note = 'microphone not allowed — the TVs cannot be chosen (' + (e && e.name) + ')'; } };
  const keepLooking = () => { if (timer) return; timer = setInterval(async () => { if (await pick().catch(() => false)){ clearInterval(timer); timer = null; } else if (tries > 3) askMic(); }, tries > 30 ? 5000 : 2000); };
  pick().then(ok => { if (!ok) keepLooking(); }).catch(keepLooking);
  navigator.mediaDevices.addEventListener && navigator.mediaDevices.addEventListener('devicechange', () => { tries = 0; pick().then(ok => { if (!ok) keepLooking(); }).catch(() => {}); });   // a TV switched on again
  const AC = window.AudioContext;
  if (AC){ const Routed = class extends AC { constructor(...a){ super(...a); sinks.add(this); apply(this); } }; window.AudioContext = Routed; window.webkitAudioContext = Routed; }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a){ if (!this.__known){ this.__known = true; sinks.add(this); const gone = () => sinks.delete(this); this.addEventListener('ended', gone, { once: true }); this.addEventListener('pause', gone, { once: true }); } return (st.id && this.__sink !== st.id ? apply(this) : Promise.resolve()).then(() => play.apply(this, a)); };
})();
