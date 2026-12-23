"""v0.59 진 종막 아스가르드 GIF 잘라 넣은 뒤 손질 (cut_motion.py anim 다음에 실행)
 1) 검은 배경 덩어리 제거: 효과 동작(HOLE_MAX)에서 rembg 가 빛 효과 둘레의 검은 바탕까지 몸으로 잡아 검은 판 · 검은 테두리가 남음
    → 거의 새까만 픽셀(최대 밝기 < 24) 중 바깥 투명 영역과 이어진 덩어리만 지움(몸 안쪽의 어두운 옷 주름은 그대로),
      남은 가장자리 3px 의 어두운 픽셀은 밝기만큼만 보이게(검은 테두리 → 부드럽게 사라짐), 몸에서 떨어진 작은 부스러기(< 40px) 제거
 2) 크기 맞춤: 이번 GIF 는 공격 · 특수기 그림이 대기 그림보다 0.6~0.78배 작게 그려져 있음(종막까지는 ~1.0배)
    → 각 GIF 첫 프레임(멈춘 자세)의 몸 높이로 비율을 재서, 공격 · 특수기 띠를 대기 크기에 맞게 키움 (meta w·h·ax·ay 함께)
실행(한 번만 — 다시 돌리면 크기가 또 커짐): python3 art/fix_asgard.py [clean] [scale] [holes] [종류 …]
 3) 공격 · 특수기의 빛 고리 안쪽에 갇힌 넓은 새까만 덩어리(≥300px, 대기 포함 · 펜리르 제외) 제거   (hero-chronicle 폴더에서, 인자 없으면 둘 다 전부)"""
import json, os, re, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); MP = os.path.join(ROOT, 'src', 'mob_art.js')
KINDS = ['einherjar_spear', 'einherjar_bow', 'einherjar_sword', 'sigrun', 'eagle', 'heimdall', 'modi', 'magni', 'thor', 'odin1', 'odin2', 'ravens', 'sleipnir', 'fenrir', 'npc_loki']
GIF = {'sigrun': 'boss_sigrun', 'npc_loki': 'npc_loki', 'ravens': 'mob_ravens', 'sleipnir': 'mob_sleipnir', 'fenrir': 'mob_fenrir'}
SCALE = ['eagle', 'heimdall', 'modi', 'magni', 'thor', 'odin1', 'odin2', 'sigrun']   # 공격 · 특수기가 작게 그려진 것 (아인헤랴르는 ~1.0배라 제외)

def load():
    t = open(MP, encoding='utf-8').read(); m = re.search(r'const MOB_ART = (\{.*?\});', t, re.S); return t, m, json.loads(m.group(1))

def clean_frame(f):
    rgb = f[..., :3].astype(np.int32); a = f[..., 3].astype(np.float32); mx = rgb.max(-1)
    out = (a < 8).astype(np.uint8); dark = ((a >= 8) & (mx < 24)).astype(np.uint8)
    n, lab = cv2.connectedComponents((out | dark).astype(np.uint8), connectivity=8)
    touch = np.unique(lab[out > 0]); drop = np.isin(lab, touch) & (dark > 0)
    a[drop] = 0
    edge = (a > 0) & (cv2.dilate((a < 8).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0)   # 가장자리 3px
    fade = edge & (mx < 60); a[fade] = a[fade] * np.clip((mx[fade] - 14) / 46.0, 0, 1)
    fg = (a > 40).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n > 1:
        big = st[1:, cv2.CC_STAT_AREA].max()
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < max(40, big * 0.004): a[lab == i] = 0
    a[a < 10] = 0
    f[..., 3] = a.astype(np.uint8)

def holes_frame(f):   # 3) 빛 고리 · 깃털 소용돌이 안쪽에 갇힌 새까만 바탕(바깥과 안 이어져 1)에서 안 지워진 것) — 넓은 덩어리만
    a = f[..., 3]; mx = f[..., :3].max(-1); dk = ((a > 0) & (mx < 18)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(dk, 8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= 300: a[cv2.dilate((lab == i).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0

def holes(meta, kinds):
    for k in kinds:
        for nm, M in meta.items():
            if not nm.startswith(k + '_') or nm.endswith('_base') or 'n' not in M: continue
            p = os.path.join(ROOT, 'media', 'mobs', nm + '.webp'); im = np.array(Image.open(p).convert('RGBA')); w = M['w']
            for i in range(M['n']): fr = im[:, i * w:(i + 1) * w].copy(); holes_frame(fr); im[:, i * w:(i + 1) * w] = fr
            Image.fromarray(im, 'RGBA').save(p, quality=86, method=6)
        print('holes', k, flush=True)

def clean(meta, kinds):
    for k in kinds:
        for nm, M in meta.items():
            if not nm.startswith(k + '_') or nm.endswith('_base') or 'n' not in M: continue
            p = os.path.join(ROOT, 'media', 'mobs', nm + '.webp'); im = np.array(Image.open(p).convert('RGBA')); w = M['w']
            for i in range(M['n']): fr = im[:, i * w:(i + 1) * w].copy(); clean_frame(fr); im[:, i * w:(i + 1) * w] = fr
            Image.fromarray(im, 'RGBA').save(p, quality=86, method=6)
        print('clean', k, flush=True)

def h0(path):   # 첫 프레임, 전면 · 후면 칸 몸 높이의 평균
    im = Image.open(path); im.seek(0); a = np.array(im.convert('RGB')).max(axis=2); W = a.shape[1]; hs = []
    for c in (0, 1):
        ys = np.where(((a[:, c * W // 4:(c + 1) * W // 4] > 40).sum(axis=1)) > 2)[0]
        if len(ys): hs.append(ys[-1] - ys[0])
    return float(np.mean(hs))

def scale(meta, kinds):
    for k in kinds:
        if k not in SCALE: continue
        g = GIF.get(k, 'boss_' + k); hi = h0(os.path.join(HERE, 'mobs', 'anim', f'{g}_idle.gif'))
        poses = sorted({nm[len(k) + 1:].rsplit('_', 1)[0] for nm in meta if nm.startswith(k + '_') and not nm.endswith('_base')} - {'idle'})
        for pose in poses:
            r = hi / h0(os.path.join(HERE, 'mobs', 'anim', f'{g}_{pose}.gif'))
            if abs(r - 1) < 0.06: print(k, pose, 'ok', round(r, 2)); continue
            for d in ('front', 'back', 'left', 'right'):
                nm = f'{k}_{pose}_{d}'; M = meta[nm]; p = os.path.join(ROOT, 'media', 'mobs', nm + '.webp'); im = Image.open(p).convert('RGBA')
                W2, H2 = max(1, round(M['w'] * r)), max(1, round(M['h'] * r)); out = Image.new('RGBA', (W2 * M['n'], H2))
                for i in range(M['n']): out.paste(im.crop((i * M['w'], 0, (i + 1) * M['w'], M['h'])).resize((W2, H2), Image.LANCZOS), (i * W2, 0))
                out.save(p, quality=86, method=6); M.update(w=W2, h=H2, ax=round(M['ax'] * r, 1), ay=round(M['ay'] * r, 1))
            print(k, pose, 'x', round(r, 2), flush=True)

if __name__ == '__main__':
    args = sys.argv[1:]; OPS = ('clean', 'scale', 'holes'); ops = [a for a in args if a in OPS] or list(OPS)
    kinds = [a for a in args if a not in OPS] or KINDS
    t, m, meta = load()
    if 'clean' in ops: clean(meta, kinds)
    if 'scale' in ops: scale(meta, kinds)
    if 'holes' in ops: holes(meta, [k for k in kinds if k != 'fenrir'])
    t, m, cur = load()
    for k2, v2 in meta.items():
        if any(k2.startswith(k + '_') for k in kinds): cur[k2] = v2
    open(MP, 'w', encoding='utf-8').write(t[:m.start(1)] + json.dumps(cur) + t[m.end(1):])
