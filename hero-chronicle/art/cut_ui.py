"""v0.29 UI 스타일 시안(art/ui/src_ui_ref.webp, 2536×1536) → media/ui/*.webp
양피지 대화창 테두리(9칸 조각), 어두운 판 테두리, 지명 띠, 퀘스트 두루마리, 버튼, 슬롯, 미니맵 틀, 골드 판, 캐릭터 판·방패, 메뉴 버튼.
시안에 쓰인 글자는 지우고(inpaint) 빈 판만 남김. 좌표는 시안 원본 픽셀.
실행: python3 art/cut_ui.py"""
import os
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'media', 'ui'); os.makedirs(OUT, exist_ok=True)
REF = np.array(Image.open(os.path.join(HERE, 'ui', 'src_ui_ref.webp')).convert('RGB'))
K = 2536 / 2464   # 시안을 볼 때 쓴 축소 배율 → 원본

def crop(x0, y0, x1, y1, scaled=True):
    if scaled: x0, y0, x1, y1 = (round(v * K) for v in (x0, y0, x1, y1))
    return REF[y0:y1, x0:x1].copy()

def erase_text(im, box=None, dark=True, diff=34, grow=2, rad=5):
    """글자 지우기: 둘레 색(큰 미디언)보다 확 어둡거나(dark) 밝은 픽셀을 inpaint"""
    g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY).astype(int)
    bg = cv2.medianBlur(g.astype(np.uint8), 31).astype(int)
    m = (g < bg - diff) if dark else (g > bg + diff)
    if box is not None:
        bm = np.zeros_like(m); x0, y0, x1, y1 = box; bm[y0:y1, x0:x1] = True; m &= bm
    m = cv2.dilate(m.astype(np.uint8), np.ones((grow * 2 + 1, grow * 2 + 1), np.uint8))
    return cv2.inpaint(im, m, rad, cv2.INPAINT_TELEA)

def cutout(arr, inset=4):
    """모양 있는 조각(띠·버튼·방패): GrabCut(가장자리 inset px 은 배경으로 시작)으로 바깥 배경을 투명하게"""
    h, w = arr.shape[:2]
    mask = np.zeros((h, w), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(arr, cv2.COLOR_RGB2BGR), mask, (inset, inset, w - inset * 2, h - inset * 2), bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # 구멍 메우기(바깥과 이어지지 않은 빈 곳)
    inv = (m == 0).astype(np.uint8); ff = np.zeros((h + 2, w + 2), np.uint8)
    for (x, y) in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if inv[y, x]: cv2.floodFill(inv, ff, (x, y), 0)
    m[inv > 0] = 255
    return cv2.GaussianBlur(m, (3, 3), 0)

def save(name, arr, alpha=None, q=92):
    im = Image.fromarray(arr if alpha is None else np.dstack([arr, alpha]), 'RGB' if alpha is None else 'RGBA')
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6); print(name, im.size)

# ── 1. 대화창 테두리: 글자 없는 곳만 모아 9칸 조각 이미지로 조립 (S = 조각 크기) ──
D = crop(636, 758, 1826, 1306)
# 바깥 배경을 빼고 나무 틀에 딱 맞게
g = cv2.cvtColor(D, cv2.COLOR_RGB2GRAY)
H, W = D.shape[:2]
S = 52
def piece(y0, y1, x0, x1): return D[y0:y1, x0:x1]
ys = (186, 230)              # 두 문단 사이 빈 줄(왼쪽·오른쪽 가장자리, 가운데)
xs_top = (W - 520, W - S)    # 위 가장자리: 제목이 없는 오른쪽
xs_bot = (W - 380, W - S)    # 아래 가장자리: 버튼 오른쪽
cw, ch = 300, 80
center = cv2.resize(piece(ys[0], ys[1], 70, W - 70), (cw, ch), interpolation=cv2.INTER_AREA)
top = cv2.resize(piece(0, S, *xs_top), (cw, S), interpolation=cv2.INTER_AREA)
bot = cv2.resize(piece(H - S, H, *xs_bot), (cw, S), interpolation=cv2.INTER_AREA)
left = cv2.resize(piece(ys[0], ys[1], 0, S), (S, ch), interpolation=cv2.INTER_AREA)
right = cv2.resize(piece(ys[0], ys[1], W - S, W), (S, ch), interpolation=cv2.INTER_AREA)
P = np.zeros((S * 2 + ch, S * 2 + cw, 3), np.uint8)
P[:S, :S] = D[:S, :S]; P[:S, -S:] = D[:S, -S:]; P[-S:, :S] = D[-S:, :S]; P[-S:, -S:] = D[-S:, -S:]
P[:S, S:-S] = top; P[-S:, S:-S] = bot; P[S:-S, :S] = left; P[S:-S, -S:] = right; P[S:-S, S:-S] = center
# 모서리 조각 안의 글자(제목 □ 상자 등) 지우기: 양피지 영역에서 어두운 것
P = erase_text(P, box=(30, 30, S * 2 + cw - 30, S * 2 + ch - 30), dark=True, diff=60, grow=2)
# 조각 이음매: 양피지 부분의 큰 밝기 얼룩을 고르게(잔결은 남김)
Pf = P.astype(np.float32); hsv = cv2.cvtColor(P, cv2.COLOR_RGB2HSV)
pm = ((cv2.cvtColor(P, cv2.COLOR_RGB2GRAY) > 120) & (hsv[..., 1] < 120)).astype(np.float32)
pm = cv2.erode(pm, np.ones((3, 3), np.uint8))
blur = cv2.GaussianBlur(Pf * pm[..., None], (0, 0), 14) / np.maximum(cv2.GaussianBlur(pm, (0, 0), 14), 1e-3)[..., None]
target = np.median(Pf[pm > 0], axis=0)
soft = cv2.GaussianBlur(pm, (5, 5), 0)[..., None]
P = (Pf + (target - blur) * soft * 1.0).clip(0, 255).astype(np.uint8)
save('frame_parch', P)
# 나무 틀만(안쪽 투명): 판 안쪽 색은 CSS(양피지 · 어두운 가죽)로 칠함 → 조각 이음매가 안 보임
L = cv2.cvtColor(P, cv2.COLOR_RGB2GRAY).astype(int); hsv = cv2.cvtColor(P, cv2.COLOR_RGB2HSV).astype(int)
IN, CN = 19, 46
al = np.full(L.shape, 255, np.uint8); al[IN:-IN, IN:-IN] = 0
parchy = (L > 125) & (hsv[..., 1] < 115)
for ys_, xs_ in [(slice(0, CN), slice(0, CN)), (slice(0, CN), slice(-CN, None)), (slice(-CN, None), slice(0, CN)), (slice(-CN, None), slice(-CN, None))]:
    keep = ~parchy[ys_, xs_]
    sub = al[ys_, xs_]; sub[keep] = 255
k = cv2.morphologyEx((al > 0).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n_, lab_, st_, _ = cv2.connectedComponentsWithStats(k, 8)
k = (lab_ == 1 + int(np.argmax(st_[1:, cv2.CC_STAT_AREA]))).astype(np.uint8) * 255   # 바깥 틀에 붙은 것만(양피지 얼룩 제거)
# 위·아래·옆 바깥에 묻은 시안 배경 줄 잘라내기
P2, k2 = P[4:-2, 2:-2], k[4:-2, 2:-2]
save('frame_wood', P2, cv2.GaussianBlur(k2, (3, 3), 0))
open(os.path.join(OUT, 'slice.txt'), 'w').write(f'S={S} W={P.shape[1]} H={P.shape[0]}\n')

# ── 2. 지명 띠(새싹 마을) ──
B = crop(1015, 12, 1450, 80)
B = erase_text(B, box=(120, 8, B.shape[1] - 120, B.shape[0] - 8), dark=True, diff=30, grow=3, rad=7)
save('banner', B, cutout(B))
# ── 3. 퀘스트 두루마리(다음 할 일) ──
T = crop(2010, 392, 2446, 495)
T = erase_text(T, box=(30, 10, T.shape[1] - 30, T.shape[0] - 10), dark=True, diff=30, grow=3, rad=7)
T = T[12:, 2:-2]
save('scroll', T)
# ── 4. 버튼(모험 시작!) ──
Bt = crop(1088, 1203, 1375, 1270)
Bt = erase_text(Bt, box=(40, 8, Bt.shape[1] - 40, Bt.shape[0] - 8), dark=True, diff=30, grow=3, rad=7)
save('btn', Bt, cutout(Bt))
# ── 5. 스킬 슬롯(W, 빈 칸) ──
Sl = crop(772, 1368, 858, 1456)
Sl = erase_text(Sl, box=(6, 4, 40, 34), dark=False, diff=40, grow=2)
save('slot', Sl)
# ── 6. 미니맵 틀: 가운데 둥근 창은 투명 ──
M = crop(2108, 18, 2448, 352)
h, w = M.shape[:2]; a = np.full((h, w), 255, np.uint8)
cy, cx = int(h * 0.497), int(w * 0.5); r = int(min(h, w) * 0.405)
cv2.circle(a, (cx, cy), r, 0, -1); a = cv2.GaussianBlur(a, (5, 5), 0)
save('mm_frame', M[4:-2, 6:-6], a[4:-2, 6:-6])
open(os.path.join(OUT, 'slice.txt'), 'a').write(f'mm: w={w} h={h} cx={cx} cy={cy} r={r}\n')
# ── 7. 골드 판 ──
Gp = crop(2165, 348, 2392, 392)
Gp = erase_text(Gp, box=(40, 4, Gp.shape[1] - 40, Gp.shape[0] - 4), dark=False, diff=30, grow=3, rad=6)
Gp = erase_text(Gp, box=(40, 4, Gp.shape[1] - 40, Gp.shape[0] - 4), dark=False, diff=22, grow=2, rad=6)
save('gold_plate', Gp)
# ── 8. 캐릭터 판(Lv · 직업 방패 · SP): 방패 없는 판 = 왼쪽 끝 + 오른쪽 끝 이어 붙이기, 방패는 따로 ──
Wh = crop(15, 20, 370, 95)
Wh = erase_text(Wh, dark=False, diff=40, grow=2, rad=5)
hh, ww = Wh.shape[:2]
plate = np.concatenate([Wh[:, :150], Wh[:, ww - 110:]], axis=1)
save('who_plate', plate)
Sh = crop(178, 22, 262, 100)
Sh = erase_text(Sh, box=(8, 14, Sh.shape[1] - 8, Sh.shape[0] - 16), dark=False, diff=36, grow=2, rad=5)
# 방패 바깥(배경)은 투명: 가장자리 어두운 테두리 안쪽만
gs = cv2.cvtColor(Sh, cv2.COLOR_RGB2HSV)
save('shield', Sh, cutout(Sh))
# ── 9. 메뉴 버튼 틀: 아이콘 자리는 어두운 갈색으로 ──
Mb = crop(2003, 1375, 2073, 1440)
hb, wb = Mb.shape[:2]; inner = Mb[int(hb * .2):int(hb * .8), int(wb * .2):int(wb * .8)]
col = np.median(Mb[int(hb * .12):int(hb * .18), int(wb * .3):int(wb * .7)].reshape(-1, 3), axis=0)
m = np.zeros((hb, wb), np.uint8); m[int(hb * .14):int(hb * .86), int(wb * .14):int(wb * .86)] = 1
Mb2 = Mb.copy(); Mb2[m > 0] = col
save('menu_btn', Mb2)
print(open(os.path.join(OUT, 'slice.txt')).read())
