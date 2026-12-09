"""Compare results.jsonl with the manifest's ground truth; per-kind / per-tag detection and false-positive rates, worst cases.
A detection is matched by position: its body centre (mirrored back into image space) inside a ground-truth person's box, or near a
printed face. Ground truth is re-derived from geometry: a visitor is expected when their face is ≥ 60 px, fully inside the frame
and inside the on-screen strip, and most of the body is visible."""
import json, sys, collections, math
SC=sys.argv[1]; RES=sys.argv[2]
man={m['id']:m for m in map(json.loads,open(f'{SC}/manifest.jsonl')) if 'error' not in m}
res={}
for l in open(RES):
    r=json.loads(l); res[r['id']]=r['res']
W,H=1920,1080; STRIP=(656.25,1263.75)
def expected(g, m):
    fx,fy,fd=g['face']
    if fd < 60: return False
    if not (fd*.45 < fy < H - fd*.3): return False           # the face is cut by the frame edge
    if not (STRIP[0]+fd*.3 < fx < STRIP[1]-fd*.3): return False   # the face is off screen or on the edge of the strip
    if g.get('visible_frac',1) < .5: return False
    if not g.get('frontal', True): return False
    if m['kind'] in ('upside_down','back','sideways','mask','phone_face_hidden'): return False   # rotated / no readable face: informational
    if m['kind'] in ('behind_far','crowd_bg','passerby') and g['why'] != 'visitor (front)' and g['why'] != 'visitor': return False
    return g.get('expect', True) or m['kind'] in ('child','wheelchair','tall_cut','leaning_in','partial_top','one_edge')
def inside(p, g, grow=.15):
    x=W-p['cx']; y=p['cy']
    if 'box' in g:
        x0,y0,x1,y1=g['box']; gw,gh=x1-x0,y1-y0; return x0-gw*grow <= x <= x1+gw*grow and y0-gh*grow <= y <= y1+gh*grow
    fx,fy,fs=g['face']; return abs(x-fx) < fs*1.2 and abs(y-fy) < fs*2.0
def face_near(p, g):
    if not p.get('face'): return False
    fx,fy,fd=g['face']; return math.hypot(p['face']['x']-(W-fx), p['face']['y']-fy) < max(fd,40)*1.1
bytag=collections.defaultdict(lambda:[0,0,0,0]); kinds=collections.defaultdict(lambda:[0,0,0,0]); miss=[]; fps=[]; errors=0; noface=0
for sid,m in man.items():
    r=res.get(sid)
    if r is None: continue
    if 'error' in r: errors+=1; continue
    det=[p for p in r['people'] if p['present'] and p.get('onScreen',True)]
    exp=[g for g in m['people'] if expected(g,m)]
    MUSTNOT=('poster','phone screen','far behind','crowd','outside')
    hard=[g for g in m['distract'] if any(w in g.get('why','') for w in MUSTNOT)]   # must never count: a printed face, a face on a phone, people far behind, outside the strip
    others=[g for g in m['people'] if not expected(g,m)]+[g for g in m['distract'] if g not in hard]
    used=set(); found=0
    for g in exp:
        hit=[i for i,p in enumerate(det) if i not in used and (face_near(p,g) or inside(p,g))]
        if hit: used.add(hit[0]); found+=1
        else: miss.append((sid,g.get('why'),round(g['face'][2]),m['tags'],'faces in image: %d'%r.get('faceModelFaces',-1)))
    fp=0
    for i,p in enumerate(det):
        if i in used: continue
        bad=[g for g in hard if inside(p,g)]
        if bad: fp+=1; fps.append((sid,'DISTRACTOR counted: '+bad[0].get('why',''),m['tags'])); continue
        if any(inside(p,g,0.05) for g in exp): fp+=1; fps.append((sid,'DUPLICATE of a found person (cx %d cy %d bw %d byPose %.2f)'%(p['cx'],p['cy'],p['bw'],p['byPose']),m['tags'])); continue   # the same body counted twice
        if any(inside(p,g) for g in others): continue    # a tolerated person (back view, edge, far behind…): informational
        fp+=1; fps.append((sid,'NOTHING THERE (cx %d cy %d bw %d faceSeen %s byPose %.2f)'%(p['cx'],p['cy'],p['bw'],p['faceSeen'],p['byPose']),m['tags']))
    for t in m['tags']+['ALL']:
        b=bytag[t]; b[0]+=len(exp); b[1]+=found; b[2]+= 1 if fp else 0; b[3]+=1
    k=kinds[m['kind']]; k[0]+=len(exp); k[1]+=found; k[2]+=1 if fp else 0; k[3]+=1
print(f'scenes {len(res)} errors {errors}')
print('\nBY KIND              exp  found  rate   fp-scenes/scenes')
for k,v in sorted(kinds.items()): print(f'{k:20s} {v[0]:4d} {v[1]:5d}  {v[1]/max(1,v[0]):5.1%}   {v[2]:3d}/{v[3]}')
print('\nBY TAG               exp  found  rate   fp-scenes/scenes')
for k,v in sorted(bytag.items(), key=lambda kv:-kv[1][3]):
    if v[3]>=10 and k not in kinds: print(f'{k:20s} {v[0]:4d} {v[1]:5d}  {v[1]/max(1,v[0]):5.1%}   {v[2]:3d}/{v[3]}')
print('\nMISSES (first 30)'); [print(' ',x) for x in miss[:30]]
print('\nFALSE POSITIVES (first 30)'); [print(' ',x) for x in fps[:30]]
json.dump({'miss':miss,'fp':fps,'kinds':kinds,'tags':bytag}, open(RES+'.analysis.json','w'))
