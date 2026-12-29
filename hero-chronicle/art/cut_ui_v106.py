"""v1.06 UI 원화 자르기: art/ui_v106/{hud_bars,menu_btns,menu}.webp → media/ui/ (HP · MP 틀과 채움, 메뉴 버튼 7, 메뉴 창 아이콘) + 로딩 · 선택 배경"""
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = 'art/ui_v106/'; O = 'media/ui/'
def rgb(p): return np.array(Image.open(p).convert('RGB'))
def poly(size, pts, ss=4):
    m = Image.new('L', (size[0] * ss, size[1] * ss), 0); ImageDraw.Draw(m).polygon([(x * ss, y * ss) for x, y in pts], fill=255); return np.array(m.resize(size, Image.LANCZOS))
def save(a, alpha, name, size=None):
    im = Image.fromarray(np.dstack([a, alpha]).astype(np.uint8), 'RGBA')
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(O + name + '.webp', quality=92, method=6); return im
# --- HP · MP: 좌표는 (20,10) 부터 두 배로 본 그림에서 잰 값 → 원본 좌표로
OUT = [(229,32),(266,71),(437,72),(452,88),(630,88),(646,105),(1735,105),(1750,91),(1845,91),(1922,210),(1846,336),(1750,336),(1732,316),(1547,316),(1510,371),(646,371),(630,386),(448,386),(436,397),(292,392),(262,396),(229,429),(196,395),(150,384),(92,366),(91,342),(74,292),(66,264),(31,230),(66,196),(74,168),(91,118),(92,96),(140,94),(170,78),(196,68)]
HOLE = [(410,126),(1797,126),(1860,211),(1797,297),(406,297),(396,264),(426,230),(398,198)]
src = rgb(D + 'hud_bars.webp'); X0, Y0, W, H = 30, 20, 956, 208
for name, dx in (('hp', 0), ('mp', 982)):
    a = src[Y0:Y0 + H, X0 + dx:X0 + dx + W].copy(); f = lambda P: [(x / 2 + 20 - X0, y / 2 + 10 - Y0) for x, y in P]
    out, hole = poly((W, H), f(OUT)), poly((W, H), f(HOLE)); save(a, np.clip(out.astype(int) - hole, 0, 255), 'bar_' + name)
    bx0, by0, bx1, by1 = 384 // 2 + 20 - X0, 124 // 2 + 10 - Y0, 1862 // 2 + 20 - X0, 299 // 2 + 10 - Y0; b = a[by0:by1, bx0:bx1].copy()
    # 숫자가 있던 자리: 양옆 깨끗한 열 사이를 이어서 채움
    q = b.astype(float); x0, x1 = 340 - bx0 - 34, 770 - bx0 - 6; L, R = q[:, x0 - 14:x0].mean(1), q[:, x1:x1 + 14].mean(1); t = np.linspace(0, 1, x1 - x0)[None, :, None]
    mid = L[:, None] * (1 - t) + R[:, None] * t; k = np.zeros(q.shape[:2]); k[:, x0 + 8:x1 - 8] = 1; k = cv2.GaussianBlur(k, (0, 0), 6, borderType=cv2.BORDER_REPLICATE)[..., None]
    pad = q.copy(); pad[:, x0:x1] = mid; b = (q * (1 - k) + pad * k).clip(0, 255).astype(np.uint8)
    # 왼쪽 메달에 가려지는 곳은 옆 색으로
    for i in range(24): b[:, i] = b[:, 24]
    Image.fromarray(b).save(O + f'bar_{name}_fill.webp', quality=90, method=6); print(name, 'inner', bx0 / W, by0 / H, (bx1 - bx0) / W, (by1 - by0) / H)
# --- 아래 메뉴 버튼 7
src = rgb(D + 'menu_btns.webp'); ref = None; T = []
for i in range(7):
    x = round(13 + i * 277.3); best = None
    for ox in (-1, 0, 1, 2):
        t = src[26:268, x + ox:x + ox + 245]
        if ref is None: best = t; break
        e = np.abs(t[:45].astype(int) - ref[:45]).mean()
        if best is None or e < be: best, be = t, e
    if ref is None: ref = best
    T.append(best)
med = T[0].copy(); m = np.zeros((242, 245), np.uint8); m[180:230, 210:232] = 255; med = cv2.inpaint(med, m, 5, cv2.INPAINT_TELEA)   # 글자가 가장 좁은 I 버튼의 아래쪽
al = poly((245, 242), [(9, 1), (236, 1), (243, 8), (243, 232), (236, 240), (9, 240), (1, 232), (1, 8)])
for n, t in zip(['inv', 'stat', 'skill', 'quest', 'craft', 'cash', 'menu'], T):
    t = t.astype(float); k = np.zeros((242, 245)); k[183:, :] = 1; k = cv2.GaussianBlur(k, (0, 0), 1.5)[..., None]; save(t * (1 - k) + med * k, al, 'mb_' + n, (164, 162))
# --- 메뉴 창 아이콘
src = rgb(D + 'menu.webp'); B = dict(gear=(93,82,158,148), save=(530,232,592,294), export=(423,382,496,446), load=(423,530,496,592), set=(455,677,521,742), move=(460,827,525,890), mute=(520,980,587,1038), tube=(430,1123,496,1190), asgard=(360,1270,432,1342), help=(538,1420,609,1491), title=(379,1569,452,1640), trash=(438,1722,494,1788))
sheet = Image.new('RGBA', (12 * 90, 90), (140, 95, 40, 255)); 
for q, (n, (x0, y0, x1, y1)) in enumerate(B.items()):
    p = 9; c = src[y0 - p:y1 + p, x0 - p:x1 + p]; big = cv2.resize(c, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC); m = np.zeros(big.shape[:2], np.uint8)
    cv2.grabCut(big[..., ::-1].copy(), m, (18, 18, big.shape[1] - 36, big.shape[0] - 36), np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT)
    fg = ((m == 1) | (m == 3)).astype(np.uint8); fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    if n != 'mute' and n != 'gear':   # 안쪽 구멍 메우기
        cs, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); fg = cv2.drawContours(np.zeros_like(fg), [k for k in cs if cv2.contourArea(k) > 40], -1, 1, -1)
    a = cv2.GaussianBlur(fg.astype(np.float32) * 255, (0, 0), 2); s = max(big.shape[:2]); im = Image.fromarray(np.dstack([big, a.astype(np.uint8)]), 'RGBA'); sq = Image.new('RGBA', (s, s)); sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); sq = sq.resize((84, 84), Image.LANCZOS)
    sq.save(O + 'mi_' + n + '.webp', quality=92, method=6); sheet.paste(sq, (q * 90 + 3, 3), sq)
# 소리 켜기: 같은 색의 빗금 없는 스피커
im = Image.new('RGBA', (336, 336)); d = ImageDraw.Draw(im); K = (38, 24, 14, 255)
for r in (128, 88): d.arc((150 - r, 168 - r, 150 + r, 168 + r), -48, 48, K, 34)
for r in (122, 82): d.arc((150 - r, 168 - r, 150 + r, 168 + r), -44, 44, (92, 150, 200, 255), 20)
d.polygon([(82, 118), (168, 46), (168, 290), (82, 218)], K); d.rounded_rectangle((36, 112, 98, 224), 14, K); d.polygon([(90, 126), (156, 70), (156, 266), (90, 210)], (232, 196, 136, 255)); d.rounded_rectangle((46, 122, 88, 214), 8, (92, 150, 200, 255))
im.resize((84, 84), Image.LANCZOS).save(O + 'mi_sound.webp', quality=92, method=6)
for n in ('loading_bg', 'select_bg'): Image.open(f'art/maps/src_{n}.webp').convert('RGB').resize((1920, 1080), Image.LANCZOS).save(f'media/{n}.webp', quality=86, method=6)
import sys
if len(sys.argv) > 1:   # 확인용 한 장
    o = Image.new('RGB', (1960, 1000), (90, 110, 90)); 
    for i, n in enumerate(('hp', 'mp')):
        f = Image.open(O + f'bar_{n}_fill.webp').convert('RGB'); fr = Image.open(O + f'bar_{n}.webp'); o.paste(f, (10 + i * 970 + bx0, 10 + by0)); o.paste(fr, (10 + i * 970, 10), fr); o.paste(f, (10 + i * 970, 240)); o.paste(fr, (10 + i * 970, 340), fr)
    for i, n in enumerate(['inv', 'stat', 'skill', 'quest', 'craft', 'cash', 'menu']): t = Image.open(O + 'mb_' + n + '.webp'); o.paste(t, (10 + i * 175, 560), t)
    o.paste(sheet.resize((1620, 135)).convert('RGB'), (10, 740)); t = Image.open(O + 'mi_sound.webp'); o.paste(t, (1700, 760), t); o.save(sys.argv[1])
