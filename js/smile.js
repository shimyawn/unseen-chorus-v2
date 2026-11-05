// Unseen Chorus — Version B: a smile score ("or just smile", and a smiling visitor's character walks smiling) and how much
// each mouth moves while someone is talking, which tells two people apart when one of them says a birthday.
// Runs the MediaPipe face model a few times a second on each visitor's head crop. The crop stays in memory for
// that one call. Only the scores are kept, and only "smiled or not" ever leaves this page. ?smile=0 turns it off.
// Local model first (offline): vendor/models/face_landmarker.task, otherwise the file from Google's model store.
const CONFIG = {
  local: './vendor/models/face_landmarker.task',
  cdn: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  everyMs: 280, talkingMs: 90, crop: 128, ease: .25,
};

export class SmileReader {
  constructor(vision, config = {}){ this.vision = vision; this.C = { ...CONFIG, ...config }; this.state = 'waiting for pose model'; this.face = null; this.last = 0; this.i = 0; }

  async _load(){
    const { vision, fileset } = this.vision.tasks;
    let path = new URL(this.C.local, location.href).href, source = 'local';
    try { const r = await fetch(path, { method: 'HEAD' }); if (!r.ok) throw new Error('no local model'); } catch (e){ path = this.C.cdn; source = 'cdn'; }
    this.face = await vision.FaceLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: path, delegate: 'GPU' }, runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true });
    this.cv = Object.assign(document.createElement('canvas'), { width: this.C.crop, height: this.C.crop });
    this.g = this.cv.getContext('2d', { willReadFrequently: true });
    this.state = 'on · ' + source;
  }

  step(now, people){
    if (!this.vision.tasks) return;
    if (!this.face && !this._loading){ this._loading = true; this.state = 'loading'; this._load().catch(e => { this.state = 'off · ' + (e.message || e); }); }
    if (!this.face || now - this.last < (this.sentence ? this.C.talkingMs : this.C.everyMs)) return;
    const here = people.filter(p => p.present && p.geo && p.motion); if (!here.length) return;
    this.last = now;
    const p = here[this.i++ % here.length], v = this.vision, f = p.geo.face, R = f.r, [a, b, c, d, e, g0] = v.m, k = this.C.crop / (R * 2);
    // frame → crop, on top of the same video → frame matrix the pose model uses
    this.g.setTransform(k * a, k * b, k * c, k * d, k * (e - f.x + R), k * (g0 + 0 - f.y + R));
    this.g.drawImage(v.video, 0, 0); this.g.setTransform(1, 0, 0, 1, 0, 0);
    try {
      const res = this.face.detect(this.cv), cats = res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories;
      if (!cats) return;
      const score = n => (cats.find(x => x.categoryName === n) || { score: 0 }).score;
      const s = (score('mouthSmileLeft') + score('mouthSmileRight')) / 2;
      p.motion.smile += (Math.min(1, s * 1.4) - p.motion.smile) * this.C.ease;
      // this mouth's movement during the sentence someone is saying right now
      const jaw = score('jawOpen'); if (this.sentence && p.jaw != null) this.sentence.mouth.set(p.id, (this.sentence.mouth.get(p.id) || 0) + Math.abs(jaw - p.jaw)); p.jaw = jaw;
    } catch (err){ this.state = 'off · ' + (err.message || err); this.face = null; }
  }
}
