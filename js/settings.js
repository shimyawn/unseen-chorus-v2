// Unseen Chorus v2 — operator settings shared by admin.html, aura.html and world.html.
// Saved in localStorage (same browser), pushed live over the admin channel as { type: 'config', settings }.
export const SETTINGS_DEFAULT = {
  worldVolume: 0.7,
  auraVolume: 0.7,
  maxWalking: 300,      // Version B: older residents are citizen-sized, so many more can stay; beyond this they become stars
  settledCount: 20,     // Version B: the newest N stay larger than citizens
  chorusEveryMin: 5,    // Version B: the grand chorus, often enough that most visitors see one
  chorusNight: true,    // Version B: the city falls to night for the chorus (the light needs the dark)
  glGain: 0.22,         // aura.html TouchDesigner particle layer
  overlay: 0.18,        // aura.html dark film over the camera (≤ 0.2)
  // Visitor flow, seconds
  flow: { listenSec: 8, nextSec: 3, padIdleSec: 8, shotSec: 3, autoSendSec: 60, returnSec: 6 },
  keepPhotos: true,     // a copy of each photo goes into the exhibition's record (Hayeon: all, with a notice on screen and the phone's delete button)
  liveSec: 300,         // how long a phone follows its avatar live, from the moment it enters the world
  // Version NEW (docs/SETTINGS-NEW.md). world.html and aura.html read these; admin.html sets them live.
  vnew: {
    auraCap: 60,          // aura-holders on the wall at once; past it the oldest walks out
    lifetimeMin: 0,       // an aura-holder walks out after this many minutes; 0 = never by age, only the oldest when over auraCap (Hayeon, 9 Dec 20:19: the world was empty after 5 hours)
    greyMin: 34, greyMax: 62, totalCap: 120,   // the grey crowd (people without an aura yet)
    meetSec: 12,          // a newcomer's meeting at the centre
    meetBusySec: 8,       // … when two or more are waiting
    crowdMeetSec: 10,     // two aura-holders meeting when nobody new is waiting
    queueCap: 6,          // above this many waiting, the next newcomer gets a short solo moment instead of a meeting
    idleWaitSec: 3,       // the stage stays empty this long before two aura-holders are called
    teaserEveryMin: 5,    // world teaser: at most this often, and only in a quiet moment
    teaserQuietSec: 20,   // … nothing arrived for this long
    camTeaserIdleSec: 20, // camera: the instruction loop starts after nobody has been there this long
    soundVolume: 0.7,     // Version NEW sound engine (js/aura-sound.js), both screens
    keepPillars: false,   // record keeps the three pillars too (off: day stem, element balance and solar term only)
  },
  smileAt: 0.5,
  voice: { minRms: 0.012, ratio: 2.6 },
  // Camera reading (vision.js tune). Changes apply at once.
  cv: {
    poseConf: 0.5,   /* (8 Dec 13:55: things taken for people → 0.55; 9 Dec 08:45: real faces missed → 0.45; 09:37: things taken for faces again → 0.5, with the face model's own checks) */ minVis: 0.5, smooth: 0.55, detectInterval: 66, voteSmooth: 0.12,
    black: 20, dark: 34, achroma: 0.12, woodMaxH: 250, navyL: 28, yinL: 60,
    accentMin: 0.12, skinShare: 0.45,
    gain: { 木: 1.2, 火: 0.92, 土: 0.88, 金: 1, 水: 1.2 },
  },
};
const KEY = 'uc-settings-b3';   // Version A keeps its own settings. New key when a default must reach everyone (3-2-1 needs 3 s)
export function loadSettings(){
  const D = SETTINGS_DEFAULT, clone = () => JSON.parse(JSON.stringify(D));
  try {
    const S = JSON.parse(localStorage.getItem(KEY) || '{}'), out = { ...clone(), ...S };
    out.flow = { ...D.flow, ...S.flow }; out.voice = { ...D.voice, ...S.voice }; out.vnew = { ...D.vnew, ...S.vnew };
    out.cv = { ...D.cv, ...S.cv, gain: { ...D.cv.gain, ...(S.cv && S.cv.gain) } };
    return out;
  } catch (_){ return clone(); }
}
export function saveSettings(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_){} }
