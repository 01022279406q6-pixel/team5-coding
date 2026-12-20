"""거너 공격 모션의 회색 총구 연기가 칸 가장자리에서 네모나게 잘려 보이는 것을 가장자리 쪽으로 부드럽게 흐리고,
해비거너 여 앞모습 어깨 위의 새까만 연기 덩어리(잡티처럼 보임)를 지운다."""
import json,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
s=open('src/hero_art.js').read(); A=json.loads(s[s.index('const HERO_ART = ')+17:].strip().rstrip(';'))
def load(k):
  return A[k], np.array(Image.open(f'media/hero/{k}.webp').convert('RGBA')).astype(float)
def save(k,a): Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f'media/hero/{k}.webp',lossless=True)
def edge_fade(k,R=18):
  M,a=load(k); w=M['w']; n=M.get('n',1); H=a.shape[0]
  yy,xx=np.mgrid[0:H,0:w]; d=np.minimum(np.minimum(xx,w-1-xx),yy).astype(float)
  ramp=np.clip(d/R,0,1)
  for i in range(n):
    f=a[:,i*w:(i+1)*w]; rgb=f[...,:3]; lu=rgb@[.3,.59,.11]; sat=rgb.max(-1)-rgb.min(-1)
    g=(sat<34)&(lu<150)&(f[...,3]>0)
    f[...,3]=np.where(g,f[...,3]*ramp,f[...,3])
  save(k,a); print('fade',k)
def black_puffs(k,top=0.42):
  M,a=load(k); w=M['w']; n=M.get('n',1); H=a.shape[0]; tot=0
  for i in range(n):
    f=a[:,i*w:(i+1)*w]; rgb=f[...,:3]; op=f[...,3]>30; lu=rgb@[.3,.59,.11]; sat=rgb.max(-1)-rgb.min(-1)
    b=op&(lu<48)&(sat<28); b[int(H*top):]=False
    lab,m=nd.label(b)
    for j in range(1,m+1):
      cm=lab==j
      if cm.sum()<25: continue
      ring=nd.binary_dilation(cm,np.ones((5,5)))&~cm
      if (ring&op&~b).sum()/max(1,ring.sum())<0.4:
        rm=nd.binary_dilation(cm,np.ones((3,3)))&(lu<80)&(sat<35)
        f[rm,3]=0; tot+=int(rm.sum())
  save(k,a); print('puff',k,tot)
for k in ['gunner_m_atk_front','gunner_f_atk_front','gunner_f_atk_right','gunner_f_atk_left','gunner_m_atk_back','gunner_f_atk_back']: edge_fade(k)
black_puffs('heavygunner_f_atk_front')
