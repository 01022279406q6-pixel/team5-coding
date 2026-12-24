"""v0.70 아트 요청서 R3 ★1 초보자(전직 전) 남 · 여 움직이는 GIF (#728~#743)
art/hero/r3/hero_beginner_<m|f>_<idle|atk|walk|run>_<fb|side>.gif (1280×720 · 30프레임, fb = 전면 · 후면 2칸, side = 측면 왼쪽 · 오른쪽 2칸)
→ 두 GIF 를 4칸(전면/후면/왼쪽/오른쪽, 칸 640)으로 합쳐 cut_motion 과 같은 방법으로 자름
→ media/hero/beginner_<m|f>_<동작>_<방향>.webp 프레임 띠 (+ src/hero_art.js 의 HERO_ART 에 n · fps)
대기 · 걷기 · 달리기는 처음과 끝이 가장 비슷한 한 바퀴, 공격은 처음부터 끝까지(2프레임마다 1장) 한 번 재생.
크기: 성별마다 배율 하나 — 새 대기 전면 몸 높이를 예전 초보자 대기 전면 그림 높이(HERO_ART <g>_idle_front.h)에 맞춤 → 게임 안 겉크기 그대로.
측면 GIF 는 전면 GIF 와 따로 만들어져 그림 축척이 다를 수 있음 → 대기 전면 · 측면 몸 높이 비율로 측면을 맞춤(R3 는 남녀 모두 1.0 — 그대로).
예전 멈춘 그림(<g>_idle_<방향> 등)은 그림을 불러오기 전 대신 쓰는 그림으로 그대로 둠. 그리는 쪽: src/render.js HERO_JOB_ART 에 beginner.
실행: python3 art/cut_r3_hero.py [이름 일부 …]"""
import json, os, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_motion as CM
HERE = CM.HERE; ROOT = CM.ROOT
SRC = os.path.join(HERE, 'hero', 'r3')
HP = os.path.join(ROOT, 'src', 'hero_art.js')
HEAD = '// 자동 생성: art/cut_hero.py + art/cut_hero_move.py + art/cut_jobs.py + art/cut_motion.py + art/cut_job2.py + art/cut_r3_hero.py\nconst HERO_ART = '

def load():
    head, body = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1)
    return json.loads(body.strip().rstrip(';'))
def save(meta):
    with open(HP, 'w', encoding='utf-8') as fo: fo.write(HEAD + json.dumps(meta) + ';\n')

_mask0 = CM.mask
def mask_clean(c, rb=None, DK=16, AR=120):
    """rembg · 구멍 메우기가 몸으로 남긴 다리 사이 · 방패 밑의 새까만 배경 덩어리(검은 잡티)를 투명하게.
    거의 검은(DK 아래) 곳을 바깥 배경과 함께 묶어 넓은 덩어리면 지움 — 얇은 윤곽선은 열기(open)로 빠지고 몸 안 어두운 주름은 작아서 남음"""
    al = _mask0(c, rb)
    if al is None: return al
    mx = cv2.GaussianBlur(c.max(axis=2), (5, 5), 0)
    dark = cv2.morphologyEx((((mx < DK) & (al > 0)) | (al == 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark, 8)
    kill = np.zeros_like(dark)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > AR: kill[lab == i] = 1
    kill = cv2.dilate(kill, np.ones((3, 3), np.uint8)) > 0
    al = al.copy(); al[kill & (mx < DK + 6)] = 0
    return al
CM.mask = mask_clean

def soften_fx(c, T=70, S=24):
    """공격의 베는 빛(검은 배경 위에 반투명으로 그려져 어두운 회색으로 남음 → 밝은 땅 위에서 검은 얼룩)을
    밝기만큼 투명하게 + 색을 되살림. 어둡고(T 아래) 채도 낮은(S 아래) 픽셀만 — 갈색 옷 · 머리는 채도가 있어 그대로"""
    c = c.astype(np.float32); rgb = c[..., :3]; mx = rgb.max(axis=2); sat = mx - rgb.min(axis=2)
    sel = (c[..., 3] > 0) & (mx < T) & (sat < S); cov = np.clip(mx / T, 0.05, 1)
    out = c.copy()
    out[..., 3] = np.where(sel, c[..., 3] * cov, c[..., 3])
    out[..., :3] = np.where(sel[..., None], np.clip(rgb / cov[..., None], 0, 255), rgb)
    return out.astype(np.uint8)

def compose(fb, sd):
    n = min(len(fb), len(sd)); out = []
    for i in range(n):
        h = min(fb[i].shape[0], sd[i].shape[0])
        out.append(np.ascontiguousarray(np.concatenate([fb[i][:h], sd[i][:h]], axis=1)))
    return out

def gif(name):
    fr = CM.frames_of(os.path.join(SRC, name + '.gif'))
    CM.kill_watermark(fr)   # GIF 마다 오른쪽 아래 ✦ (합친 뒤에는 전면 · 후면 GIF 의 워터마크가 가운데로 가므로 먼저)
    return fr

def hmed(cells):
    hs = []
    for c in cells:
        ys = np.where((c[..., 3] > 40).any(axis=1))[0]
        if len(ys): hs.append(ys[-1] - ys[0] + 1)
    return float(np.median(hs))

def main(filt):
    meta = load(); K = {}; SR = {}; FOOT = {}
    for g in ('m', 'f'):
        for pose in ('idle', 'atk', 'walk', 'run'):   # 대기를 먼저: 배율 · 측면 비율을 정함
            b = f'hero_beginner_{g}_{pose}'
            if filt and not any(x in b for x in filt) and pose != 'idle': continue
            CM.GLOWFX = False; CM.USE_RB = True; CM.ADAPT = False
            CM.HOLE_MAX = 700 if pose == 'atk' else None
            fr = CM.devignette(compose(gif(b + '_fb'), gif(b + '_side')))
            if pose == 'atk': idx = list(range(1, len(fr), 2))
            else: a, e = CM.pick_loop(fr); idx = list(range(a, e))
            strips = CM.cut_strip([fr[i] for i in idx], 0, len(idx), col_w=640)
            hf = hmed(strips['front'][0]); hs = (hmed(strips['left'][0]) + hmed(strips['right'][0])) / 2
            if pose == 'idle':
                K[g] = meta[f'{g}_idle_front']['h'] / hf
                # 발 위치: 예전 그림은 발바닥이 기준점(ay)보다 조금 아래(남 11 · 여 13px)로 내려와 그림자 가운데에 발이 놓임 → 새 띠도 같은 만큼 기준점을 올림
                o = meta[f'{g}_idle_front']; cells, _, ay0, _ = strips['front']
                FOOT[g] = (o['h'] - o['ay']) - (cells[0].shape[0] - ay0) * K[g]
                SR[g] = max(0.8, min(1.25, hf / hs))
            r = SR[g]   # 대기 전면 · 측면 GIF 의 축척(같은 성별 모든 동작에 씀 — 걷기 · 달리기 측면은 보폭 때문에 몸 높이가 달라 동작별로 맞추면 오히려 어긋남)
            if abs(r - 1) < 0.04: r = 1.0
            k = K[g]
            if filt and not any(x in b for x in filt): continue
            for d, (cells, ax, ay, _) in strips.items():
                kk = k * (r if d in ('left', 'right') else 1.0)
                nm = f'beginner_{g}_{pose}_{d}'
                if pose == 'atk': cells = [soften_fx(c) for c in cells]
                w, h = CM.save_strip(cells, kk, os.path.join(ROOT, 'media', 'hero', nm + '.webp'))
                meta[nm] = {'w': w, 'h': h, 'ax': round(ax * kk, 1), 'ay': round(ay * kk - FOOT[g], 1), 'n': len(cells), 'fps': 15 if pose == 'atk' else 10}
            save(meta)
            print(b, 'frames', len(idx), idx[0], idx[-1], 'k', round(k, 3), 'foot', round(FOOT[g], 1), 'side x', round(r, 3), 'hf', hf, 'hs', hs, flush=True)

if __name__ == '__main__': main(sys.argv[1:])
