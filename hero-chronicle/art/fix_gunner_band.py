"""거너 남 공격(오른쪽) 원본 GIF의 정강이 검은 띠를 지운 뒤 발이 떠 보이던 것을,
다리 기둥 안의 검은 띠만 장화 색으로 채워 다리를 잇는다. 원본은 백업 경로에서 읽는다."""
import json,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
BAK=sys.argv[1]
s=open('src/hero_art.js').read(); A=json.loads(s[s.index('const HERO_ART = ')+17:].strip().rstrip(';'))
for k in ['gunner_m_atk_right']:
  w=A[k]['w']; n=A[k].get('n',1)
  src=np.array(Image.open(f'{BAK}/{k}.webp').convert('RGBA')).astype(int)
  cur=np.array(Image.open(f'media/hero/{k}.webp').convert('RGBA')).astype(int)
  H=src.shape[0]
  for i in range(n):
    sl=slice(i*w,(i+1)*w); f=src[:,sl]; c=cur[:,sl]
    lu=f[...,0]*.3+f[...,1]*.59+f[...,2]*.11
    blk=(f[...,3]>100)&(lu<22); blk[:int(H*.6)]=False
    ok=(f[...,3]>100)&~blk
    y0=int(H*.6)
    for x in range(w):
      ys=np.where(blk[:,x])[0]
      if len(ys)==0: continue
      top,bot=ys.min(),ys.max()
      above=ok[max(0,top-6):top,x].any(); below=ok[bot+1:min(H,bot+40),x].any()
      if above and below:
        for y in ys: c[y,x]=[58,44,34,255]
        for y in range(bot+1,H):
          if ok[y,x] and lu[y,x]>=22: c[y,x]=f[y,x]
    # 위아래가 다시 이어졌으니 떠 있던 발 조각 복원(원본의 발)
    al=c[...,3]>40; lab,m=nd.label(al)
    if m>1:
      sz=nd.sum(al,lab,range(1,m+1)); big=np.argmax(sz)+1
      for j in range(1,m+1):
        if j!=big and sz[j-1]<60:
          ys=np.where((lab==j).any(1))[0]
          if ys.min()>H*.75: c[lab==j]=0
    cur[:,sl]=c
  Image.fromarray(cur.astype(np.uint8)).save(f'media/hero/{k}.webp',lossless=True); print('ok',k)
