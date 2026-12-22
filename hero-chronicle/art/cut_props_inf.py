"""v0.57 무한 모드 소품 (art/inf/props_inf.png, 윗줄 4칸) → media/props/inf_<이름>.webp
빛나는 소품(균열 · 소환진)은 밝기를 투명도로 써서 검은 배경 위 빛을 살리고, 비석은 rembg 로 오림."""
import os
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
S = new_session('isnet-general-use')
KEYS = ['inf_rift', 'inf_restrift', 'inf_circle', 'inf_stele']; GLOW = {'inf_rift', 'inf_restrift', 'inf_circle'}
im = np.array(Image.open(os.path.join(HERE, 'inf', 'props_inf.png')).convert('RGB').resize((2720, 1360), Image.LANCZOS))
cw = 680
for i, key in enumerate(KEYS):
    c = np.ascontiguousarray(im[:680, i * cw:(i + 1) * cw]); mx = c.max(axis=2).astype(np.float32)
    al = np.array(remove(Image.fromarray(c), session=S))[..., 3].astype(np.float32)
    if key in GLOW: a = np.maximum(al, np.clip((mx - 10) * 2.4, 0, 255))
    else: a = al
    a[mx < 6] = 0
    rgb = c.astype(np.float32)
    if key in GLOW:   # 검은 배경과 섞인 빛 색을 되살림
        f = np.clip(a / 255, 1e-3, 1)[..., None]; rgb = np.clip(rgb / np.maximum(f, mx[..., None] / 255 + 1e-3), 0, 255)
    out = np.dstack([rgb.astype(np.uint8), a.astype(np.uint8)])
    ys, xs = np.where(a > 20); out = out[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]
    Image.fromarray(out, 'RGBA').save(os.path.join(ROOT, 'media', 'props', key + '.webp'), quality=88, method=6)
    print(key, out.shape[1], out.shape[0])
