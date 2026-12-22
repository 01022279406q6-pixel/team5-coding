"""v0.57 보스 리메이크 원화: art/mobs/remake/boss_<종류>_<동작>_fb.gif (전면 · 후면 2칸) + _side.gif (측면 왼쪽 · 오른쪽 2칸), 1280×720
→ 4칸(전면/후면/왼쪽/오른쪽) 프레임으로 합친 뒤 cut_motion.run_anims 와 같은 방법으로 자름.
크기는 예전 원화와 같게: 방향마다 예전 띠 높이(MOB_ART <종류>_<동작>_<방향>.h)에 맞춤 → 게임 안 크기 · 판정은 그대로.
실행: python3 art/cut_remake.py [이름 일부 …]"""
import glob, json, os, re, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_motion as CM
HERE = CM.HERE; ROOT = CM.ROOT
MP = os.path.join(ROOT, 'src', 'mob_art.js')

_mask0 = CM.mask
DKV = [13]   # 이 밝기 아래 넓은 덩어리 = 배경 (가름처럼 몸이 검은 보스는 0 = 끔)
def mask_clean(c, rb=None):
    """rembg 가 몸으로 본 날개 · 다리 사이의 새까만 배경 덩어리를 투명하게 (넓고 거의 0 인 곳만)"""
    out = _mask0(c, rb)
    if out is None: return out
    mx = cv2.GaussianBlur(c.max(axis=2), (5, 5), 0)
    dark = cv2.morphologyEx((mx < DKV[0]).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark, 8)
    kill = np.zeros_like(dark)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 900: kill[lab == i] = 1
    kill = cv2.dilate(kill, np.ones((3, 3), np.uint8)) > 0
    out = out.copy(); out[kill] = 0
    return out
CM.mask = mask_clean

def compose(fb, sd):
    n = min(len(fb), len(sd)); out = []
    for i in range(n):
        h = min(fb[i].shape[0], sd[i].shape[0])
        out.append(np.concatenate([fb[i][:h], sd[i][:h]], axis=1))   # 원본 해상도 그대로: 전면 · 후면 · 왼쪽 · 오른쪽 (칸 640)
    return out

def main(filt):
    txt = open(MP, encoding='utf-8').read(); meta = json.loads(re.search(r'const MOB_ART = (\{.*?\});', txt, re.S).group(1))
    fs = sorted(glob.glob(os.path.join(HERE, 'mobs', 'remake', 'boss_*_fb.gif')), key=lambda f: ('_idle_' not in f, f))   # 대기를 먼저: 보스 배율을 정함
    K = {}
    for f in fs:
        b = os.path.basename(f)[:-7]; _, kind, pose = b.split('_', 2)
        if filt and not any(x in b for x in filt): continue
        sf = f[:-7] + '_side.gif'
        CM.GLOWFX = False; CM.USE_RB = os.environ.get('RB', '1') == '1'; CM.ADAPT = True
        CM.HOLE_MAX = int(os.environ.get('HOLE', '1600')); DKV[0] = 0 if kind == 'garm' else int(os.environ.get('DK', '13'))
        fr = CM.devignette(compose(CM.frames_of(f), CM.frames_of(sf)))
        if pose == 'idle': a, e = CM.pick_loop(fr); idx = list(range(a, e))
        else: idx = list(range(1, len(fr), 2))
        strips = CM.cut_strip([fr[i] for i in idx], 0, len(idx))
        # 보스 하나에 배율 하나(방향 · 동작끼리 크기가 같게): 새 대기가 있으면 예전 몸 높이(_base)에 맞춤, 없으면 이 동작의 예전 전면 높이에 맞춤
        if pose == 'idle' and kind + '_base' in meta: K[kind] = meta[kind + '_base'] / strips['front'][3]
        k = K.get(kind)
        if k is None:
            old = meta.get(f'{kind}_{pose}_front'); k = old['h'] / strips['front'][0][0].shape[0] if old else 0.5
        for d, (cells, ax, ay, hmed) in strips.items():
            nm = f'{kind}_{pose}_{d}'
            w, h = CM.save_strip(cells, k, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
            meta[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10 if pose == 'idle' else 15}
            print(' ', nm, 'k', round(k, 3), (w, h), flush=True)
        t2 = open(MP, encoding='utf-8').read(); m2 = re.search(r'const MOB_ART = (\{.*?\});', t2, re.S); cur = json.loads(m2.group(1))
        for k2, v2 in meta.items():
            if k2.startswith(f'{kind}_{pose}_'): cur[k2] = v2
        open(MP, 'w', encoding='utf-8').write(t2[:m2.start(1)] + json.dumps(cur) + t2[m2.end(1):])

if __name__ == '__main__': main(sys.argv[1:])
