#!/usr/bin/env python3
"""공격 · 특수기 그림의 첫 자세를 대기 그림과 같은 크기 · 같은 발 높이로 맞춤 (cut_r32.py 뒤에 돌림, 여러 번 돌려도 됨)
   python3 art/fit_atk.py [--check]"""
import re,json,numpy as np,cv2,sys
from PIL import Image
P=__file__.rsplit('/art/',1)[0]+'/' if '/art/' in __file__ else './'
def load(f,v): s=open(P+f).read(); return json.JSONDecoder().raw_decode(s.split('const '+v+' = ',1)[1])[0]
H=load('src/hero_art.js','HERO_ART');M=load('src/mob_art.js','MOB_ART')
def meas(D,dr,n,fr):
    m=D[n];im=np.array(Image.open(P+'media/'+dr+'/'+n+'.webp').convert('RGBA'))[...,3];o=[]
    for i in fr:
        a=(im[:,i*m['w']:(i+1)*m['w']]>150).astype(np.uint8);a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((3,3)));k,l,s,_=cv2.connectedComponentsWithStats(a,8)
        if k<2: continue
        j=1+s[1:,4].argmax();o.append((s[j,3],s[j,1]+s[j,3]-m['ay'],s[j,0]+s[j,2]/2-m['ax'],s[j,4]**.5))
    return np.median(o,axis=0)
CHECK='--check' in sys.argv; n=0
N=[(H,'hero',f'{c}_{g}') for c in 'beginner warrior mage archer assassin fighter'.split() for g in 'mf']+[(M,'mobs',k) for k in 'fslime lightbat deer shade vine elfguard thornGolem thornGuard mothQueen elfCaptain kingSlime batChief'.split()]
for D,dr,k in N:
    for p in ('atk','sp'):
        for d in ('front','back','left','right'):
            a,b=f'{k}_idle_{d}',f'{k}_{p}_{d}'
            if a not in D or b not in D: continue
            i=meas(D,dr,a,range(D[a]['n']));j=meas(D,dr,b,(0,1))
            r=j[0]/i[0];q=j[3]/i[3];db=(j[1]-i[1])/i[0];m=D[b]
            big=(r>1.06 and q>1.08) or (r<.92 and q<.92);k2=1/(r*q)**.5 if big else 1
            if abs(k2-1)<.03 and abs(db)<.04: continue
            print(f'{b:28s} 키비 {r:.2f} 넓이비 {q:.2f} 바닥차 {db:+.2f} → 배율 {k2:.2f}');n+=1
            if CHECK: continue
            if k2!=1:
                f=P+'media/'+dr+'/'+b+'.webp';im=Image.open(f).convert('RGBA');w,h=max(1,round(m['w']*k2)),max(1,round(m['h']*k2));o=Image.new('RGBA',(w*m['n'],h))
                for t in range(m['n']): o.paste(im.crop((t*m['w'],0,(t+1)*m['w'],m['h'])).resize((w,h),Image.LANCZOS),(t*w,0))
                o.save(f,quality=88,method=6);m['w'],m['h'],m['ax'],m['ay']=w,h,round(m['ax']*k2,1),round(m['ay']*k2,1)
            j=meas(D,dr,b,(0,1));m['ay']=round(m['ay']+float(j[1]-i[1]),1)
print(n,'개')
if not CHECK:
    for f,v,D in (('src/hero_art.js','HERO_ART',H),('src/mob_art.js','MOB_ART',M)):
        s=open(P+f).read();h,b=s.split('const '+v+' = ',1);_,e=json.JSONDecoder().raw_decode(b);open(P+f,'w').write(h+'const '+v+' = '+json.dumps(D,ensure_ascii=False,separators=(',',':') if '": ' not in b[:200] else None)+b[e:])
