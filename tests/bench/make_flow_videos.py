"""Tier 2: fake-webcam videos (Y4M, 1280×720, 10 fps) for aura.html's whole flow, with expectations. Usage: make_flow_videos.py OUT"""
import json, math, os, sys, random
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprites as S
from gen_scenarios_lib import qr_image, PASS_TEXTS, STRIP
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = random.Random(5)
W, H, FPS = 1280, 720, 10
SX = W / 1920   # the strip on screen at this size
def y4m(path, frames):
    with open(path, 'wb') as f:
        f.write(f'YUV4MPEG2 W{W} H{H} F{FPS}:1 Ip A1:1 C420jpeg\n'.encode())
        for fr in frames: f.write(b'FRAME\n'); f.write(cv2.cvtColor(fr, cv2.COLOR_BGR2YUV_I420).tobytes())
def room():
    im = np.full((H, W, 3), (236, 232, 225)[::-1], np.uint8); cv2.rectangle(im, (0, int(H * .86)), (W, H), (170, 170, 172), -1)
    cv2.rectangle(im, (int(W * .08), 0), (int(W * .14), int(H * .86)), (250, 250, 248), -1); return im
def draw(canvas, sp, face_px, cx, feet_y, jitter=0, phone=None):
    s = face_px / sp['face_w']; w, h = max(2, int(sp['w'] * s)), max(2, int(sp['h'] * s))
    bgr = cv2.resize(sp['bgr'], (w, h), interpolation=cv2.INTER_AREA); a = cv2.resize(sp['a'], (w, h), interpolation=cv2.INTER_AREA)
    kp = {n: (x * s, y * s) for n, (x, y, v) in sp['kp'].items()}
    if phone is not None:
        ps, qt = phone; qim = qr_image(qt, ps); px, py = int(kp['nose'][0] + face_px * .2), int(kp['nose'][1] + face_px * 1.6)
        cv2.rectangle(bgr, (px - int(ps * .62), py - int(ps * 1.2)), (px + int(ps * .62), py + int(ps * 1.2)), (20, 20, 22), -1); cv2.rectangle(a, (px - int(ps * .62), py - int(ps * 1.2)), (px + int(ps * .62), py + int(ps * 1.2)), 255, -1)
        qx, qy = px - ps // 2, py - ps // 2
        if 0 <= qx and qx + ps <= w and 0 <= qy and qy + ps <= h: bgr[qy:qy + ps, qx:qx + ps] = qim
    x0 = int(cx - w / 2 + rng.uniform(-jitter, jitter)); y0 = int(feet_y - h + rng.uniform(-jitter, jitter))
    X0, Y0 = max(0, x0), max(0, y0); X1, Y1 = min(W, x0 + w), min(H, y0 + h)
    if X1 <= X0 or Y1 <= Y0: return
    sx0, sy0 = X0 - x0, Y0 - y0; sub = bgr[sy0:sy0 + (Y1 - Y0), sx0:sx0 + (X1 - X0)]; al = (a[sy0:sy0 + (Y1 - Y0), sx0:sx0 + (X1 - X0)].astype(np.float32) / 255)[:, :, None]
    canvas[Y0:Y1, X0:X1] = (canvas[Y0:Y1, X0:X1] * (1 - al) + sub * al).astype(np.uint8)
def noise(im): return np.clip(im.astype(np.float32) + np.random.normal(0, 3, im.shape), 0, 255).astype(np.uint8)
FR = [s for s in S.FRONTAL if s['hips']] or S.FRONTAL
def sp_big(): return rng.choice([s for s in FR if s['face_w'] >= 40] or FR)
scen = []
def add(name, frames, expect, note='', qs=''):
    y4m(f'{OUT}/{name}.y4m', frames); scen.append({'name': name, 'sec': len(frames) / FPS, 'expect': expect, 'note': note, 'qs': qs}); print(name, len(frames) / FPS, 's')
cx0 = W / 2; face = 150 * SX * 1.0   # a visitor at a comfortable distance: face ≈ 150 px of 1920 → ~100 px here
# 1 empty room 30 s
add('empty', [noise(room()) for _ in range(30 * FPS)], {'present_max': 0, 'sent': 0}, 'nobody: no presence, nothing sent')
# 2 one visitor walks in from the left, stands still (micro-jitter) 12 s, walks out
def walk_in_stand_out(sp, stand=12, jitter=4, phone=None, face_px=face):
    fr = []
    for i in range(3 * FPS): c = room(); draw(c, sp, face_px, -100 + (cx0 + 100) * i / (3 * FPS), H + face_px * 1.3); fr.append(noise(c))
    for i in range(stand * FPS): c = room(); draw(c, sp, face_px, cx0, H + face_px * 1.3, jitter=jitter, phone=phone); fr.append(noise(c))
    for i in range(3 * FPS): c = room(); draw(c, sp, face_px, cx0 + (W + 200 - cx0) * i / (3 * FPS), H + face_px * 1.3); fr.append(noise(c))
    for i in range(25 * FPS): fr.append(noise(room()))   # the flow goes on after they leave (bloom → bless → photo → walk)
    return fr
sp1 = sp_big(); add('stand_still', walk_in_stand_out(sp1, stand=30), {'present_max': 1, 'sent': 1, 'states': ['reading']}, 'stand still 14 s → a reading, one visitor sent to the world')
# 3 a visitor holds a QR for 8 s
sp2 = sp_big(); add('qr_pass', walk_in_stand_out(sp2, stand=25, phone=(int(face * .9), PASS_TEXTS[0])), {'present_max': 1, 'sent': 1, 'pass': True, 'states': ['reading']}, 'QR held up → seated by the pass, sent with its code')
# 4 a poster face on the wall, 30 s, nobody
def poster_frames():
    f = S.face_img(); s = int(200 * SX); f = cv2.resize(f, (s, s)); fr = []
    for i in range(30 * FPS): c = room(); c[80:80 + s, int(cx0 - s / 2):int(cx0 - s / 2) + s] = f; cv2.rectangle(c, (int(cx0 - s / 2) - 8, 72), (int(cx0 + s / 2) + 8, 80 + s + 30), (30, 30, 30), 4); fr.append(noise(c))
    return fr
add('poster_only', poster_frames(), {'sent': 0, 'present_end': 0}, 'a printed face: must not be read (ghost rule) and nothing sent')
# 5 a visitor who keeps moving (sways 25 px) 14 s: no reading
def sway(sp, sec=14):
    fr = []
    for i in range(sec * FPS): c = room(); draw(c, sp, face, cx0 + 60 * math.sin(i / FPS * 2.5), H + face * 1.3); fr.append(noise(c))
    return fr + [noise(room()) for _ in range(4 * FPS)]
add('keeps_moving', sway(sp_big()), {'present_max': 1, 'sent': 0}, 'moving all the time: present, but no stand-still reading')
# 6 two visitors arrive together, stand 14 s
def two(spa, spb, stand=14):
    fr = []
    for i in range(3 * FPS): c = room(); k = i / (3 * FPS); draw(c, spa, face, -200 + (cx0 - 90 + 200) * k, H + face * 1.3); draw(c, spb, face, -60 + (cx0 + 90 + 60) * k, H + face * 1.4); fr.append(noise(c))
    for i in range(stand * FPS): c = room(); draw(c, spa, face, cx0 - 90, H + face * 1.3, jitter=4); draw(c, spb, face, cx0 + 90, H + face * 1.4, jitter=4); fr.append(noise(c))
    return fr + [noise(room()) for _ in range(6 * FPS)]
add('two_together', two(sp_big(), sp_big()), {'present_max': 2}, 'two together: both present (reading of two)')
# 7 upside-down camera: the same stand-still video flipped, opened with ?rotate=180 (the Shift+Alt+U fix)
add('upside_down', [f[::-1, ::-1].copy() for f in walk_in_stand_out(sp1, stand=30)], {'present_max': 1, 'sent': 1}, 'camera mounted upside down + rotate=180: must work like stand_still', qs='&rotate=180')
# 8 a child (small, low face) stands 14 s
add('child_low', walk_in_stand_out(sp_big(), stand=20, face_px=face * .75), {'present_max': 1}, 'a child: face lower in the frame')
json.dump(scen, open(f'{OUT}/scenarios.json', 'w'), indent=1); print('done')
