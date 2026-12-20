# v0.40: 메인 퀘스트 이정표 화살표 8종 (art/ui/src_wp_arrows.webp, 4×2 칸 · 검은 바탕) → media/ui/wp_0..7.webp
# 검은 바탕은 밝기로 걷어내고(빛 번짐은 반투명으로 남김) 알맞게 잘라 128px 안으로 줄임. 화살표는 모두 오른쪽 위(-45°)를 가리킴.
import os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = np.array(Image.open(os.path.join(ROOT, 'art', 'ui', 'src_wp_arrows.webp')).convert('RGB')).astype(np.float32)
H, W = src.shape[:2]; cw, ch = W / 4, H / 2
for i in range(8):
    r, c = divmod(i, 4)
    cell = src[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)]
    mx = cell.max(axis=2)
    a = np.clip((mx - 14) / 70, 0, 1)
    rgb = np.clip(cell / np.maximum(a[..., None], 1e-3), 0, 255) * (a[..., None] > 0)
    out = np.dstack([rgb, a * 255]).astype(np.uint8)
    ys, xs = np.where(out[:, :, 3] > 12); pad = 3
    out = out[max(0, ys.min() - pad):ys.max() + pad + 1, max(0, xs.min() - pad):xs.max() + pad + 1]
    im = Image.fromarray(out, 'RGBA'); im.thumbnail((128, 128), Image.LANCZOS)
    im.save(os.path.join(ROOT, 'media', 'ui', f'wp_{i}.webp'), quality=90, method=6); print(i, im.size)
