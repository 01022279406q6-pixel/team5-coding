"""v0.57 리메이크 보스: 측면 GIF(_side)와 전면 GIF(_fb)의 그림 축척이 서로 달라, 측면 띠(left/right)를 전면 몸 높이에 맞춰 다시 키움/줄임.
(art/cut_remake.py 다음에 실행) — 프레임마다 보이는 부분 높이의 중앙값으로 비교."""
import glob, json, os, re
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); MP = os.path.join(ROOT, 'src', 'mob_art.js')
txt = open(MP, encoding='utf-8').read(); m0 = re.search(r'const MOB_ART = (\{.*?\});', txt, re.S); meta = json.loads(m0.group(1))
def hmed(nm):
    M = meta[nm]; a = np.array(Image.open(os.path.join(ROOT, 'media', 'mobs', nm + '.webp')).convert('RGBA'))[..., 3]; hs = []
    for i in range(M['n']):
        ys = np.where((a[:, i * M['w']:(i + 1) * M['w']] > 40).any(axis=1))[0]
        if len(ys): hs.append(ys[-1] - ys[0] + 1)
    return float(np.median(hs))
for f in sorted(glob.glob(os.path.join(HERE, 'mobs', 'remake', 'boss_*_fb.gif'))):
    b = os.path.basename(f)[5:-7]; hf = hmed(b + '_front'); hs = (hmed(b + '_left') + hmed(b + '_right')) / 2
    r = max(0.6, min(1.6, hf / hs))
    if abs(r - 1) < 0.06: print(b, 'ok', round(r, 2)); continue
    for d in ('left', 'right'):
        nm = f'{b}_{d}'; M = meta[nm]; im = Image.open(os.path.join(ROOT, 'media', 'mobs', nm + '.webp')).convert('RGBA')
        W2, H2 = max(1, round(M['w'] * r)), max(1, round(M['h'] * r)); out = Image.new('RGBA', (W2 * M['n'], H2))
        for i in range(M['n']): out.paste(im.crop((i * M['w'], 0, (i + 1) * M['w'], M['h'])).resize((W2, H2), Image.LANCZOS), (i * W2, 0))
        out.save(os.path.join(ROOT, 'media', 'mobs', nm + '.webp'), quality=86, method=6)
        M.update(w=W2, h=H2, ax=round(M['ax'] * r, 1), ay=round(M['ay'] * r, 1))
    print(b, 'sides x', round(r, 2))
open(MP, 'w', encoding='utf-8').write(txt[:m0.start(1)] + json.dumps(meta) + txt[m0.end(1):])
