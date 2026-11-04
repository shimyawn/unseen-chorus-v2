// Unseen Chorus — Version B: people standing in front of the projection. Three ways to sense them:
//   ?wall=1      a camera above the wall, looking out at the visitors: position, hands up, clothing colour
//                (the same pose model and colour vote as the aura screen; nothing is stored or sent)
//   ?floor=1     the Version A floor camera: position and standing still only (no model, works in the dark)
//   ?wallsim=1   operator test: mouse in the bottom strip = a visitor, space = hands up, w = a second visitor
// Off without any of these, and the world still works.
import { FloorSense } from './floor.js';
import { Vision } from './vision.js';

export const WALL_CONFIG = { detectInterval: 120, detectW: 256, maxPeople: 4, cameraW: 640, cameraH: 360 };

export class WallSense extends FloorSense {
  constructor(config = {}){ super(config); this.vision = null; this.simHands = 0; this.sim2 = null; }

  async startPose({ index = 1, label = null, mirror = true, rotate = 0 } = {}){
    try {
      const first = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); first.getTracks().forEach(t => t.stop());
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      const cam = (label && cams.find(c => c.label.toLowerCase().includes(label.toLowerCase()))) || cams[index];
      if (!cam){ this.state = `no camera #${index} (${cams.length} found)`; return false; }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: cam.deviceId }, width: { ideal: WALL_CONFIG.cameraW }, height: { ideal: WALL_CONFIG.cameraH } }, audio: false });
      const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream }); await video.play();
      this.vision = new Vision({ model: 'mediapipe', mirror, rotate, config: { detectInterval: WALL_CONFIG.detectInterval, detectW: WALL_CONFIG.detectW, maxPeople: WALL_CONFIG.maxPeople } });
      this.state = 'loading pose · ' + (cam.label || '#' + index);
      await this.vision.init(video);
      this.on = this.vision.stats.state === 'ready';
      this.state = this.on ? 'pose · ' + (cam.label || '#' + index) : 'off · ' + this.vision.stats.error;
      return this.on;
    } catch (e){ this.state = 'off · ' + (e.name || e.message); return false; }
  }

  step(now){
    if (!this.on) return [];
    if (this.vision){
      const seen = this.vision.step(now).filter(p => p.present && p.center);
      return this._track(seen.map(p => ({ x: p.center.x, w: p.bw, hands: p.handsUp || 0, color: p.reading ? p.reading.shirt : null })), now);
    }
    if (this.sim != null || this.sim2 != null){
      const found = [];
      if (this.sim != null) found.push({ x: this.sim, w: .06, hands: this.simHands, color: this.simColor || null });
      if (this.sim2 != null) found.push({ x: this.sim2, w: .06, hands: this.simHands, color: null });
      return this._track(found, now);
    }
    return super.step(now);
  }
}
