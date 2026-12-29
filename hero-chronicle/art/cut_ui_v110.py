"""v1.10 UI 원화 자르기: art/ui_v110/*.webp → media/ui/em_*.webp (아이콘 36) · xp_frame/xp_fill · boss_frame"""
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
A = lambda n: np.array(Image.open(f'art/ui_v110/{n}.webp').convert('RGB')).astype(np.float32); O = 'media/ui/'
def cut(a, soft=False):
    """검은 배경 빼기: 가장자리에서 이어진 검정만 투명 (안쪽 어두운 부분은 그대로). 아이콘은 크게 뚫린 구멍도 비움"""
    m = a.max(2); bg = m < 9; lab, k = nd.label(bg); keep = np.zeros(k + 1, bool); e = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]); keep[np.unique(e)] = True
    sz = nd.sum(bg, lab, range(k + 1)); keep |= sz > 500; keep[0] = False
    out = keep[lab]; d = nd.distance_transform_edt(~out); al = np.where(out, 0, 255.)
    edge = d < (70 if soft else 3); al = np.where(edge & ~out, np.clip(m * (3.2 if soft else 7), 0, 255), al)
    al = np.where(d >= 3, np.maximum(al, 0 if soft else 255), al); k2 = np.clip(al / 255, .05, 1)[..., None]
    return np.dstack([np.clip(a / k2, 0, 255) if soft else a, al]).clip(0, 255).astype(np.uint8)
def icons(n, names):
    a = A(n); H, W = a.shape[:2]; r = []
    for i, k in enumerate(names):
        x, y = i % 4 * W // 4, i // 4 * H // 3; c = Image.fromarray(cut(a[y:y + H // 3, x:x + W // 4], k in ('forge', 'swirl')), 'RGBA'); b = Image.fromarray((np.array(c)[..., 3] > 60).astype(np.uint8) * 255).getbbox(); c = c.crop(b)
        s = max(c.size); q = Image.new('RGBA', (s, s)); q.paste(c, ((s - c.width) // 2, (s - c.height) // 2)); q = q.resize((96, 96), Image.LANCZOS); q.save(O + 'em_' + k + '.webp', quality=92, method=6); r.append(q)
    return r
R = icons('ico_town', 'shop anvil forge gear box power lock unlock sort salvage dice target'.split()) + icons('ico_set', 'note bell buff cursor key compass ticket zoom calendar undo quest check'.split()) + icons('ico_story', 'fallen trophy star2 star3 stele talk camp swirl bridge mind warn loop'.split())
def crop(n, b): return Image.fromarray(cut(A(n)[b[1]:b[3], b[0]:b[2]]), 'RGBA')
x = crop('bar_xp', (56, 288, 1944, 456)); x.resize((x.width // 2, x.height // 2), Image.LANCZOS).save(O + 'xp_frame.webp', quality=92, method=6)
Image.open('art/ui_v110/bar_xp.webp').convert('RGB').crop((150, 750, 1850, 821)).resize((850, 36), Image.LANCZOS).save(O + 'xp_fill.webp', quality=90, method=6)
b = crop('bar_boss', (60, 318, 1940, 736)); b = b.resize((b.width * 3 // 5, b.height * 3 // 5), Image.LANCZOS); b.save(O + 'boss_frame.webp', quality=92, method=6); print(b.size)
if len(sys.argv) > 1:
    o = Image.new('RGB', (1200, 900), (120, 95, 70)); [o.paste(q, (i % 12 * 100, i // 12 * 100), q) for i, q in enumerate(R)]
    for i, q in enumerate(R): t = q.resize((22, 22), Image.LANCZOS); o.paste(t, (i * 30, 305), t)
    o.paste(b, (30, 340), b); y = Image.open(O + 'xp_frame.webp'); o.paste(y, (30, 620), y); o.paste(Image.open(O + 'xp_fill.webp'), (30, 720)); o.save(sys.argv[1])
