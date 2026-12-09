# Run: python3 tests/face-id-qa.py  (pip: onnxruntime mediapipe opencv-python; pictures in tests/_faces_tmp/<person>_<n>.png, never committed)
# offline QA of the Aurascope's face memory: the same pipeline as js/face-id.js (face model 5 points → ArcFace alignment → w600k_mbf
# → cosine; stems from the 10 fixed directions of camera-new.js stemFromFace, same rng seed)
import glob, sys, numpy as np, onnxruntime as ort, cv2, mediapipe as mp
from mediapipe.tasks.python import vision as mpv, BaseOptions
R='/home/claude/uc'
fl=mpv.FaceLandmarker.create_from_options(mpv.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=R+'/vendor/models/face_landmarker.task'),num_faces=5))
sess=ort.InferenceSession(R+'/vendor/models/face_id_mbf.onnx')
T=np.array([[38.2946,51.6963],[73.5318,51.5014],[56.0252,71.7366],[41.5493,92.3655],[70.7299,92.2041]])
def rngf(seed):
    s=[max(1,int(seed)%2147483646)]
    def r(): s[0]=(s[0]*16807)%2147483647; return s[0]/2147483647
    return r
r=rngf(20261209); D=[]
for k in range(10):
    v=np.array([r()*2-1 for _ in range(512)]); D.append(v/np.linalg.norm(v))
D=np.array(D); STEMS='甲乙丙丁戊己庚辛壬癸'
def align(src):
    s=src.mean(0); d=T.mean(0); P=src-s; Q=T-d; a=(P*Q).sum(); b=(P[:,0]*Q[:,1]-P[:,1]*Q[:,0]).sum(); n=(P*P).sum(); ca,sb=a/n,b/n
    return np.array([[ca,-sb,d[0]-(ca*s[0]-sb*s[1])],[sb,ca,d[1]-(sb*s[0]+ca*s[1])]])
def faces(img):
    h,w=img.shape[:2]; res=fl.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(img,cv2.COLOR_BGR2RGB)))
    out=[]
    for lm in res.face_landmarks:
        P=lambda i: np.array([lm[i].x*w,lm[i].y*h]); mid=lambda i,j:(P(i)+P(j))/2
        e1,e2,m1,m2,nose=mid(33,133),mid(362,263),P(61),P(291),P(1)
        eL,eR=(e1,e2) if e1[0]<=e2[0] else (e2,e1); mL,mR=(m1,m2) if m1[0]<=m2[0] else (m2,m1)
        M=align(np.array([eL,eR,nose,mL,mR])); crop=cv2.warpAffine(img,M,(112,112),borderValue=0)
        x=(cv2.cvtColor(crop,cv2.COLOR_BGR2RGB).astype(np.float32)-127.5)/127.5
        e=sess.run(None,{sess.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0]; e/=np.linalg.norm(e)
        out.append((e,nose))
    return out
def stem(e): return STEMS[int(np.argmax(D@e))]
if __name__=='__main__':
    files=sorted(glob.glob(R+'/tests/_faces_tmp/*.png')); E=[]
    for f in files:
        p=int(f.split('/')[-1][:2]); fs=faces(cv2.imread(f))
        if fs: E.append((p,fs[0][0]))
    print('faces',len(E),'of',len(files))
    P=np.array([p for p,_ in E]); M=np.array([e for _,e in E]); S=M@M.T; iu=np.triu_indices(len(E),1)
    same=S[iu][P[iu[0]]==P[iu[1]]]; diff=S[iu][P[iu[0]]!=P[iu[1]]]
    q=lambda a:[round(float(np.percentile(a,x)),3) for x in (5,50,95)]
    print('same person cos p5/p50/p95',q(same),' different',q(diff))
    for th in (.35,.42,.5): print(f'th {th}: same≥th {np.mean(same>=th)*100:.0f}%  different≥th (false) {np.mean(diff>=th)*100:.2f}%')
    first={}; right=wrong=miss=0
    for i,(p,e) in enumerate(E):
        if p not in first: first[p]=i; continue
        sims={q2:float(M[j]@e) for q2,j in first.items()}; b=max(sims,key=sims.get)
        if sims[b]<.42: miss+=1
        elif b==p: right+=1
        else: wrong+=1
    print(f'remember first photo, find the rest (th .42): right {right} wrong {wrong} missed {miss}')
    st={}
    for p,e in E: st.setdefault(p,[]).append(stem(e))
    allsame=sum(len(set(v))==1 for v in st.values()); agree=sum(max(v.count(s) for s in set(v)) for v in st.values())/len(E)
    from collections import Counter
    print(f'stem from the face: all photos same {allsame}/{len(st)} people, agreement {agree*100:.0f}%, spread', dict(Counter(Counter(v).most_common(1)[0][0] for v in st.values())))
