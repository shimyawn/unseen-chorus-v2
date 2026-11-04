// Unseen Chorus v2 — C8: where people stand in front of the projection (PLAN §5 last paragraph).
// A second webcam looks down at the floor in front of the wall. No model: a slow background
// average, the difference from it, and a column histogram → spots along the wall (0–1).
// Frames stay in memory at 64×48; nothing is stored or sent. If there is no camera, it stays off.

export const FLOOR_CONFIG = {
  w: 64, h: 48,
  region: { x0: 0, x1: 1, y0: 0, y1: 1 },   // crop of the camera image that covers the floor strip
  mirror: false,                             // flip if the camera faces the wall the other way round
  diff: 28,                                  // grey-level difference that counts as "someone"
  colMin: 0.18,                              // share of a column that must be foreground
  minWidth: 0.03,                            // narrowest spot (× wall width)
  bgFast: 0.02, bgSlow: 0.002,               // background learning: empty floor / under a person
  stillBand: 0.02,                           // moving less than this (× wall width) per frame counts as standing still
  lostSec: 0.8,
};

/**
 * const floor = new FloorSense();  await floor.start({ index: 1 })  → true if a camera runs
 * floor.step(now) → [{ id, x, w, still }]   x, w in 0–1 along the wall, still = seconds standing
 * floor.simulate(x | null)                  operator test without a camera (?floorsim=1)
 */
export class FloorSense {
  constructor(config = {}){
    this.C = { ...FLOOR_CONFIG, ...config, region: { ...FLOOR_CONFIG.region, ...(config.region || {}) } };
    this.on = false; this.spots = []; this.nextId = 1; this.sim = null; this.state = 'off';
  }

  async start({ index = 1, label = null } = {}){
    try {
      // ask once so labels are visible, then pick the floor camera by label or index
      const first = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      first.getTracks().forEach(t => t.stop());
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      const cam = (label && cams.find(c => c.label.toLowerCase().includes(label.toLowerCase()))) || cams[index];
      if (!cam){ this.state = `no camera #${index} (${cams.length} found)`; return false; }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: cam.deviceId }, width: { ideal: 320 }, height: { ideal: 240 } }, audio: false });
      this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream });
      await this.video.play();
      this.cv = Object.assign(document.createElement('canvas'), { width: this.C.w, height: this.C.h });
      this.g = this.cv.getContext('2d', { willReadFrequently: true });
      this.bg = null; this.on = true; this.state = 'camera: ' + (cam.label || '#' + index);
      return true;
    } catch (e){ this.state = 'off · ' + (e.name || e.message); return false; }
  }

  /** operator test: a pretend visitor at x (0–1), or null when they walk away */
  simulate(x){ this.sim = x; if (!this.on){ this.on = true; this.state = 'simulated'; } }

  step(now){
    if (!this.on) return [];
    let found = [];
    if (this.sim != null) found = [{ x: this.sim, w: .06 }];
    else if (this.video && this.video.readyState >= 2) found = this._read();
    return this._track(found, now);
  }

  _read(){
    const { w, h, region: R, diff, colMin, minWidth, bgFast, bgSlow, mirror } = this.C, v = this.video, g = this.g;
    const sx = R.x0 * v.videoWidth, sy = R.y0 * v.videoHeight, sw = (R.x1 - R.x0) * v.videoWidth, sh = (R.y1 - R.y0) * v.videoHeight;
    g.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, n = w * h;
    if (!this.bg){ this.bg = new Float32Array(n); for (let i = 0; i < n; i++) this.bg[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; return []; }
    const col = new Float32Array(w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
      const i = y * w + x, l = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3, fg = Math.abs(l - this.bg[i]) > diff;
      if (fg) col[x]++;
      this.bg[i] += (l - this.bg[i]) * (fg ? bgSlow : bgFast);
    }
    const out = []; let start = -1;
    for (let x = 0; x <= w; x++){
      const hit = x < w && col[x] / h > colMin;
      if (hit && start < 0) start = x;
      if (!hit && start >= 0){ const ww = (x - start) / w; if (ww >= minWidth){ let c = (start + x) / 2 / w; if (mirror) c = 1 - c; out.push({ x: c, w: ww }); } start = -1; }
    }
    return out;
  }

  _track(found, now){
    const C = this.C, t = now / 1000;
    for (const s of this.spots) s.matched = false;
    for (const f of found){
      let best = null, bd = .12;
      for (const s of this.spots){ if (s.matched) continue; const dd = Math.abs(s.x - f.x); if (dd < bd){ bd = dd; best = s; } }
      if (best){
        const dt = Math.max(1e-3, t - best.t);
        best.still = Math.abs(f.x - best.x) < C.stillBand ? best.still + dt : 0;   // a dead band, so edge flicker doesn't reset it
        best.x += (f.x - best.x) * .4; best.w = f.w; best.t = t; best.seen = t; best.matched = true;
        best.hands = f.hands || 0; if (f.color) best.color = f.color;   // Version B: only the wall camera knows these
      } else this.spots.push({ id: this.nextId++, x: f.x, w: f.w, still: 0, t, seen: t, matched: true, hands: f.hands || 0, color: f.color || null });
    }
    this.spots = this.spots.filter(s => s.matched || t - s.seen < C.lostSec);
    return this.spots;
  }
}
