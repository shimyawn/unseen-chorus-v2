"""COCO person cut-outs with keypoints, backgrounds and printed faces, shared by the scene and flow-video generators."""
import json, math, os, random
import numpy as np, cv2
ROOT = os.environ.get('QA_DIR', os.path.expanduser('~/qi-qa'))
rng = random.Random(1)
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

