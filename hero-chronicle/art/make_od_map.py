# 오딘 2페이즈 맵 「긴눙가가프의 밑바닥」(as_root): 배경 그림 + 36×36 발판 자리. 발판은 게임이 그리므로(src/hb_od2.js) 배경은 그대로 씀.
# make_maps.py 가 불러 쓰고, 이 파일만 따로 실행하면 src/maps_art.js 의 as_root 만 바꿈.
import os, re, json
from PIL import Image, ImageDraw
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
N, X0, Y0 = 36, 53, 53                      # 발판 수 · 왼쪽 위 칸 (hb_od2.js OD2 와 같은 값)
IW, IH, CELL = 4096, 2304, 8
U0, V0 = IW / 2, -IW / 4
def build():
    im = Image.open(os.path.join(HERE, 'maps', 'map_od_gap.webp')).convert('RGB').resize((IW, IH), Image.LANCZOS)
    out = os.path.join(ROOT, 'media', 'maps', 'as_root.webp'); tmp = out + '.tmp.webp'; im.save(tmp, quality=84, method=6); os.replace(tmp, out)
    uv = lambda x, y: (U0 + (x - y) * 32, V0 + (x + y) * 16)
    w = Image.new('L', (IW // CELL, IH // CELL), 1); ImageDraw.Draw(w).polygon([tuple(q / CELL for q in uv(*p)) for p in [(X0, Y0), (X0 + N, Y0), (X0 + N, Y0 + N), (X0, Y0 + N)]], fill=0)
    b = np.array(w).flatten(); rle = []; cur = 0; n = 0
    for v in b:
        if v == cur: n += 1
        else: rle.append(int(n)); cur = v; n = 1
    rle.append(int(n)); c = X0 + N / 2; sz = int(np.ceil((IH - V0) / 16 / 2 + U0 / 32 / 2)) + 2
    return {'img': 'media/maps/as_root.webp', 'S': 1.0, 'U0': U0, 'V0': V0, 'iw': IW, 'ih': IH, 'w': sz, 'h': sz, 'mask': {'w': IW // CELL, 'h': IH // CELL, 'cell': CELL, 'rle': rle},
            'pts': {'start': [c + 5.5, c + 5.5], 'center': [c, c], 'light': [c, c]}, 'spawns': [], 'uniques': [{'type': 'odin2', 'x': c - 2, 'y': c - 2}], 'bld': []}
if __name__ == '__main__':
    p = os.path.join(ROOT, 'src', 'maps_art.js'); t = open(p, encoding='utf-8').read(); i = t.index('{'); M = json.loads(t[i:t.rindex(';')]); old = M['as_root']; new = build()
    print('old keys', sorted(old), {k: old[k] for k in old if k not in ('mask', 'spawns')}); M['as_root'] = new
    s = t[:i] + json.dumps(M, ensure_ascii=False) + ';\n'; os.remove(p); open(p, 'w', encoding='utf-8').write(s); print(new['w'], new['pts'])
