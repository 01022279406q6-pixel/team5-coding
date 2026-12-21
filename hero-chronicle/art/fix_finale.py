# v0.49 종막 GIF 잘라 넣은 뒤 손질 (cut_motion.py anim 다음에 실행)
#  - 망각의 영혼불: 위쪽 검은 연기 덩어리 제거 (밝은 불꽃만 남김)
#  - 가름: 칸 사이 · 다리 사이를 메운 새까만 바탕 제거 (위·아래 끝에 닿은 덩어리만 — 털 속은 그대로)
#  - 발드르: 앞모습은 돌침대가 하체를 가려 지우면 다리가 사라짐 → 기본 실행에서 제외(원본 유지). 'baldr'를 직접 넘길 때만 시험용으로 적용
import glob, numpy as np
from PIL import Image
from scipy import ndimage

def clean(path, rule):
    im = np.array(Image.open(path).convert('RGBA')).astype(np.int16)
    rgb = im[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); a = im[..., 3] > 0
    if rule == 'wisp': drop = mx < 50
    elif rule == 'black':   # 털 속 검은 점은 두고, 넓게 뭉친 새까만 덩어리만
        lab, n = ndimage.label(a & (mx < 14)); sz = ndimage.sum(np.ones_like(mx), lab, range(1, n + 1))
        edge = set(np.unique(np.concatenate([lab[0], lab[-1]]))) - {0}   # 위·아래 끝에 닿은 덩어리(칸 사이 · 다리 사이 바탕)만
        drop = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 500 and i + 1 in edge])
    else:   # 어둡고 채도 낮은 덩어리 중 칸의 아래 끝에 닿은 것(돌침대)만 — 옷 속 그림자는 그대로
        dk = a & (mx < 125) & ((mx - mn) < 30); lab, n = ndimage.label(dk)
        sz = ndimage.sum(np.ones_like(mx), lab, range(1, n + 1)); edge = set(np.unique(lab[-3:])) - {0}
        drop = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 300 and i + 1 in edge])
    keep = a & ~drop
    if rule == 'bed':   # 남은 것 중 작은 조각(침대 테두리 등)은 버림
        lab, n = ndimage.label(keep); sz = ndimage.sum(keep, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 60])
    im[..., 3] = np.where(keep, im[..., 3], 0)
    Image.fromarray(im.astype(np.uint8)).save(path, 'WEBP', quality=88, method=6)

import sys
only = sys.argv[1:]
if not only or 'soulwisp' in only:
    for p in glob.glob('media/mobs/soulwisp_*.webp'): clean(p, 'wisp')
if not only or 'garm' in only:
    for p in glob.glob('media/mobs/garm_*.webp'): clean(p, 'black')
if 'baldr' in only:
    for p in glob.glob('media/mobs/npc_baldr_*.webp'): clean(p, 'bed')
print('ok')
