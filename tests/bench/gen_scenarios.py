"""氣色 QA — stage 2000 virtual-visitor camera frames (1920×1080, the C615's view, level mount) with ground truth.
Assets: COCO val2017 person cut-outs (polygon masks + keypoints), COCO indoor backgrounds without people, synthetic faces
(thispersondoesnotexist) for posters / phone screens, procedurally drawn gallery rooms, QR codes in the pass format.
Output: scenes/<id>.jpg + scenes/manifest.jsonl, one line per scene: tags + expected people (frame px) + what should NOT count.
Usage: python gen_scenarios.py OUT N"""
import json, math, os, random, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
import qrcode

ROOT = os.environ.get('QA_DIR', os.path.expanduser('~/qi-qa'))
OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2000
os.makedirs(OUT, exist_ok=True)
rng = random.Random(20261210); np.random.seed(20261210)
W, H = 1920, 1080
# the exhibition screen shows frame x ∈ [656, 1264] (a 1080×1920 portrait screen on a 1920×1080 frame): STRIP
STRIP = (656.25, 1263.75)

S = json.load(open(f'{ROOT}/dl/coco/selection.json'))
IMGS = S['images']

# ─── sprites: a person cut out with their keypoints ───
def kp_of(a):
    k = a['keypoints']; return {n: (k[i*3], k[i*3+1], k[i*3+2]) for i, n in enumerate(['nose','leye','reye','lear','rear','lsh','rsh','lel','rel','lwr','rwr','lhip','rhip','lkn','rkn','lan','ran'])}
SPRITES = []
for a in S['people']:
    im = IMGS[str(a['image_id'])]; p = f"{ROOT}/dl/coco/img/{im['file_name']}"
    if not os.path.exists(p): continue
    img = cv2.imread(p)
    if img is None: continue
    mask = np.zeros(img.shape[:2], np.uint8)
    for poly in a['segmentation']:
        pts = np.array(poly, np.float32).reshape(-1, 2).astype(np.int32); cv2.fillPoly(mask, [pts], 255)
    x, y, w, h = [int(round(v)) for v in a['bbox']]
    x0, y0, x1, y1 = max(0, x-4), max(0, y-4), min(img.shape[1], x+w+4), min(img.shape[0], y+h+4)
    crop = img[y0:y1, x0:x1]; m = mask[y0:y1, x0:x1]
    if crop.size == 0 or m.mean() < 10: continue
    m = cv2.GaussianBlur(m, (3, 3), 0)
    kp = {n: (vx - x0, vy - y0, vv) for n, (vx, vy, vv) in kp_of(a).items()}
    face_w = abs(kp['lear'][0] - kp['rear'][0]) if kp['lear'][2] and kp['rear'][2] else abs(kp['leye'][0] - kp['reye'][0]) * 2.3
    sh_w = math.hypot(kp['lsh'][0] - kp['rsh'][0], kp['lsh'][1] - kp['rsh'][1])
    frontal = kp['leye'][2] > 0 and kp['reye'][2] > 0 and kp['nose'][2] > 0 and abs(kp['leye'][0] - kp['reye'][0]) > 0.25 * max(1, face_w)
    hips = kp['lhip'][2] > 0 and kp['rhip'][2] > 0
    SPRITES.append({'bgr': crop, 'a': m, 'kp': kp, 'face_w': max(6.0, face_w), 'sh_w': max(8.0, sh_w), 'frontal': frontal, 'hips': hips, 'h': crop.shape[0], 'w': crop.shape[1], 'src': im['file_name']})
print('sprites', len(SPRITES), 'frontal', sum(s['frontal'] for s in SPRITES))
FRONTAL = [s for s in SPRITES if s['frontal']]; SIDE = [s for s in SPRITES if not s['frontal']]
BGS = [f"{ROOT}/dl/coco/bg/{im['file_name']}" for im in S['bgs'] if os.path.exists(f"{ROOT}/dl/coco/bg/{im['file_name']}")]
# printed faces (posters, phone screens): the heads of the larger frontal cut-outs, squared around the nose
FACES = []
for sp in FRONTAL:
    if sp['face_w'] < 70: continue
    nx, ny = sp['kp']['nose'][0], sp['kp']['nose'][1]; r = int(sp['face_w'] * 1.1); x0, y0 = int(nx - r), int(ny - r * 1.15); x1, y1 = int(nx + r), int(ny + r * .85)
    if x0 < 0 or y0 < 0 or x1 > sp['w'] or y1 > sp['h']: continue
    FACES.append(sp['bgr'][y0:y1, x0:x1].copy())
def face_img(): return rng.choice(FACES)
print('backgrounds', len(BGS), 'faces', len(FACES))

# ─── QR codes in the pass format (the Aurascope's own reader must read them) ───
def qr_image(text, px):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2); q.add_data(text); q.make(fit=True)
    im = q.make_image(fill_color='black', back_color='white').convert('RGB'); return np.array(im.resize((px, px), Image.NEAREST))[:, :, ::-1].copy()
PASS_TEXTS = ['https://shimyawn.github.io/unseen-chorus-v2/me.html#QI1-1b53822-380516002006-Mina~AAAAAAAAAAAAAAAAAAAAAA',
              'https://shimyawn.github.io/unseen-chorus-v2/me.html#QI1-2a41b7c-120319950312-Hana~bXkta2V5aXNsb25nZW5vdWdo',
              'https://shimyawn.github.io/unseen-chorus-v2/me.html#QI0-8-Jun~Q0xPU0VSMjAyNjEyMTBxcXFx']

# ─── rooms: a procedurally drawn gallery wall (paper, pillars, a dark panel, a window grid, posters) ───
def room(tag_bag):
    base = rng.choice([(246, 244, 239), (236, 232, 225), (225, 220, 212), (200, 198, 194), (120, 118, 115), (60, 58, 56)])
    im = np.full((H, W, 3), base[::-1], np.uint8)
    d = Image.fromarray(im[:, :, ::-1]); dr = ImageDraw.Draw(d)
    # floor
    fy = rng.randint(820, 1000); dr.rectangle([0, fy, W, H], fill=tuple(max(0, c - 30) for c in base))
    if rng.random() < .5:   # white pillars (Hayeon, 9 Dec: pillars glowed as if someone stood there)
        for _ in range(rng.randint(1, 3)): x = rng.randint(0, W-120); dr.rectangle([x, 0, x + rng.randint(60, 140), fy], fill=(250, 250, 248)); tag_bag.add('pillars')
    if rng.random() < .4:   # a dark panel / doorway
        x = rng.randint(0, W-300); dr.rectangle([x, 0, x + rng.randint(200, 420), fy], fill=(28, 26, 30)); tag_bag.add('darkpanel')
    if rng.random() < .35:  # a window grid: squares that can look like a QR's eyes (9 Dec 22:07)
        x, y = rng.randint(0, W-400), rng.randint(40, 300); n = rng.randint(2, 4); c = rng.randint(70, 140)
        for i in range(n):
            for j in range(n): dr.rectangle([x + i*c, y + j*c, x + i*c + c - 8, y + j*c + c - 8], fill=(240, 244, 250), outline=(40, 40, 40), width=6)
        tag_bag.add('windowgrid')
    if rng.random() < .3 and FACES:   # a poster with a face on the wall (must never count as a visitor)
        f = face_img(); s = rng.randint(140, 420); f = cv2.resize(f, (s, s)); x, y = rng.randint(0, W-s), rng.randint(20, max(21, fy - s - 20))
        pil = Image.fromarray(f[:, :, ::-1]); d.paste(pil, (x, y)); dr.rectangle([x-12, y-12, x+s+12, y+s+60], outline=(30, 30, 30), width=4); tag_bag.add('posterface'); tag_bag.add(f'poster@{x+s//2},{y+s//2},{s}')
    return np.array(d)[:, :, ::-1].copy()

def background(tag_bag):
    if BGS and rng.random() < .45:
        im = cv2.imread(rng.choice(BGS)); h, w = im.shape[:2]; s = max(W / w, H / h); im = cv2.resize(im, (int(w*s)+1, int(h*s)+1)); y0 = (im.shape[0]-H)//2; x0 = (im.shape[1]-W)//2
        tag_bag.add('realbg'); return im[y0:y0+H, x0:x0+W].copy()
    return room(tag_bag)

# ─── placing a sprite: scale by wanted face size, position, flip; returns ground truth in frame px ───
def place(canvas, sp, face_px, cx, feet_y, flip=False, alpha=1.0, blur=0, phone=None, mask=None, hat=False):
    s = face_px / sp['face_w']; w, h = max(2, int(sp['w'] * s)), max(2, int(sp['h'] * s))
    bgr = cv2.resize(sp['bgr'], (w, h), interpolation=cv2.INTER_AREA); a = cv2.resize(sp['a'], (w, h), interpolation=cv2.INTER_AREA)
    kp = {n: ((sp['w'] - x) * s if flip else x * s, y * s, v) for n, (x, y, v) in sp['kp'].items()}
    if flip: bgr = bgr[:, ::-1]; a = a[:, ::-1]
    # accessories drawn in sprite space
    if mask and kp['nose'][2]:   # a face mask over nose and mouth
        nx, ny = kp['nose'][0], kp['nose'][1]; fw = face_px; cv2.ellipse(bgr, (int(nx), int(ny + fw*.18)), (int(fw*.5), int(fw*.36)), 0, 0, 360, mask, -1)
    if hat and kp['nose'][2]:
        nx, ny = kp['nose'][0], kp['nose'][1]; fw = face_px; cv2.ellipse(bgr, (int(nx), int(ny - fw*.62)), (int(fw*.62), int(fw*.3)), 0, 180, 360, (30, 30, 34), -1); cv2.ellipse(a, (int(nx), int(ny - fw*.62)), (int(fw*.62), int(fw*.3)), 0, 180, 360, 255, -1)
    x0 = int(cx - w / 2); y0 = int(feet_y - h)
    gt = {'face': (x0 + kp['nose'][0], y0 + kp['nose'][1] - face_px*.15, face_px), 'sh': (x0 + (kp['lsh'][0]+kp['rsh'][0])/2, y0 + (kp['lsh'][1]+kp['rsh'][1])/2, abs(kp['lsh'][0]-kp['rsh'][0])),
          'box': (x0, y0, x0 + w, y0 + h), 'frontal': sp['frontal'], 'src': sp['src'], 'wrists': [(x0 + kp[n][0], y0 + kp[n][1]) for n in ('lwr', 'rwr') if kp[n][2] > 0]}
    if phone is not None:   # a phone (with a QR) held in front, at the given sprite-relative spot: hides part of the face/chest
        px, py, ps, qtext = phone; qim = qr_image(qtext, ps); ph_w, ph_h = int(ps*1.25), int(ps*2.4)
        pxx, pyy = int(kp['nose'][0] + px*face_px), int(kp['nose'][1] + py*face_px)
        cv2.rectangle(bgr, (pxx - ph_w//2, pyy - ph_h//2), (pxx + ph_w//2, pyy + ph_h//2), (20, 20, 22), -1); cv2.rectangle(a, (pxx - ph_w//2, pyy - ph_h//2), (pxx + ph_w//2, pyy + ph_h//2), 255, -1)
        qx, qy = pxx - ps//2, pyy - ps//2
        if 0 <= qx and qx+ps <= w and 0 <= qy and qy+ps <= h: bgr[qy:qy+ps, qx:qx+ps] = qim
        gt['qr'] = (x0 + pxx, y0 + pyy, ps, qtext)
    if blur: bgr = cv2.GaussianBlur(bgr, (0, 0), blur)
    # composite with clipping
    X0, Y0 = max(0, x0), max(0, y0); X1, Y1 = min(W, x0 + w), min(H, y0 + h)
    if X1 <= X0 or Y1 <= Y0: gt['visible_frac'] = 0; return gt
    sx0, sy0 = X0 - x0, Y0 - y0; sub = bgr[sy0:sy0 + (Y1-Y0), sx0:sx0 + (X1-X0)]; al = (a[sy0:sy0 + (Y1-Y0), sx0:sx0 + (X1-X0)].astype(np.float32) / 255 * alpha)[:, :, None]
    canvas[Y0:Y1, X0:X1] = (canvas[Y0:Y1, X0:X1] * (1 - al) + sub * al).astype(np.uint8)
    gt['visible_frac'] = float(a[sy0:sy0 + (Y1-Y0), sx0:sx0 + (X1-X0)].sum() / max(1, a.sum()))
    return gt

def in_strip(x): return STRIP[0] <= x <= STRIP[1]

# ─── camera degradations ───
def degrade(im, tags):
    im = im.astype(np.float32)
    r = rng.random()
    if r < .18: im *= rng.uniform(.35, .6); tags.add('dim')
    elif r < .3: im = np.clip(im * rng.uniform(1.25, 1.6), 0, 255); tags.add('bright')
    if rng.random() < .25:   # warm / cool room light
        g = np.array(rng.choice([[0.85, 1.0, 1.15], [1.15, 1.0, 0.85], [0.9, 1.05, 1.0]]), np.float32); im = np.clip(im * g[None, None, :], 0, 255); tags.add('tint')
    if rng.random() < .3: im = cv2.GaussianBlur(im, (0, 0), rng.uniform(1.0, 3.5)); tags.add('soft')
    if rng.random() < .15:   # motion blur, horizontal
        k = rng.randint(9, 25); kern = np.zeros((k, k), np.float32); kern[k//2, :] = 1/k; im = cv2.filter2D(im, -1, kern); tags.add('motionblur')
    if rng.random() < .3: im = np.clip(im + np.random.normal(0, rng.uniform(4, 14), im.shape).astype(np.float32), 0, 255); tags.add('noise')
    if rng.random() < .12:   # backlight: strong vignette + lifted shadows
        yy, xx = np.mgrid[0:H, 0:W]; v = 1 - .55 * (((xx - W/2)/(W/2))**2 + ((yy - H/2)/(H/2))**2) / 2; im = np.clip(im * v[:, :, None], 0, 255); tags.add('vignette')
    if rng.random() < .1: ang = rng.uniform(-6, 6); M = cv2.getRotationMatrix2D((W/2, H/2), ang, 1.04); im = cv2.warpAffine(im, M, (W, H), borderMode=cv2.BORDER_REPLICATE); tags.add('tilt')
    q = rng.choice([92, 88, 80, 70, 55]); return np.clip(im, 0, 255).astype(np.uint8), q

# ─── scenarios ───
# Scale buckets by face diameter in frame px (the camera is 1920 wide; the dwell rule wants a face ≥ 3.75 % = 72 px wide for the long hold)
SCALE = {'close': (210, 320), 'near': (140, 210), 'mid': (90, 140), 'far': (60, 90), 'veryfar': (34, 60)}
KINDS = ['empty', 'one_center', 'one_offcenter', 'one_edge', 'one_outside', 'two_apart', 'two_close', 'group', 'passerby', 'back', 'phone_qr', 'phone_face_hidden', 'mask', 'hat', 'child', 'wheelchair', 'tall_cut', 'posteronly', 'phone_screen_face', 'behind_far', 'sideways', 'hands_up', 'overlap', 'upside_down', 'mirror_text', 'sitting_floor', 'leaning_in', 'partial_top', 'crowd_bg']
WEIGHTS = [9, 12, 9, 6, 5, 7, 7, 5, 4, 4, 7, 4, 3, 3, 4, 3, 3, 3, 3, 4, 3, 3, 3, 2, 1, 2, 3, 2, 2]

def scene(i):
    rng.seed(20261210 + i); np.random.seed(20261210 + i)
    tags = set(); kind = rng.choices(KINDS, WEIGHTS)[0]; tags.add(kind)
    canvas = background(tags); people = []; distract = []
    scale = rng.choice(list(SCALE)); tags.add(scale); lo, hi = SCALE[scale]
    def fp(): return rng.uniform(lo, hi)
    def spr(frontal=True): return rng.choice(FRONTAL if frontal else (SIDE or FRONTAL))
    def feet(face_px, k=1.0): return min(H + face_px * rng.uniform(0, 2.5) * k, H + face_px * 3)   # feet usually below the frame bottom (waist-up view)
    def expect(gt, should, why=''):
        gt = dict(gt); gt['expect'] = should; gt['why'] = why; (people if should else distract).append(gt)
    def ok_face(f): return f >= 60
    if kind == 'empty': pass
    elif kind in ('one_center', 'one_offcenter', 'hands_up', 'leaning_in', 'sitting_floor', 'partial_top'):
        f = fp(); cx = rng.uniform(900, 1020) if kind == 'one_center' else rng.uniform(700, 1220)
        fy = feet(f)
        if kind == 'sitting_floor': fy = H - rng.uniform(0, 60); f = min(f, 120)
        if kind == 'leaning_in': f = rng.uniform(260, 380); fy = H + f * 2.5
        if kind == 'partial_top': fy = H + f * .2   # head cut by the top edge? no: the top of the head cut off
        sp = spr(); gt = place(canvas, sp, f, cx, fy, flip=rng.random() < .5)
        if kind == 'partial_top':   # move so the face is partly above the frame
            canvas[:] = background(set()); gt = place(canvas, sp, f, cx, gt['box'][3] - gt['face'][1] + f * .3, flip=False); tags.add('facecut')
        expect(gt, ok_face(gt['face'][2]) and gt['face'][1] > 0 and gt['face'][1] < H, 'single visitor')
    elif kind == 'one_edge':
        f = fp(); side = rng.choice([STRIP[0], STRIP[1]]); cx = side + rng.uniform(-40, 40); gt = place(canvas, spr(), f, cx, feet(f)); tags.add('edge')
        expect(gt, False, 'half out of the visible strip: borderline, informational')
    elif kind == 'one_outside':
        f = fp(); cx = rng.choice([rng.uniform(80, 520), rng.uniform(1400, 1840)]); gt = place(canvas, spr(), f, cx, feet(f)); expect(gt, False, 'outside the strip: not on screen')
    elif kind in ('two_apart', 'two_close'):
        f = fp(); gap = f * (rng.uniform(1.4, 2.2) if kind == 'two_close' else rng.uniform(3.2, 4.5)); mid = rng.uniform(880, 1040)
        for k, cx in enumerate([mid - gap/2, mid + gap/2]):
            gt = place(canvas, spr(), f * rng.uniform(.85, 1.15), cx, feet(f)); expect(gt, ok_face(gt['face'][2]) and in_strip(gt['face'][0]), 'pair')
    elif kind in ('group', 'overlap'):
        n = rng.randint(3, 5) if kind == 'group' else 2; f = fp() * .85; xs = sorted(rng.uniform(700, 1220) for _ in range(n))
        if kind == 'overlap': xs = [960 - f*.6, 960 + f*.6]
        for k, cx in enumerate(xs):
            gt = place(canvas, spr(), f * rng.uniform(.8, 1.1), cx, feet(f) + k * 10); expect(gt, ok_face(gt['face'][2]) and in_strip(gt['face'][0]) and gt['visible_frac'] > .6, 'group member')
        tags.add(f'n{n}')
    elif kind == 'passerby':
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(900, 1020), feet(f)); expect(gt, ok_face(gt['face'][2]), 'visitor')
        g2 = place(canvas, spr(False), f * rng.uniform(.5, .8), rng.choice([rng.uniform(560, 700), rng.uniform(1230, 1380)]), H + f, blur=2); expect(g2, False, 'passer-by at the edge, side view, blurred')
    elif kind == 'back':
        f = fp(); gt = place(canvas, spr(False), f, rng.uniform(850, 1070), feet(f)); expect(gt, False, 'facing away / side: a body, not a readable face')
    elif kind in ('phone_qr', 'phone_face_hidden'):
        f = max(fp(), 110); sp = spr(); qt = rng.choice(PASS_TEXTS)
        if kind == 'phone_qr': ph = (rng.uniform(-1.6, 1.6), rng.uniform(1.0, 2.4), int(f * rng.uniform(.55, .9)), qt)   # beside / below the face, QR ≈ half a face wide
        else: ph = (rng.uniform(-.2, .2), rng.uniform(-.1, .3), int(f * rng.uniform(.8, 1.1)), qt)                      # right over the face (9 Dec: QR hides the face)
        gt = place(canvas, sp, f, rng.uniform(880, 1040), feet(f), phone=ph); gt['qr_text'] = qt
        expect(gt, kind == 'phone_qr' and ok_face(f), 'visitor holding a QR' if kind == 'phone_qr' else 'face hidden by the phone: body only (QR must still read)'); tags.add('qr')
    elif kind == 'mask':
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(880, 1040), feet(f), mask=rng.choice([(240, 240, 240), (40, 40, 44), (120, 160, 200)])); expect(gt, ok_face(f), 'face mask')
    elif kind == 'hat':
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(880, 1040), feet(f), hat=True); expect(gt, ok_face(f), 'hat')
    elif kind == 'child':
        f = rng.uniform(70, 130); gt = place(canvas, spr(), f, rng.uniform(880, 1040), H - rng.uniform(0, 30)); expect(gt, True, 'a child: face low in the frame (bottom tile)')
    elif kind == 'wheelchair':
        f = rng.uniform(90, 150); gt = place(canvas, spr(), f, rng.uniform(880, 1040), H + f * .8); expect(gt, True, 'seated: face at mid height, legs cut')
    elif kind == 'tall_cut':
        f = rng.uniform(220, 330); gt = place(canvas, spr(), f, rng.uniform(900, 1020), H + f * 3.2); tags.add('facecut' if gt['face'][1] < f * .4 else 'hi')
        expect(gt, gt['face'][1] > f * .35, 'very tall / very close: head near the top edge')
    elif kind == 'posteronly':
        tags.add('posterface'); s = rng.randint(200, 520); fimg = cv2.resize(face_img(), (s, s)); x, y = rng.randint(700, max(701, 1220 - s)), rng.randint(60, 500)
        canvas[y:y+s, x:x+s] = fimg; cv2.rectangle(canvas, (x-14, y-14), (x+s+14, y+s+70), (30, 30, 30), 5); distract.append({'face': (x + s/2, y + s*.45, s*.7), 'expect': False, 'why': 'a poster face: must not count', 'frontal': True})
    elif kind == 'phone_screen_face':   # a visitor shows a phone with someone's face on it (a selfie / a video call)
        f = fp(); sp = spr(); gt = place(canvas, sp, f, rng.uniform(880, 1040), feet(f)); expect(gt, ok_face(f), 'visitor')
        s = int(f * .55); fimg = cv2.resize(face_img(), (s, s)); wx, wy = (gt['wrists'][0] if gt['wrists'] else (gt['face'][0] + f, gt['face'][1] + f * 1.5)); x, y = int(wx - s/2), int(wy - s*1.2)
        if 0 <= x < W - s and 0 <= y < H - s: canvas[y:y+s, x:x+s] = fimg; cv2.rectangle(canvas, (x-6, y-10), (x+s+6, y+s+10), (15, 15, 15), 6); distract.append({'face': (x + s/2, y + s*.45, s*.7), 'expect': False, 'why': 'face on a phone screen (small): must not count', 'frontal': True})
    elif kind == 'behind_far':
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(880, 1040), feet(f)); expect(gt, ok_face(f), 'visitor')
        for _ in range(rng.randint(1, 3)):
            g2 = place(canvas, spr(), f * rng.uniform(.28, .42), rng.uniform(700, 1220), H - rng.uniform(100, 300)); expect(g2, False, 'far behind: < 0.3 of the front body (minRel)')
        # the front visitor is drawn last so they occlude
        front = place(canvas, spr(), f, gt['face'][0], feet(f)); people[:] = [p for p in people if p['why'] != 'visitor']; distract[:] = [p for p in distract if p['why'] != 'visitor']; expect(front, ok_face(f), 'visitor (front)')
    elif kind == 'sideways':
        f = fp(); gt = place(canvas, spr(False), f, rng.uniform(880, 1040), feet(f)); expect(gt, False, 'profile: informational')
    elif kind == 'upside_down':   # the webcam mounted upside down (Shift+Alt+U should fix it): the plain picture must fail, the flipped one pass
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(880, 1040), feet(f)); canvas[:] = canvas[::-1, ::-1]; gt['face'] = (W - gt['face'][0], H - gt['face'][1], gt['face'][2]); expect(gt, False, 'upside-down camera: not expected without the flip'); tags.add('rot180')
    elif kind == 'mirror_text':
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(880, 1040), feet(f)); expect(gt, ok_face(f), 'visitor'); cv2.putText(canvas, 'EXIT', (rng.randint(60, 500), rng.randint(100, 400)), cv2.FONT_HERSHEY_SIMPLEX, 4, (20, 160, 40), 14)
    elif kind == 'crowd_bg':
        f = fp(); gt = place(canvas, spr(), f, rng.uniform(880, 1040), feet(f)); expect(gt, ok_face(f), 'visitor')
        for _ in range(rng.randint(2, 4)):
            g2 = place(canvas, spr(rng.random() < .5), f * rng.uniform(.3, .5), rng.uniform(100, 1800), H - rng.uniform(150, 350), blur=1.5); expect(g2, False, 'crowd behind')
        front = place(canvas, spr(), f, gt['face'][0], feet(f)); people[:] = [p for p in people if p['why'] != 'visitor']; distract[:] = [p for p in distract if p['why'] != 'visitor']; expect(front, ok_face(f), 'visitor (front)')
    if kind == 'hands_up' and people:
        tags.add('handsup')   # (the sprite's own pose decides; tagged for the record)
    canvas, q = degrade(canvas, tags)
    name = f'{i:04d}_{kind}'; cv2.imwrite(f'{OUT}/{name}.jpg', canvas, [cv2.IMWRITE_JPEG_QUALITY, q])
    clean = lambda g: {k: v for k, v in g.items() if k not in ('wrists',)}
    return {'id': name, 'kind': kind, 'tags': sorted(tags), 'scale': scale, 'jpeg_q': q, 'people': [clean(p) for p in people], 'distract': [clean(d) for d in distract]}

ONLY = None
if len(sys.argv) > 3 and sys.argv[3] == '--redo-errors':   # regenerate only the scenes that failed, keep the rest of the manifest
    old = [json.loads(l) for l in open(f'{OUT}/manifest.jsonl')]; ONLY = {int(m['id'][:4]): m for m in old}
with open(f'{OUT}/manifest.jsonl', 'w') as mf:
    for i in range(N):
        if ONLY is not None and 'error' not in ONLY.get(i, {'error': 1}): mf.write(json.dumps(ONLY[i], ensure_ascii=False) + '\n'); continue
        try: m = scene(i)
        except Exception as e: m = {'id': f'{i:04d}_error', 'error': repr(e)}; print('scene', i, 'failed', e)
        mf.write(json.dumps(m, ensure_ascii=False) + '\n')
        if i % 200 == 0: print('scene', i, flush=True)
print('done', N)
