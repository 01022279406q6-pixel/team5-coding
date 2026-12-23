"""v0.29 걷기·달리기 움직이는 원화(Gemini GIF → 움직이는 webp, 640×360, 4칸: 전면/후면/측면 왼쪽/측면 오른쪽, 30프레임·100ms)
→ 방향마다 가로로 이어 붙인 프레임 띠: media/hero/<직업>_<m|f>_<walk|run>_<방향>.webp (+ src/hero_art.js 의 HERO_ART 에 n·fps)
   보스 달리기: art/mobs/src/boss_<종류>_run.webp → media/mobs/<종류>_run_<방향>.webp (+ src/mob_art.js 의 MOB_ART)
처음 몇 프레임은 멈춘 자세에서 출발하는 부분이라 빼고, 처음과 끝이 가장 비슷한 구간을 골라 한 바퀴로 씀.
프레임마다 따로 자르지 않고 방향마다 같은 상자로 잘라서 원래의 출렁임·보폭이 그대로 남음.
실행: python3 art/cut_motion.py [이름 일부 …]"""
import glob, json, os, re, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DIRS = ['front', 'back', 'left', 'right']
HOLE_MAX = None

def frames_of(path):
    im = Image.open(path); out = []
    for i in range(im.n_frames): im.seek(i); out.append(np.array(im.convert('RGB')))
    return out

def pick_loop(fr):
    """출발 프레임(0~2)을 빼고, 길이 8~22 사이에서 시작·끝이 가장 비슷한 구간"""
    sm = [cv2.resize(f, (160, 90), interpolation=cv2.INTER_AREA).astype(np.float32) for f in fr]
    best = None
    for a in range(3, 12):
        for b in range(a + 8, min(len(fr), a + 23)):
            d = np.abs(sm[a] - sm[b]).mean() + 0.02 * abs(b - a - 14)
            if best is None or d < best[0]: best = (d, a, b)
    return best[1], best[2]

GLOWFX = False
USE_RB = False   # v0.32: 검은 배경 위의 어두운 갑옷·옷(2막 GIF)은 밝기만으로 오리면 구멍이 남 → rembg 실루엣을 더함
_RB = None
def rb_alpha(c):
    global _RB
    from rembg import remove, new_session
    if _RB is None: _RB = new_session('isnet-general-use')
    return np.array(remove(Image.fromarray(c), session=_RB))[..., 3]

def mask(c, rb=None):
    """검은 배경: 밝기로 오림 + 작은 티끌 제거 + 몸에 붙은 것만"""
    if GLOWFX:   # v0.32: 화면을 덮는 빛 효과(브로크 특수기): 밝기를 그대로 투명도로
        mx = cv2.GaussianBlur(c.max(axis=2), (3, 3), 0).astype(np.int32)
        return np.clip((mx - 22) * 5, 0, 255).astype(np.uint8)
    mx = cv2.GaussianBlur(c.max(axis=2), (3, 3), 0).astype(np.int32)
    al = np.clip((mx - 24) * 9, 0, 255).astype(np.uint8)
    fg = (al > 90).astype(np.uint8)
    if rb is not None:
        if HOLE_MAX: fg = (fg | (rb > 60)).astype(np.uint8)   # 불꽃·독 효과 동작: 밝기 덩어리를 그대로 살림
        else: fg = ((rb > 25) | (fg.astype(bool) & ((rb > 8) | (mx > 110)))).astype(np.uint8)   # 어두운 배경 번짐은 빼고 밝은 불티만
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n <= 1: return None
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    bx0, by0 = st[big, 0], st[big, 1]; bx1, by1 = bx0 + st[big, 2], by0 + st[big, 3]
    keep = np.zeros_like(fg)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if i != big:
            if a < 25: continue
            gap = max(bx0 - (x + w), x - bx1, by0 - (y + h), y - by1, 0)
            if gap > 6: continue
        keep[lab == i] = 1
    keep = cv2.dilate(keep, np.ones((3, 3), np.uint8))
    if rb is not None and not HOLE_MAX: keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, np.ones((45, 7), np.uint8))   # 어두운 바지 · 무릎 틈(위아래가 막힌 세로 구멍) 메우기
    # 몸 안쪽의 어두운 옷(암살자 등)이 구멍 나지 않게: 바깥과 이어지지 않은 구멍은 채움
    filled = keep.copy(); h, w = filled.shape
    ff = np.zeros((h + 2, w + 2), np.uint8); inv = (1 - filled).astype(np.uint8)
    cv2.floodFill(inv, ff, (0, 0), 0)
    holes = inv  # 바깥과 안 이어진 빈 곳
    # 큰 구멍(팔·다리 사이 배경)은 그대로 두고 작은 구멍만 채움
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(holes, 8)
    raw = c.max(axis=2)
    for i in range(1, n2):   # 배경 틈은 거의 새까맣고(평균 ~9), 복면·그림자진 옷은 조금 밝음(평균 15 이상)
        ar = st2[i, cv2.CC_STAT_AREA]
        if HOLE_MAX and ar > HOLE_MAX: continue   # v0.32: 불꽃·독 안개에 둘러싸인 넓은 검은 배경은 채우지 않음
        if ar < 60 or raw[lab2 == i].mean() > 14 or (rb is not None and rb[lab2 == i].mean() > 40): filled[lab2 == i] = 1
    # 안쪽은 불투명, 가장자리만 부드럽게
    a2 = cv2.GaussianBlur((filled * 255).astype(np.uint8), (3, 3), 0)
    out = np.minimum(a2, np.maximum(al, (cv2.erode(filled, np.ones((3, 3), np.uint8)) * 255))).astype(np.uint8)
    if rb is not None:   # v0.32: rembg 가 배경이라 본 곳의 거의 검은 픽셀(불꽃 사이 검은 배경 덩어리)은 투명하게
        dark_bg = (rb < 30) & (mx < 40)
        out[dark_bg] = 0
    return out

def devignette(fr):
    """v0.32: 일부 GIF 왼쪽 위의 밝은 배경 번짐(비네트)을 빼 줌. 모든 프레임의 최솟값을 크게 깎아(몸통은 사라지고 넓은 번짐만 남음) 흐린 것을 배경으로 봄"""
    mn = np.min([f.max(axis=2) for f in fr], axis=0).astype(np.uint8)
    bg = cv2.GaussianBlur(cv2.erode(mn, np.ones((61, 61), np.uint8)), (41, 41), 0).astype(np.int32)
    if bg.max() < 12: return fr
    return [np.clip(f.astype(np.int32) - bg[..., None], 0, 255).astype(np.uint8) for f in fr]

def kill_watermark(fr):
    """오른쪽 아래 ✦ 워터마크: 모든 프레임에서 움직이지 않는 회색(채도 낮음) 작은 덩어리를 검게"""
    st = np.min([f.max(axis=2) for f in fr], axis=0).astype(int)
    f0 = fr[0].astype(int); gray = (f0.max(axis=2) - f0.min(axis=2)) < 26
    H, W = st.shape; m = np.zeros((H, W), np.uint8)
    y0, x0 = int(H * 0.72), int(W * 0.82)
    m[y0:, x0:] = ((st[y0:, x0:] > 40) & gray[y0:, x0:]).astype(np.uint8)
    n, lab, sts, _ = cv2.connectedComponentsWithStats(m, 8)
    kill = np.zeros_like(m)
    for i in range(1, n):
        if 6 <= sts[i, 4] <= 400 and sts[i, 2] < 40 and sts[i, 3] < 40: kill[lab == i] = 1
    kill = cv2.dilate(kill, np.ones((9, 9), np.uint8)) > 0
    for f in fr: f[kill] = 0

ADAPT = False
WM_TPL = False
def inpaint_watermark(fr):
    """v0.59 아스가르드 GIF: ✦ 워터마크가 4칸 발끝에 겹쳐 있음 → kill_watermark(검게 칠함)는 발까지 지워 버림.
    별 모양 본(art/mobs/wm_star.png)을 모든 프레임의 최솟값 그림에서 찾아, 별 픽셀만 주변 색으로 메움(cv2.inpaint)"""
    tpl = np.array(Image.open(os.path.join(HERE, 'mobs', 'wm_star.png')).convert('L')).astype(np.float32)
    st = np.min([f.max(axis=2) for f in fr], axis=0).astype(np.float32); H, W = st.shape
    if W != 640: return
    y0, x0 = 255, 540; reg = st[y0:345, x0:625]
    r = cv2.matchTemplate(reg, tpl, cv2.TM_CCOEFF_NORMED); _, best, _, (bx, by) = cv2.minMaxLoc(r)
    if best < 0.45: return
    m = np.zeros((H, W), np.uint8); th, tw = tpl.shape
    m[y0 + by:y0 + by + th, x0 + bx:x0 + bx + tw] = (tpl > 30).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((3, 3), np.uint8))
    for i, f in enumerate(fr): fr[i][:] = cv2.inpaint(np.ascontiguousarray(f), m, 4, cv2.INPAINT_TELEA)
    print('  watermark inpainted', round(best, 2), x0 + bx, y0 + by, flush=True)

def col_bounds(fr, a, b, W):
    """v0.40: 칸 경계를 고정 160px 대신 몸통 사이 빈 곳(밝기 합이 가장 작은 세로줄)으로 잡음 — 옆모습이 넓은 짐승 · 날개가 칸을 넘어도 안 잘림"""
    q = W / 4; v = np.zeros(W)
    for i in range(a, b): v += (fr[i][:, :, :3].max(axis=2) > 35).sum(axis=0)
    v = np.convolve(v / max(1, b - a), np.ones(7) / 7, mode='same'); cuts = [0]   # 프레임 평균 (잠깐 번쩍이는 효과는 약하게)
    for t in (q, 2 * q, 3 * q):
        lo = int(max(cuts[-1] + 50, t - 110)); hi = int(min(W - 50, t + 110)); xs = np.arange(lo, hi)
        cuts.append(int(xs[np.argmin(v[lo:hi] + 0.25 * np.abs(xs - t))]))   # 비어 있고 원래 경계(160 · 320 · 480)에 가까운 줄
    cuts.append(W); return cuts

def cut_strip(fr, a, b, col_w=160):
    """방향별 (프레임 리스트 RGBA, 상자, 발 x, 바닥 y, 몸 높이 중앙값)"""
    if WM_TPL: inpaint_watermark(fr)   # 아스가르드: 4칸 발(움직이지 않는 회색 장화)이 kill_watermark 에 지워지므로 그것은 건너뜀
    else: kill_watermark(fr)
    W = fr[a].shape[1]; CB = col_bounds(fr, a, b, W) if ADAPT else [int(i * col_w) for i in range(5)]
    res = {}; rbs = {}   # v0.32: rembg 는 프레임 전체(4칸)를 한 번에 돌리고 칸별로 잘라 씀
    def rbcell(i, di):
        if not (USE_RB and not GLOWFX): return None
        if i not in rbs: rbs[i] = rb_alpha(fr[i])
        return rbs[i][:, CB[di]:CB[di + 1]]
    for di, d in enumerate(DIRS):
        cells, boxes = [], []
        for i in range(a, b):
            c = fr[i][:, CB[di]:CB[di + 1]].copy()
            al = mask(c, rbcell(i, di))
            if al is None: continue
            ys, xs = np.where(al > 40)
            boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
            cells.append(np.dstack([c, al]))
        x0 = min(bx[0] for bx in boxes); y0 = min(bx[1] for bx in boxes)
        x1 = max(bx[2] for bx in boxes); y1 = max(bx[3] for bx in boxes)
        hs = sorted(bx[3] - bx[1] for bx in boxes)
        # 발 x: 프레임마다 몸통(위 15~55%) 가운데의 평균
        cxs = []
        for cell, bx in zip(cells, boxes):
            hh = bx[3] - bx[1]; band = cell[bx[1] + int(hh * 0.15): bx[1] + int(hh * 0.55), :, 3] > 60
            xx = np.where(band.any(axis=0))[0]
            cxs.append((xx.min() + xx.max()) / 2 if len(xx) else (bx[0] + bx[2]) / 2)
        res[d] = ([cl[y0:y1, x0:x1] for cl in cells], float(np.median(cxs)) - x0, float(np.percentile([bx[3] for bx in boxes], 80)) - y0, hs[len(hs) // 2])
    return res

def save_strip(cells, k, path):
    h, w = cells[0].shape[:2]; W2, H2 = max(1, round(w * k)), max(1, round(h * k))
    strip = Image.new('RGBA', (W2 * len(cells), H2))
    for i, c in enumerate(cells): strip.paste(Image.fromarray(c, 'RGBA').resize((W2, H2), Image.LANCZOS), (i * W2, 0))
    strip.save(path, quality=86, method=6)
    return W2, H2

def run_heroes(filt):
    HP = os.path.join(ROOT, 'src', 'hero_art.js')
    head, body = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1)
    meta = json.loads(body.strip().rstrip(';'))
    for f in sorted(glob.glob(os.path.join(HERE, 'jobs', 'src', 'anim_*.webp'))):
        m = re.match(r'anim_(\w+?)_([mf])_(walk|run)\.webp$', os.path.basename(f))
        if not m or (filt and not any(x in os.path.basename(f) for x in filt)): continue
        cls, g, pose = m.groups()
        fr = frames_of(f); a, b = pick_loop(fr); strips = cut_strip(fr, a, b)
        k = meta[f'{cls}_{g}_idle_front']['h'] * (0.97 if pose == 'run' else 1.0) / strips['front'][3]
        for d, (cells, ax, ay, _) in strips.items():
            nm = f'{cls}_{g}_{pose}_{d}'
            w, h = save_strip(cells, k, os.path.join(ROOT, 'media', 'hero', nm + '.webp'))
            meta[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10}
        print(cls, g, pose, 'frames', a, b, 'k', round(k, 3), flush=True)
    with open(HP, 'w', encoding='utf-8') as fo:
        fo.write('// 자동 생성: art/cut_hero.py + art/cut_hero_move.py + art/cut_jobs.py + art/cut_motion.py\nconst HERO_ART = ' + json.dumps(meta) + ';\n')

def run_bosses(filt):
    MP = os.path.join(ROOT, 'src', 'mob_art.js')
    txt = open(MP, encoding='utf-8').read()
    m0 = re.search(r'const MOB_ART = (\{.*?\});', txt, re.S)
    meta = json.loads(m0.group(1))
    for f in sorted(glob.glob(os.path.join(HERE, 'mobs', 'src', 'boss_*_run.webp'))):
        kind = re.match(r'boss_(\w+)_run\.webp$', os.path.basename(f)).group(1)
        if filt and not any(x in kind for x in filt): continue
        fr = frames_of(f); a, b = pick_loop(fr); strips = cut_strip(fr, a, b)
        ref = meta.get(f'{kind}_idle_front')
        k = ref['h'] * 0.97 / strips['front'][3]
        for d, (cells, ax, ay, _) in strips.items():
            nm = f'{kind}_run_{d}'
            w, h = save_strip(cells, k, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
            meta[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10}
        print('boss', kind, 'frames', a, b, 'k', round(k, 3), flush=True)
    txt = txt[:m0.start(1)] + json.dumps(meta) + txt[m0.end(1):]
    open(MP, 'w', encoding='utf-8').write(txt)

SIDES = {'mob_barleyjelly': 'LL', 'mob_goldboar': 'LL', 'mob_pollenfae': 'LL', 'mob_vanirmage': 'RL', 'mob_mistraven_idle': 'RL', 'mob_mistraven_atk': 'LL',
         'mob_valkyriesquire': 'RR', 'boss_hildisvini': 'RL', 'boss_witchfire': 'RR', 'boss_witchfrost': 'RL', 'boss_brynhild': 'LR',
         'npc_freyja': 'LL', 'npc_njord': 'LL', 'npc_solbi': 'RL', 'npc_freyjacat': 'LL',
         # v0.41 5막
         'boss_skoll': 'LR', 'mob_firewolf': 'LR', 'mob_magmalizard': 'LR', 'boss_svartormr': 'LR', 'mob_muspelwarrior': 'LL', 'mob_magmajelly': 'LL',
         'mob_cinderbird': 'LL', 'mob_flamesprite_atk': 'RL', 'npc_iska': 'RR', 'npc_logi': 'RR', 'npc_sinmara': 'RR',
         # v0.43 6막
         'boss_hvera_atk': 'LR', 'boss_hvera_idle': 'RR', 'boss_hvera_sp': 'LL', 'boss_murkr_atk': 'LL', 'boss_murkr_idle': 'RR', 'boss_murkr_sp': 'RR',
         'boss_nidhogg': 'LL', 'mob_draugr': 'RR', 'mob_iciclewisp': 'LL', 'mob_mistgiant': 'RL', 'mob_frostjelly': 'LL', 'mob_frostserpent': 'LR', 'mob_icecrow': 'LL',
         'mob_misthunter': 'RR', 'npc_frostiside': 'LR', 'npc_modgudr': 'RR', 'npc_nidhogg_rest': 'LR', 'npc_signy': 'LR', 'npc_frosti': 'LL',
         # v0.51.5 하드 H1
         'boss_hermod_idle': 'LL', 'npc_torvald': 'LL',
         # v0.59 진 종막 아스가르드 (모두 3칸 왼쪽 · 4칸 오른쪽 — 칸 경계를 몸통 사이로 잡으려고 적어 둠)
         'mob_einherjar_spear': 'LR', 'mob_einherjar_bow': 'LR', 'mob_einherjar_sword': 'LR', 'boss_sigrun': 'LR', 'boss_eagle': 'LR', 'boss_heimdall': 'LR', 'boss_modi': 'LR',
         'boss_magni': 'LR', 'boss_thor': 'LR', 'boss_odin1': 'LR', 'boss_odin2': 'LR', 'mob_ravens': 'LR', 'mob_sleipnir': 'LR', 'mob_fenrir': 'LR', 'npc_loki': 'LR'}
AS_SET = ('mob_einherjar_spear', 'mob_einherjar_bow', 'mob_einherjar_sword', 'boss_sigrun', 'boss_eagle', 'boss_heimdall', 'boss_modi', 'boss_magni', 'boss_thor',
          'boss_odin1', 'boss_odin2', 'mob_ravens', 'mob_sleipnir', 'mob_fenrir', 'npc_loki')
AS_FX = ('boss_eagle_atk', 'boss_eagle_sp', 'boss_heimdall_atk', 'boss_heimdall_sp', 'boss_magni_sp', 'boss_modi_atk', 'boss_modi_sp', 'boss_thor_atk', 'boss_thor_sp',
         'boss_odin1_atk', 'boss_odin1_sp', 'boss_odin1_loom', 'boss_odin2_atk', 'boss_odin2_hang', 'boss_sigrun_atk', 'boss_sigrun_sp',
         'mob_einherjar_spear_atk', 'mob_einherjar_sword_atk', 'mob_fenrir_idle')   # v0.59 아스가르드 효과 동작

def run_anims(filt):
    """v0.32 2막: 몬스터·보스·NPC 의 대기·공격·특수기가 모두 움직이는 GIF (art/mobs/anim/{mob|boss}_<종류>_<동작>.gif, npc_<id>.gif)
    → media/mobs/<종류>_<동작>_<방향>.webp 프레임 띠. 대기는 한 바퀴 구간을 골라 되풀이, 공격·특수기는 처음부터 끝까지(2프레임마다 1장) 한 번 재생.
    크기는 원본 그대로(k=1) 두고 <종류>_base = 대기 전면 몸 높이로 맞춤."""
    MP = os.path.join(ROOT, 'src', 'mob_art.js')
    txt = open(MP, encoding='utf-8').read()
    m0 = re.search(r'const MOB_ART = (\{.*?\});', txt, re.S)
    meta = json.loads(m0.group(1))
    files = sorted(glob.glob(os.path.join(HERE, 'mobs', 'anim', '*.gif')), key=lambda f: ('_idle' not in f and not os.path.basename(f).startswith('npc_'), f))
    for f in files:
        b = os.path.basename(f)[:-4]
        if b.startswith('npc_'): kind, pose = b, 'idle'
        else: kind, pose = b.split('_', 1)[1].rsplit('_', 1)   # v0.59: 이름에 _ 가 든 종류(einherjar_spear)도 — 동작은 맨 끝 낱말
        if filt and not any(x in b for x in filt): continue
        global GLOWFX, HOLE_MAX, USE_RB, ADAPT, WM_TPL; GLOWFX = b in ('boss_brokk_sp',); USE_RB = True
        WM_TPL = b in AS_SET or b.rsplit('_', 1)[0] in AS_SET   # v0.59: 워터마크는 검게 칠하지 않고 메움
        ADAPT = b in SIDES or b.rsplit('_', 1)[0] in SIDES   # v0.40: 4막 GIF 는 칸 경계를 몸통 사이로
        HOLE_MAX = 700 if b in ('boss_forgeGolem_sp', 'boss_forgeGolem_atk', 'boss_fafnir_wing', 'boss_fafnir_sp', 'mob_greedghost_atk',
                                 'mob_icewisp_atk', 'boss_illusionist_atk', 'boss_illusionist_sp', 'boss_hrungnir_roar', 'boss_hrungnir_sp', 'mob_frostgiant_atk', 'boss_bergrisi_atk', 'mob_icewyvern_atk', 'mob_icetroll_atk',
                                 'boss_hildisvini_sp', 'boss_witchfire_atk', 'boss_witchfire_sp', 'boss_witchfrost_atk', 'boss_witchfrost_sp', 'boss_brynhild_atk', 'boss_brynhild_sp', 'mob_pollenfae_atk', 'mob_vanirmage_atk', 'mob_mistraven_atk', 'mob_barleyjelly_atk',
                                 'mob_flamesprite_atk', 'mob_flamesprite_idle', 'boss_laevateinn_atk', 'boss_laevateinn_sp', 'boss_laevateinn_idle', 'boss_skoll_sp', 'boss_skoll_atk', 'mob_cinderbird_atk', 'mob_magmalizard_atk', 'mob_muspelwarrior_atk', 'boss_svartormr_sp', 'boss_hvera_atk', 'boss_hvera_sp', 'boss_murkr_sp', 'boss_nidhogg_sp', 'boss_nidhogg_atk', 'mob_iciclewisp_atk', 'mob_iciclewisp_idle', 'mob_frostserpent_atk', 'mob_icecrow_atk',
                                 'boss_garm_atk', 'boss_helshadow_atk', 'boss_helshadow_sp', 'mob_wraith_atk', 'mob_soulwisp_atk', 'mob_soulwisp_idle', 'mob_bladeeel_atk', 'mob_nailcrew_atk',
                                 'boss_jormungandr_sp', 'boss_jormungandr_atk', 'boss_hel_atk', 'boss_hel_sp', 'boss_helwrath_atk', 'boss_helwrath_sp', 'boss_hrym_sp', 'boss_hermod_sp', 'boss_hermod_atk') + AS_FX else None   # v0.35: 3막 효과 동작 · v0.49 종막
        fr = devignette(frames_of(f))
        if pose == 'idle': a, e = pick_loop(fr); idx = list(range(a, e))
        else: idx = list(range(1, len(fr), 2))
        sub = [fr[i] for i in idx]
        strips = cut_strip(sub, 0, len(sub))
        # v0.32: 2막 GIF 중에는 3·4칸(측면 왼쪽·오른쪽)이 둘 다 오른쪽을 보는 것이 있음 → 3칸을 오른쪽으로 쓰고 왼쪽은 좌우 반전
        def sil(c): return cv2.resize(c[..., 3], (48, 96)).astype(np.float32)
        Lc, Rc = strips['left'][0], strips['right'][0]
        sd = SIDES.get(b) or SIDES.get(b.rsplit('_', 1)[0])   # v0.40: 4막 GIF 는 3·4칸이 바라보는 쪽을 직접 지정 (L/R)
        if sd:
            def mir(t): cl, ax, ay, hm = t; w = cl[0].shape[1]; return ([np.ascontiguousarray(c[:, ::-1]) for c in cl], w - ax, ay, hm)
            c3, c4 = strips['left'], strips['right']
            if sd[0] == sd[1]: strips['right'], strips['left'] = (c3, mir(c3)) if sd[0] == 'R' else (mir(c3), c3)
            elif sd == 'RL': strips['right'], strips['left'] = c3, c4
            print('  sides', sd, flush=True)
        elif np.abs(sil(Lc[0]) - sil(Rc[0])).mean() < np.abs(sil(Lc[0]) - sil(Rc[0])[:, ::-1]).mean():
            _, ax, ay, hm = strips['left']; w = Lc[0].shape[1]
            strips['right'] = strips['left']; strips['left'] = ([np.ascontiguousarray(c[:, ::-1]) for c in Lc], w - ax, ay, hm)
            print('  side columns face the same way -> mirrored left', flush=True)
        for d, (cells, ax, ay, hmed) in strips.items():
            nm = f'{kind}_{pose}_{d}'
            w, h = save_strip(cells, 1.0, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
            meta[nm] = {'w': w, 'h': h, 'ax': round(ax, 1), 'ay': round(ay, 1), 'n': len(cells), 'fps': 10 if pose == 'idle' else 15}
            if pose == 'idle' and d == 'front': meta[f'{kind}_base'] = float(hmed)
        print(kind, pose, 'frames', len(sub), flush=True)
        # 파일마다 바로 저장(도중에 멈춰도 끝난 것은 남음 · 다른 실행과 겹쳐도 내 키만 덮어씀)
        t2 = open(MP, encoding='utf-8').read(); m2 = re.search(r'const MOB_ART = (\{.*?\});', t2, re.S); cur = json.loads(m2.group(1))
        for k2, v2 in meta.items():
            if k2.startswith(kind + '_'): cur[k2] = v2
        open(MP, 'w', encoding='utf-8').write(t2[:m2.start(1)] + json.dumps(cur) + t2[m2.end(1):])

if __name__ == '__main__':
    filt = [a for a in sys.argv[1:] if a != 'anim']
    if 'anim' in sys.argv[1:]: run_anims(filt)
    else: run_heroes(filt); run_bosses(filt)
