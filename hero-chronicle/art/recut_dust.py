"""v1.10 흙먼지가 이는 공격 그림 다시 자르기 (rembg 가 몽둥이 · 몸을 먼지와 함께 지우던 문제): 새까만 배경 GIF 에서 몸 = 밝은 덩어리(구멍 메움), 먼지 = 밝기만큼 투명.
실행: python3 art/recut_dust.py [--any] boss_grom_atk …"""
import sys, os, numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageSequence
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_r3_mobs as R
def load(f): return [np.array(x.convert('RGB')).astype(np.float32) for x in ImageSequence.Iterator(Image.open(f))]
GREEN = [False]   # 초록 말랑이: 몸 = 밝은 초록
def matte(c):
    c = c.copy(); c[620:, 540:] = 0   # ✦ 워터마크 자리
    m = c.max(2); core = nd.binary_closing(np.pad(m > (92 if GREEN[0] else 34), 6), iterations=3)[6:-6, 6:-6]; core = nd.binary_opening(core, iterations=2); lab, n = nd.label(core)
    sat = ((m > 105) & (c[..., 1] - c[..., 0] > 35)) if GREEN[0] else c[..., 2] - c[..., 0] * .9 > 4   # 푸른 살: 몸이 있는 덩어리
    cnt = nd.sum(sat, lab, range(n + 1)); cnt[0] = 0; b = lab == int(np.argmax(cnt)); b = nd.binary_fill_holes(b)
    blue = nd.binary_dilation(nd.binary_opening(sat & b & (m > 40), iterations=1), iterations=4 if GREEN[0] else 26) & b   # 몸 가까이 = 불투명, 멀리 이어진 먼지는 제외
    brt = nd.binary_opening(b & (m > 88), iterations=1); brt = nd.binary_dilation(brt, iterations=3) & b; body = nd.binary_fill_holes(blue | brt)
    dk = nd.binary_opening(m < 9, iterations=1); L, q = nd.label(dk); big = np.isin(L, 1 + np.where(nd.sum(dk, L, range(1, q + 1)) > 30)[0]); body &= ~nd.binary_dilation(big, iterations=1)   # 먼지 고리에 갇힌 검은 바탕
    a = np.clip((m - 6) * 3.1, 0, 215); soft = nd.gaussian_filter(body.astype(np.float32), 1.1) * 255; soft = np.where(nd.binary_erosion(body, iterations=2), 255, soft)
    al = np.maximum(a, np.where(body, np.minimum(soft, np.clip((m - 4) * 14, 60, 255)), 0)); al[m < 7] = np.where(nd.binary_erosion(body, iterations=2), 255, 0)[m < 7]
    k = np.where(body, 1, np.clip(al / 255, .2, 1))[..., None]
    return np.dstack([np.clip(c / k, 0, 255), al]), body
def matte_any(c):   # v1.11 밝은 몸 아무 색이나: 몸 = 가장 큰 밝은 덩어리(닫고 구멍 메움), 둘레의 어두운 먼지 · 불빛 = 밝기만큼 투명
    c = c.copy(); c[620:, 540:] = 0; m = c.max(2); p = 10; core = nd.binary_closing(np.pad(m > 30, p), iterations=4)[p:-p, p:-p]; core = nd.binary_opening(core, iterations=1); lab, n = nd.label(core)
    if not n: return np.dstack([c, np.zeros_like(m)]), core
    sz = nd.sum(m > 80, lab, range(n + 1)); sz[0] = 0; b = nd.binary_fill_holes(lab == int(np.argmax(sz))); dk = nd.binary_opening(m < 9, iterations=2); L, q = nd.label(dk); big = np.isin(L, 1 + np.where(nd.sum(dk, L, range(1, q + 1)) > 60)[0]); b &= ~nd.binary_dilation(big, iterations=1)
    near = nd.binary_dilation(m > 95, iterations=7); solid = b & near   # 밝은 살 가까이의 어두운 외곽선 · 주름 = 몸
    a = np.clip((m - 5) * 1.3, 0, 255); s = nd.gaussian_filter(solid.astype(np.float32), 1) * 255; s = np.where(nd.binary_erosion(solid, iterations=2), 255, np.minimum(s, np.clip((m - 3) * 12, 0, 255))); al = np.maximum(a, np.where(solid, s, 0))
    return np.dstack([np.clip(c / np.where(solid, 1, np.clip(al / 255, .06, 1))[..., None], 0, 255), al]), b
def matte_dark(c):   # v1.11 어두운 옷 · 머리(전직 교관 · 고블린 전사): 문턱을 아주 낮춰 몸 전체를 한 덩어리로
    c = c.copy(); c[620:, 540:] = 0; m = nd.gaussian_filter(c.max(2).astype(np.float32), .7); core = nd.binary_closing(nd.binary_opening(m > 9, iterations=1), iterations=3); lab, n = nd.label(core)
    sz = nd.sum(core, lab, range(n + 1)); b = np.isin(lab, [i for i in range(1, n + 1) if sz[i] > max(sz[1:].max() * .02, 200)]); H, q = nd.label(~b)
    for i in range(1, q + 1):
        z = H == i
        if z.sum() < 80 or (z.sum() < 6000 and m[z].mean() > 5): b |= z
    a = nd.gaussian_filter(b.astype(np.float32), .8) * 255; al = np.where(nd.binary_erosion(b, iterations=2), 255, np.minimum(a, np.clip((m - 4) * 16, 0, 255))); return np.dstack([c, al]), b
DARK = '--dark' in sys.argv
ANY = '--any' in sys.argv
def run(b):
    GREEN[0] = 'mslime' in b
    key, pose, grp = R.key_of(b); F = R.FG[grp]; old = R.old_meta(); D = os.path.join(R.HERE, 'mobs', 'r3', b); fb, sd = load(D + '_fb.gif'), load(D + '_side.gif'); sv = R.SIDES.get(b, 'LR'); res = {}
    src = {'front': (fb, 0), 'back': (fb, 1), 'left': (sd, sv.index('L')), 'right': (sd, sv.index('R'))}
    for d, (fr, h) in src.items():
        C = [(matte_dark if DARK else matte_any if ANY else matte)(fr[i][:, h * 640:(h + 1) * 640]) for i in range(1, len(fr), 2)]; b0 = C[0][1]; ys, xs = np.where(b0); foot = xs[ys > ys.max() - 12]; ax, ay = float(foot.mean()), float(ys.max() + 1); k = R.old_h(old, key, d) * F / (ys.max() - ys.min() + 1)
        al = np.max([c[0][..., 3] for c in C], 0) > 30; Y, X = np.where(al); x0, x1, y0, y1 = X.min(), X.max() + 1, Y.min(), Y.max() + 1; w, hh = round((x1 - x0) * k), round((y1 - y0) * k)
        im = Image.new('RGBA', (w * len(C), hh))
        for i, (c, _) in enumerate(C): im.paste(Image.fromarray(c[y0:y1, x0:x1].clip(0, 255).astype(np.uint8), 'RGBA').resize((w, hh), Image.LANCZOS), (i * w, 0))
        nm = f'{key}_{pose}_{d}'; im.save(os.path.join(R.ROOT, 'media', 'mobs', nm + '.webp'), quality=88, method=6); res[nm] = {'w': w, 'h': hh, 'ax': round((ax - x0) * k, 1), 'ay': round((ay - y0) * k, 1), 'n': len(C), 'fps': 15}; print(nm, res[nm])
    R.meta_rw(lambda c: c.update(res))
if __name__ == '__main__': [run(b) for b in sys.argv[1:] if b[0] != '-']
