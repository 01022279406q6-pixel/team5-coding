# 오딘전 2페이즈 발판 시트 · 흑마법 문양 (아트 요청서 OD1): art/props/tiles_od.webp · od_brand.webp → media/props/od_tiles.webp · od_brand.webp
# 발판 한 칸 = 화면 64×32 마름모 + 아래 두께. 두 배 크기로 저장하고, 위 꼭짓점이 (CX, TOP) 에 오도록 맞춤.
import os
import numpy as np
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(R, '..', 'media', 'props')
a = Image.open(os.path.join(R, 'props', 'tiles_od.webp')).convert('RGB'); A = np.array(a)
APEX = [135, 592, 1051]; CXS = [390, 1036, 1683, 2329]      # 각 칸 위 꼭짓점 (시트 좌표)
CW, CH, CX, TOP = 144, 96, 72, 6                            # 한 칸 크기 · 꼭짓점 자리 (2배 px)
KX, KY = 131 / 559, 66 / 314                                # 가로 65.5 · 세로 33 (옆 칸과 살짝 겹치게)
sheet = Image.new('RGBA', (CW * 12, CH))
for r in range(3):
    for c in range(4):
        x0 = CXS[c] - CX / KX; y0 = APEX[r] - TOP / KY; box = (x0, y0, x0 + CW / KX, y0 + CH / KY)
        t = a.transform((CW * 4, CH * 4), Image.AFFINE, ((box[2] - box[0]) / (CW * 4), 0, box[0], 0, (box[3] - box[1]) / (CH * 4), box[1]), Image.BICUBIC).resize((CW, CH), Image.LANCZOS)
        p = np.array(t).astype(float); al = np.clip((p.max(2) - 14) / 30, 0, 1)
        k = np.maximum(al, 1e-3)[..., None]; rgb = np.clip(p / np.maximum(k, 0.35), 0, 255)
        sheet.paste(Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA'), ((r * 4 + c) * CW, 0))
# 줄눈: 칸 경계가 또렷하게 · 잔금 칸(2)은 살짝 어둡고 금이 진하게
S4 = Image.new('RGBA', (CW * 12 * 4, CH * 4)); e = ImageDraw.Draw(S4)
for i in range(12):
    X = i * CW + CX; e.polygon([(q[0] * 4, q[1] * 4) for q in [(X, TOP + 1), (X + 63, TOP + 32), (X, TOP + 63), (X - 63, TOP + 32)]], outline=(8, 14, 28, 150), width=5)
sheet.alpha_composite(S4.resize(sheet.size, Image.LANCZOS))
c2 = np.array(sheet.crop((2 * CW, 0, 3 * CW, CH))).astype(float); l = c2[..., :3].mean(2); m = l[l > 20].mean(); c2[..., :3] = np.clip((c2[..., :3] - m) * 1.9 + m * 0.72, 0, 255); sheet.paste(Image.fromarray(c2.astype(np.uint8), 'RGBA'), (2 * CW, 0))
f = os.path.join(OUT, 'od_tiles.webp')
if os.path.exists(f): os.remove(f)
sheet.save(f, quality=92, method=6)
b = np.array(Image.open(os.path.join(R, 'props', 'od_brand.webp')).convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(float)
al = np.clip((b.max(2) - 10) / 90, 0, 1); Image.fromarray(np.dstack([np.clip(b / np.maximum(al, 0.3)[..., None], 0, 255), al * 255]).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'od_brand.webp'), quality=90, method=6)
print('ok', sheet.size)
