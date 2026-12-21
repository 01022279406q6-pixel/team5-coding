# v0.40: 4막 몬스터 띠(media/mobs)의 몸에서 떨어진 작은 · 어두운 부스러기 정리 (clean_specks.small_dark 재사용)
# 실행: python3 art/clean_mob_specks.py 이름 …   (hero-chronicle 폴더에서)
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clean_specks import small_dark, ROOT
s = open(os.path.join(ROOT, 'src', 'mob_art.js'), encoding='utf-8').read(); A = json.loads(s[s.index('const MOB_ART = ') + 16:].strip().rstrip(';'))
for nm in sys.argv[1:]:
    for k, M in A.items():
        p = os.path.join(ROOT, 'media', 'mobs', k + '.webp')
        if not k.startswith(nm + '_') or not os.path.exists(p): continue
        im = np.array(Image.open(p).convert('RGBA')); w = M['w']
        for i in range(M.get('n', 1)):
            f = im[:, i * w:(i + 1) * w]; al = f[:, :, 3].astype(np.int32)
            lu = f[:, :, 0] * 0.3 + f[:, :, 1] * 0.59 + f[:, :, 2] * 0.11
            f[:, :, 3] = small_dark(al, lu).clip(0, 255).astype(np.uint8)
        Image.fromarray(im, 'RGBA').save(p, quality=88, method=6)
    print('clean', nm, flush=True)

# 보리 젤리: 원화의 옆 · 뒤 대기 모습에 검은 구멍이 있어 정면 대기 모습으로 대신 (둥근 몸이라 방향 차이가 거의 없음)
if 'barleyjelly' in sys.argv[1:]:
    import shutil
    for d in ('back', 'left', 'right'):
        shutil.copy(os.path.join(ROOT, 'media', 'mobs', 'barleyjelly_idle_front.webp'), os.path.join(ROOT, 'media', 'mobs', f'barleyjelly_idle_{d}.webp'))
        A[f'barleyjelly_idle_{d}'] = A['barleyjelly_idle_front']
    t = s[:s.index('const MOB_ART = ')] + 'const MOB_ART = ' + json.dumps(A, ensure_ascii=False) + ';\n'
    open(os.path.join(ROOT, 'src', 'mob_art.js'), 'w', encoding='utf-8').write(t); print('barleyjelly idle ← front')

# 안개 까마귀: 검은 바탕 위의 어두운 새라 바탕이 덩어리로 남음 → 휘도로 바탕을 걷어냄 (어두운 그늘은 반투명 = 안개 느낌)
if 'mistraven' in sys.argv[1:]:
    for k, M in A.items():
        p = os.path.join(ROOT, 'media', 'mobs', k + '.webp')
        if not k.startswith('mistraven_') or not os.path.exists(p): continue
        im = np.array(Image.open(p).convert('RGBA')).astype(np.int32)
        lu = im[:, :, 0] * 0.3 + im[:, :, 1] * 0.59 + im[:, :, 2] * 0.11
        im[:, :, 3] = np.minimum(im[:, :, 3], ((lu - 4) * 16).clip(0, 255)).astype(np.int32)
        w = M['w']
        for i in range(M.get('n', 1)):
            f = im[:, i * w:(i + 1) * w]; f[:, :, 3] = small_dark(f[:, :, 3].copy(), lu[:, i * w:(i + 1) * w] + 60)
        Image.fromarray(im.clip(0, 255).astype(np.uint8), 'RGBA').save(p, quality=88, method=6)
    print('mistraven luma key')

# 마녀 · 브륀힐드 · 힐디스비니 공격 · 특수기: 효과 뒤의 검은 사각 바탕을 걷어냄 (clean_specks.clean_strip — 영웅 2차 직업과 같은 방법)
from clean_specks import clean_strip
FX5 = ('magmajelly', 'magmalizard', 'firewolf', 'flamesprite', 'muspelwarrior', 'cinderbird', 'skoll', 'svartormr', 'laevateinn')   # v0.41 5막: 불꽃 둘레의 검은 바탕 (대기 동작도)
for nm in [x for x in sys.argv[1:] if x in ('witchfire', 'witchfrost', 'brynhild', 'hildisvini') + FX5]:
    for k, M in A.items():
        p = os.path.join(ROOT, 'media', 'mobs', k + '.webp')
        if not (k.startswith(nm + '_atk_') or k.startswith(nm + '_sp_') or (nm in FX5 and k.startswith(nm + '_idle_'))) or not os.path.exists(p): continue
        im = np.array(Image.open(p).convert('RGBA')); im, _ = clean_strip(im, M['w'], M.get('n', 1))
        Image.fromarray(im, 'RGBA').save(p, quality=88, method=6)
    print('fx box', nm, flush=True)

# v0.41 스콜: 금빛 몸이라 남은 검은 연기 테두리를 밝기로 걷어내고, 몸에서 떨어진 작은 조각(✦ 워터마크 등)을 지움
if 'skoll' in sys.argv[1:]:
    import cv2
    for k, M in A.items():
        p = os.path.join(ROOT, 'media', 'mobs', k + '.webp')
        if not k.startswith('skoll_') or not os.path.exists(p): continue
        im = np.array(Image.open(p).convert('RGBA')).astype(np.int32); w = M['w']
        lu = im[:, :, 0] * 0.3 + im[:, :, 1] * 0.59 + im[:, :, 2] * 0.11
        im[:, :, 3] = np.minimum(im[:, :, 3], ((lu - 14) * 9).clip(0, 255)).astype(np.int32)
        for i in range(M.get('n', 1)):
            f = im[:, i * w:(i + 1) * w]; fg = (f[:, :, 3] > 40).astype(np.uint8)
            n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
            if n <= 2: continue
            big = st[1:, cv2.CC_STAT_AREA].max()
            for j in range(1, n):
                if st[j, cv2.CC_STAT_AREA] < big * 0.02: f[:, :, 3][lab == j] = 0
        Image.fromarray(im.clip(0, 255).astype(np.uint8), 'RGBA').save(p, quality=88, method=6)
    print('skoll smoke', flush=True)
