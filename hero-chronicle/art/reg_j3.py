"""3차 직업 그림의 배율 재기: python3 art/reg_j3.py <동시에 돌릴 수> <원본 폴더> art/hero/j3_reg.json  [직업 …] (있던 값에 더함)"""
import cv2,json,os,sys,numpy as np
from PIL import Image
from multiprocessing import Pool
cv2.setNumThreads(1);J=sys.argv[4:] or 'berserk destroyer demonkn vanguard lancer paladin sorceress battlemage necromancer converge'.split()
S=cv2.SIFT_create(900,contrastThreshold=.02);BF=cv2.BFMatcher();Q=1.4
def cells(n):
    p=f'{sys.argv[2]}/{n}';im=Image.open(p+('.gif' if os.path.exists(p+'.gif') else '.webp'));o=[[],[]]
    for i in range(im.n_frames):
        im.seek(i);f=np.array(im.convert('RGB'));o[0].append(f[:,:640]);o[1].append(f[:,640:])
    return o
def ft(c):
    m=c.max(axis=2);ys,xs=np.where(m>40);y0,x0=max(0,ys.min()-6),max(0,xs.min()-6);g=cv2.resize(m[y0:ys.max()+6,x0:xs.max()+6],None,fx=Q,fy=Q)
    k,d=S.detectAndCompute(g,None);return (np.float32([q.pt for q in k])/Q+[x0,y0] if k else None),d
def reg(a,b):
    if a[1] is None or b[1] is None or len(a[1])<3 or len(b[1])<3:return None
    m=[x for x,y in BF.knnMatch(a[1],b[1],k=2) if x.distance<.78*y.distance]
    if len(m)<8:return None
    M,i=cv2.estimateAffinePartial2D(np.float32(a[0][[x.queryIdx for x in m]]),np.float32(b[0][[x.trainIdx for x in m]]),ransacReprojThreshold=4)
    if M is None:return None
    return [round(float(v),4) for v in M.ravel()]+[int(i.sum())]
def one(jg):
    r={};idle={}
    for p in('idle','run','atk'):
        for k in('fb','side'):
            C=cells(f'job3_{jg}_{p}_{k}')
            for s in(0,1):
                F=[ft(c) for c in C[s]]
                if p=='idle':idle[k,s]=F[0]
                r[f'{jg}_{p}_{k}_{s}']=[reg(idle[k,s],f) for f in F]
    return r
if __name__=='__main__':
    R=json.load(open(sys.argv[3])) if os.path.exists(sys.argv[3]) else {}
    with Pool(int(sys.argv[1])) as P:
        for r in P.imap(one,[f'{j}_{g}' for j in J for g in 'mf']):R.update(r)
    json.dump(R,open(sys.argv[3],'w'))
    for k,v in R.items():
        if k.split('_')[0] in J:print(k,' '.join(f'{i}:{np.hypot(q[0],q[3]):.2f}/{q[6]}' for i,q in enumerate(v) if q and q[6]>=14 and i%3==0 or i==len(v)-1 and q))
