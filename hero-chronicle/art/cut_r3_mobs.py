"""v0.70 서막 리워크(아트 요청서 R3): 서막 몬스터 · 보스 · 마을 NPC 의 멈춘 그림 → 움직이는 프레임 띠.
원화: art/mobs/r3/boss_<종류>_<idle|atk|sp>_<fb|side>.gif · mob_<종류>_<idle|atk>_<fb|side>.gif · npc_<id>_idle_<fb|side>.gif
  (1280×720 · 30프레임, fb = 전면 · 후면 2칸, side = 측면 왼쪽 · 오른쪽 2칸)
→ art/cut_remake.py 처럼 fb + side 를 4칸으로 합쳐 cut_motion.cut_strip 으로 자름 → media/mobs/<키>_<동작>_<방향>.webp (+ src/mob_art.js MOB_ART 에 n · fps)
  키 이름은 지금 그대로(slime_idle_front, npc_chief_idle_left …) → 게임 코드는 바뀌지 않음.
크기: 대기는 방향마다 지금 그림의 높이(MOB_ART 의 예전 h)에 맞춤 × F, 공격 · 특수기는 첫 프레임(쉬는 자세) 높이를 같은 방향 대기 높이에 맞춤.
  <종류>_base 도 × F 로 같이 줄여서(게임은 cfg.h × 크기 / _base 로 그림) 화면 위 크기 · 발 위치는 그대로, 파일만 작게.
실행: python3 art/cut_r3_mobs.py [mob_slime_idle | boss_grom* …]   (공격 · 특수기는 자른 뒤 clean_pose 로 검은 잡티 청소)   (여러 개를 동시에 돌려도 됨 — mob_art.js 는 잠그고 내 키만 덮어씀)"""
import fcntl, glob, json, os, re, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_motion as CM
import cut_remake as CR   # CM.mask 를 CR.mask_clean(넓은 새까만 덩어리 = 배경)으로 바꿔 둠
HERE = CM.HERE; ROOT = CM.ROOT
MP = os.path.join(ROOT, 'src', 'mob_art.js'); R3 = os.path.join(HERE, 'mobs', 'r3')
OLD = os.path.join(R3, 'old_meta.json')   # 처음 돌릴 때 예전(멈춘 그림) 크기를 적어 둠 → 다시 돌려도 같은 기준
FG = {'mob': float(os.environ.get('F_MOB', '0.6')), 'boss': float(os.environ.get('F_BOSS', '0.7')), 'npc': float(os.environ.get('F_NPC', '0.8'))}   # 묶음별 줄임 배율
# 효과(빛 · 휘두름 자국)가 큰 동작: 효과 덩어리를 살림
FX = ('boss_batChief_atk', 'boss_grom_sp', 'mob_gob_atk', 'mob_gobW_atk', 'mob_gobS_atk', 'mob_gobS_idle', 'mob_bat_atk', 'mob_mush_atk')
# 측면 GIF 의 왼쪽 칸 · 오른쪽 칸이 실제로 보는 쪽 (L/R). 적지 않으면 왼쪽 칸 = 왼쪽, 오른쪽 칸 = 오른쪽
# v0.70: 72개 모두 눈으로 확인한 값. 여기 없는 것(새 GIF)만 side_by_idle 로 추정 — 박쥐처럼 날개를 편 실루엣은 추정이 잘 틀림
SIDES = {'boss_grom_idle': 'RL', 'boss_grom_atk': 'RL', 'boss_grom_sp': 'RL', 'mob_gobW_atk': 'LR',
         'boss_batChief_idle': 'LR', 'boss_batChief_atk': 'LR', 'boss_batChief_sp': 'LR', 'boss_kingSlime_atk': 'LR', 'boss_kingSlime_sp': 'LR',
         'mob_bat_atk': 'LR', 'mob_dog_atk': 'LR', 'mob_gobA_atk': 'LR', 'mob_gobS_atk': 'LR', 'mob_gob_atk': 'LR', 'mob_golem_atk': 'LR',
         'mob_mslime_atk': 'LR', 'mob_mush_atk': 'LR', 'mob_pslime_atk': 'LR', 'mob_slime_atk': 'LR'}

_rb0 = CM.rb_alpha
def rb_halves(c):   # rembg 를 4칸(2560) 한 번이 아니라 GIF 한 장(1280)씩 → 몸 가장자리가 덜 뭉개짐
    h = c.shape[1] // 2
    return np.concatenate([_rb0(np.ascontiguousarray(c[:, :h])), _rb0(np.ascontiguousarray(c[:, h:]))], axis=1)
CM.rb_alpha = rb_halves

def meta_rw(fn):
    with open(os.path.join(R3, '.lock'), 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        t = open(MP, encoding='utf-8').read(); m = re.search(r'const MOB_ART = (\{.*?\});', t, re.S); cur = json.loads(m.group(1))
        if fn(cur) is not False: open(MP, 'w', encoding='utf-8').write(t[:m.start(1)] + json.dumps(cur) + t[m.end(1):])
        fcntl.flock(lk, fcntl.LOCK_UN)
        return cur

def old_meta():
    with open(os.path.join(R3, '.lock'), 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        if not os.path.exists(OLD):
            cur = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(MP, encoding='utf-8').read(), re.S).group(1)); keep = {}
            for f in glob.glob(os.path.join(R3, '*_fb.gif')):
                key = key_of(os.path.basename(f))[0]
                for k, v in cur.items():
                    if k.startswith(key + '_') and (k.endswith('_base') or not isinstance(v, dict) or 'n' not in v): keep[k] = v
            json.dump(keep, open(OLD, 'w'), indent=0)
        fcntl.flock(lk, fcntl.LOCK_UN)
    return json.load(open(OLD))

def key_of(b):
    b = b[:-7] if b.endswith('_fb.gif') else b
    if b.endswith('_fb'): b = b[:-3]
    grp, rest = b.split('_', 1)
    if grp == 'npc': nid, pose = rest.rsplit('_', 1); return 'npc_' + nid, pose, grp
    kind, pose = rest.rsplit('_', 1); return kind, pose, grp

def body_h(cell):
    ys = np.where((cell[..., 3] > 40).any(axis=1))[0]
    return float(ys[-1] - ys[0] + 1) if len(ys) else 0.0

def mir(t):
    cl, ax, ay, hm = t; w = cl[0].shape[1]
    return ([np.ascontiguousarray(c[:, ::-1]) for c in cl], w - ax, ay, hm)

def sil(a):
    """실루엣(투명도)을 몸 상자로 잘라 48×96 으로"""
    ys, xs = np.where(a > 60)
    if not len(xs): return np.zeros((96, 48), np.float32)
    return cv2.resize(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.float32) / 255, (48, 96), interpolation=cv2.INTER_AREA)

def idle_sil(key, d):
    """이미 자른 대기 측면 띠(같은 종류)의 첫 장 실루엣 — 공격 · 특수기 측면이 어느 쪽을 보는지 비교하는 기준"""
    from PIL import Image
    p = os.path.join(ROOT, 'media', 'mobs', f'{key}_idle_{d}.webp'); M = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(MP, encoding='utf-8').read(), re.S).group(1)).get(f'{key}_idle_{d}')
    if not M or not M.get('n') or not os.path.exists(p): return None
    a = np.array(Image.open(p).convert('RGBA'))[..., 3]
    return np.mean([sil(a[:, i * M['w']:(i + 1) * M['w']]) for i in range(min(4, M['n']))], axis=0)

def side_by_idle(key, c3, c4):
    """공격 · 특수기 측면 3 · 4칸의 처음(쉬는 자세)을 대기 왼쪽 띠와 비교: 그대로 vs 좌우 반전 중 더 닮은 쪽 → 보는 쪽 L/R"""
    ref = idle_sil(key, 'left')
    if ref is None: return None
    def f(cells):
        a = np.mean([sil(c[..., 3]) for c in cells[:2]], axis=0)
        same, flip = np.abs(a - ref).mean(), np.abs(a[:, ::-1] - ref).mean()
        return ('L' if same <= flip else 'R'), round(float(flip - same), 3)
    (s3, d3), (s4, d4) = f(c3[0]), f(c4[0])
    return s3 + s4, d3, d4

def old_h(old, key, d):
    """방향별 기준 높이(예전 멈춘 그림의 높이). 왼쪽 · 오른쪽은 둘의 평균 — 예전 그림은 고블린 전사 왼쪽 231 · 오른쪽 273 처럼 들쭉날쭉한 것이 있음"""
    if d in ('left', 'right'): return (old[f'{key}_idle_left']['h'] + old[f'{key}_idle_right']['h']) / 2
    return old[f'{key}_idle_{d}']['h']

NOCLEAN = ('boss_batChief_atk', 'boss_batChief_sp')   # 몸이 어두운 보라라 clean_strip 이 몸까지 반투명하게 만듦 → 그대로
def clean_pose(key, pose):
    """공격 · 특수기 띠: art/clean_specks.clean_strip 으로 효과 뒤에 남은 검은 배경 · 먼지 덩어리를 걷어냄 (밝은 빛 · 포자는 남음)"""
    from PIL import Image
    from clean_specks import clean_strip
    A = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(MP, encoding='utf-8').read(), re.S).group(1))
    for d in ('front', 'back', 'left', 'right'):
        nm = f'{key}_{pose}_{d}'; M = A[nm]; path = os.path.join(ROOT, 'media', 'mobs', nm + '.webp')
        im, nfx = clean_strip(np.array(Image.open(path).convert('RGBA')), M['w'], M['n'])
        Image.fromarray(im, 'RGBA').save(path, quality=86, method=6); print('    clean', nm, 'fx frames', nfx, flush=True)

def run(filt):
    old = old_meta()
    fs = sorted(glob.glob(os.path.join(R3, '*_fb.gif')), key=lambda f: ('_idle_' not in f, f))   # 대기를 먼저: 공격 · 특수기 크기의 기준
    for f in fs:
        b = os.path.basename(f)[:-7]; key, pose, grp = key_of(os.path.basename(f))
        if filt and not any(x == b or (x.endswith('*') and b.startswith(x[:-1])) for x in filt): continue
        F = FG[grp]; CM.GLOWFX = False; CM.USE_RB = True; CM.ADAPT = True
        CM.HOLE_MAX = 700 if b in FX else None; CR.DKV[0] = int(os.environ.get('DK', '13'))
        fb, sd = CM.frames_of(f), CM.frames_of(f[:-7] + '_side.gif')
        CM.kill_watermark(fb); CM.kill_watermark(sd)   # ✦ 워터마크는 GIF 마다 오른쪽 아래
        fr = CR.compose(fb, sd)   # devignette 는 쓰지 않음: 배경이 새까맣고, 크게 가만히 있는 몸(말랑이 · 이장)을 배경 번짐으로 보고 깎아 버림
        if pose == 'idle': a, e = CM.pick_loop(fr); idx = list(range(a, e))
        else: idx = list(range(1, len(fr), 2))
        strips = CM.cut_strip([fr[i] for i in idx], 0, len(idx))
        c3, c4 = strips['left'], strips['right']
        sdv = SIDES.get(b); guess = None
        if not sdv and pose != 'idle':
            guess = side_by_idle(key, c3, c4)
            if guess:
                sdv = guess[0]
                if sdv == 'LL' or sdv == 'RR':   # 둘 다 같은 쪽: 더 확실한 칸을 믿고 다른 칸은 반전
                    c3sure = abs(guess[1]) >= abs(guess[2])
                    sdv = ('LR' if c3sure else 'RL') if sdv == 'LL' else ('RL' if c3sure else 'LR')
        if sdv:
            if sdv[0] == sdv[1]: strips['right'], strips['left'] = (c3, mir(c3)) if sdv[0] == 'R' else (mir(c3), c3)
            elif sdv == 'RL': strips['right'], strips['left'] = c3, c4
        print(f'  {b}: sides {sdv or "LR"} (guess {guess})', flush=True)
        res = {}
        for d, (cells, ax, ay, hmed) in strips.items():
            if pose == 'idle':
                tgt = old_h(old, key, d) * F
                k = tgt / max(1.0, float(np.median([body_h(c) for c in cells])))
            else:   # 쉬는 자세(처음 두 장) 높이 = 같은 방향 대기 높이
                rest = float(np.mean([body_h(c) for c in cells[:2]])); tgt = old_h(old, key, d) * F
                k = tgt / max(1.0, rest)
            nm = f'{key}_{pose}_{d}'
            w, h = CM.save_strip(cells, k, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
            res[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10 if pose == 'idle' else 15}
            print('   ', nm, 'k', round(k, 3), (w, h), 'n', len(cells), flush=True)
        def put(c):
            c.update(res)
            if pose == 'idle': c[key + '_base'] = round(old[key + '_base'] * F, 1)
        meta_rw(put)
        if pose != 'idle' and b not in NOCLEAN: clean_pose(key, pose)

if __name__ == '__main__':
    if sys.argv[1:2] == ['clean']:   # 이미 자른 띠만 다시 청소: python3 art/cut_r3_mobs.py clean mob_gob_atk …
        for b in sys.argv[2:]: key, pose, _ = key_of(b + '_fb.gif'); clean_pose(key, pose)
    else: run(sys.argv[1:])
