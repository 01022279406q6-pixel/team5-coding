"""v0.63 나이트메어 N1 원화 · 소리 넣기 (아트요청서_N1 #706~#719 · 사운드요청서_N1 B54~B56 · J14 · J15 · S101~S111)
원본은 repo 에 넣지 않음 — 받은 폴더를 인자로 줌:  python3 art/cut_nm.py <받은 폴더> [gif] [icons] [props] [faces] [misc] [sound]  (단계를 안 주면 전부)
  gif   : boss_runeshackle_* → media/mobs/runeFetter_<동작>_<방향>.webp, boss_tyr_* → tyr_*, npc_hel_chained → hel_chained_idle_* (+ npc_hel_chained_idle_* 같은 그림)
          + src/mob_art.js 의 MOB_ART 에 {w,h,ax,ay,n,fps} · <키>_base. 자르기는 cut_motion.py 의 함수를 그대로 씀.
          이번 GIF 는 1280×720 이고, 공격 · 특수기가 대기보다 작게 그려져 있음(족쇄 ≈ 1/4, 티르 ≈ 1/1.5~1/1.8) → 첫 프레임(멈춘 자세) 너비 · 높이 비로 키워 맞춤.
  icons : icons_26 (4×2) → media/icons/mut_fire · mut_frost · mut_chain · mut_guard · mut_dead · mut_blink · mut_thread · nm_essence (128×128)
          icon_threadpiece → media/icons/nm_threadpiece, sk_contract (3칸) → media/icons/sk_contract_stone · sk_contract_oblivion · sk_contract_dead
  props : prop_n_1 (4×2) → media/props/nm_knot · nm_knot_cut · nm_fetter · nm_fetter_open · nm_loom · nm_oath · nm_chains · nm_stone (검정 배경 제거)
  faces : face_tyr · face_tyr_wrath → media/faces/tyr · tyr_wrath (cut_faces.py 와 같은 방식)
  misc  : cut_bloodmoon → media/ui/cut_bloodmoon.webp
  sound : 효과음 → media/sfx/sfx_*.mp3 (작은 소리는 최고 −3 dB 까지 키움 · 끝 0.05초 페이드),
          징글 → media/sfx/jingle_nightmare · jingle_nightmareclear (Suno 곡의 첫 소절만 · 페이드 아웃),
          배경음악 → media/bgm/bgm_boss_runeshackle · bgm_boss_tyr_1 · bgm_boss_tyr_2 (96k · 0.3초 페이드 인 · 2초 페이드 아웃)
Gemini ✦ 워터마크(오른쪽 아래, 흰색 30% 겹침)는 겹친 비율을 거꾸로 풀어 지움(unwatermark)."""
import json, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = sys.argv[1] if len(sys.argv) > 1 else None
STEPS = set(sys.argv[2:]) or {'gif', 'icons', 'props', 'faces', 'misc', 'sound'}
if not SRC or not os.path.isdir(SRC): sys.exit('사용법: python3 art/cut_nm.py <받은 폴더> [단계 …]')
P = lambda n: os.path.join(SRC, n)
_RB = None
def rb(c):
    global _RB
    from rembg import remove, new_session
    if _RB is None: _RB = new_session('isnet-general-use')
    return np.array(remove(Image.fromarray(c), session=_RB))[..., 3].astype(np.float32)

# ---------- ✦ 워터마크: 흰색 α≈0.30 별을 거꾸로 풀기 ----------
def _star():
    """검은 배경 위에 별만 찍힌 icon_threadpiece 에서 별의 α 지도를 얻음 (48×48 근처)"""
    im = np.array(Image.open(P('icon_threadpiece.png')).convert('RGB')).astype(np.float32); H, W = im.shape[:2]
    reg = im[H - 160:H - 80, W - 160:W - 80].max(axis=2) / 255.0
    ys, xs = np.where(reg > 0.05); a = reg[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3]
    return a, (W - 160 + xs.min() - 2 - W, H - 160 + ys.min() - 2 - H)   # 오른쪽 아래 모서리 기준 위치
STAR = None
def unwatermark(arr):
    global STAR
    if STAR is None: STAR = _star()
    a, (ox, oy) = STAR; H, W = arr.shape[:2]; h, w = a.shape
    f = arr.astype(np.float32); best = None
    for dy in range(-14, 15, 2):
        for dx in range(-14, 15, 2):
            x0, y0 = W + ox + dx, H + oy + dy
            if x0 < 0 or y0 < 0 or x0 + w > W or y0 + h > H: continue
            reg = f[y0:y0 + h, x0:x0 + w]; fix = (reg - a[..., None] * 255) / (1 - a[..., None] + 1e-6)
            e = np.abs(cv2.Laplacian(np.clip(fix, 0, 255).mean(axis=2), cv2.CV_32F)).sum()
            if best is None or e < best[0]: best = (e, x0, y0, fix)
    _, x0, y0, fix = best
    out = f.copy(); out[y0:y0 + h, x0:x0 + w] = np.clip(fix, 0, 255)
    return out.astype(np.uint8)

def load(name, size=None):
    im = Image.open(P(name)).convert('RGB'); arr = unwatermark(np.array(im))
    if size: arr = np.array(Image.fromarray(arr).resize(size, Image.LANCZOS))
    return arr

def cut_obj(cell, glow, pad=4):
    """rembg 알파 (+ 빛나는 것은 밝기도 알파로) → 본체 근처만 남기고 잘라 RGBA"""
    al = rb(cell); mx = cell.max(axis=2).astype(np.float32)
    if glow:
        near = cv2.GaussianBlur(cv2.dilate((al > 30).astype(np.uint8) * 255, np.ones((81, 81), np.uint8)), (81, 81), 0).astype(np.float32) / 255
        a = np.maximum(al, np.clip((mx - 12) * 2.2, 0, 255) * np.maximum(near, 0.35))
    else:
        a = al.copy()
        dark = cv2.morphologyEx((mx < 20).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))   # 고리 안쪽에 갇힌 새까만 배경
        n2, lab2, st2, _ = cv2.connectedComponentsWithStats(dark, 8)
        for j in range(1, n2):
            if st2[j, cv2.CC_STAT_AREA] > 300: a[(cv2.dilate((lab2 == j).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (mx < 35)] = 0
    a[a < 18] = 0; a[mx < 6] = 0
    fg = (a > 60).astype(np.uint8); nn, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    if nn > 1:
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
        for j in range(1, nn):
            if j == big or st[j, cv2.CC_STAT_AREA] > max(120, st[big, cv2.CC_STAT_AREA] * 0.02): keep[lab == j] = 1
        a = np.where(cv2.dilate(keep, np.ones((25, 25), np.uint8)) > 0, a, 0)
    col = cell.astype(np.float32)
    if glow:   # 검은 배경과 섞인 빛 색을 되살림
        k = 255.0 / np.maximum(a, 1); col = np.where((a < 250)[..., None], np.clip(col * np.minimum(k, 4)[..., None], 0, 255), col)
    ys, xs = np.where(a > 30); H, W = a.shape
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(H, ys.max() + 1 + pad), max(0, xs.min() - pad), min(W, xs.max() + 1 + pad)
    return Image.fromarray(np.dstack([col.astype(np.uint8), a.astype(np.uint8)])[y0:y1, x0:x1], 'RGBA')

def icon128(spr, size=128):
    spr = spr.copy(); spr.thumbnail((size - 8, size - 8), Image.LANCZOS)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0)); out.alpha_composite(spr, ((size - spr.width) // 2, (size - spr.height) // 2)); return out

def save(img, *path, q=90):
    p = os.path.join(ROOT, 'media', *path); os.makedirs(os.path.dirname(p), exist_ok=True); img.save(p, quality=q, method=6); print(' ', os.path.relpath(p, ROOT), img.size, flush=True)

# ---------- 아이콘 ----------
if 'icons' in STEPS:
    im = load('icons_26.png', (2720, 1360))
    for i, key in enumerate(['mut_fire', 'mut_frost', 'mut_chain', 'mut_guard', 'mut_dead', 'mut_blink', 'mut_thread', 'nm_essence']):
        r, c = divmod(i, 4); cell = np.ascontiguousarray(im[r * 680:(r + 1) * 680, c * 680:(c + 1) * 680])
        save(icon128(cut_obj(cell, True)), 'icons', key + '.webp')
    save(icon128(cut_obj(load('icon_threadpiece.png'), True)), 'icons', 'nm_threadpiece.webp')
    sk = load('sk_contract.png'); cw = sk.shape[1] // 3
    for i, key in enumerate(['stone', 'oblivion', 'dead']):   # 꽉 찬 네모 타일 — 그대로 줄임
        save(Image.fromarray(np.ascontiguousarray(sk[:, i * cw:(i + 1) * cw])).resize((128, 128), Image.LANCZOS), 'icons', f'sk_contract_{key}.webp')

# ---------- 소품 ----------
if 'props' in STEPS:
    im = load('prop_n_1.png', (2720, 1360))
    GLOW = {'nm_knot', 'nm_knot_cut', 'nm_oath', 'nm_stone'}   # 금빛 실 · 붉은 룬이 빛나는 것
    for i, key in enumerate(['nm_knot', 'nm_knot_cut', 'nm_fetter', 'nm_fetter_open', 'nm_loom', 'nm_oath', 'nm_chains', 'nm_stone']):
        r, c = divmod(i, 4); cell = np.ascontiguousarray(im[r * 680:(r + 1) * 680, c * 680:(c + 1) * 680])
        save(cut_obj(cell, key in GLOW), 'props', key + '.webp', q=88)

# ---------- 초상화 ----------
if 'faces' in STEPS:
    for src, key in (('face_tyr.png', 'tyr'), ('face_tyr_wrath.png', 'tyr_wrath')):
        c = load(src); al = rb(c); rb_al = al.copy()
        lm = (cv2.GaussianBlur(c.max(axis=2), (5, 5), 0) > 22).astype(np.uint8)   # 어두운 갑옷이 빠지지 않게 밝기 실루엣도 더함
        cnts, _ = cv2.findContours(lm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        fill = np.zeros_like(lm); cv2.drawContours(fill, [max(cnts, key=cv2.contourArea)], -1, 255, -1)
        al = np.maximum(al, cv2.GaussianBlur(fill, (5, 5), 0).astype(np.float32))
        bgd = (rb_al < 40) & (cv2.GaussianBlur(c.max(axis=2), (3, 3), 0) < 26)   # 위로 뻗은 금빛 실 사이에 갇힌 검은 배경은 빼기
        al[cv2.morphologyEx(bgd.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0] = 0
        fg = (al > 100).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
        for i in range(1, n):
            if i == big or st[i, cv2.CC_STAT_AREA] > st[big, cv2.CC_STAT_AREA] * 0.05: keep[lab == i] = 1
        alpha = np.where(cv2.dilate(keep, np.ones((5, 5), np.uint8)) > 0, al, 0).astype(np.uint8); alpha[alpha < 20] = 0
        ys, xs = np.where(alpha > 40); out = Image.fromarray(np.dstack([c, alpha])[ys.min():, xs.min():xs.max() + 1])
        out.thumbnail((420, 420), Image.LANCZOS); save(out, 'faces', key + '.webp', q=88)

# ---------- 전환 그림 ----------
if 'misc' in STEPS:
    save(Image.fromarray(load('cut_bloodmoon.png')), 'ui', 'cut_bloodmoon.webp', q=86)

# ---------- 보스 · NPC GIF ----------
if 'gif' in STEPS:
    sys.path.insert(0, HERE); import cut_motion as cm
    cm.kill_watermark = lambda fr: None   # 이번 GIF 에는 ✦ 가 없음 (그 구석의 발 · 칼끝이 지워지지 않게)
    # (아트 키, 원본, 동작, 대기 대비 크기 비 — 첫 프레임 전면 칸의 너비 · 높이 비 평균), 아트 키마다 대기 전면 몸 높이 목표(px)
    JOBS = [('runeFetter', 'boss_runeshackle', 1.0), ('tyr', 'boss_tyr', 1.0), ('hel_chained', 'npc_hel_chained', 1.0)]
    TARGET = {'runeFetter': 220, 'tyr': 300, 'hel_chained': 300}
    MP = os.path.join(ROOT, 'src', 'mob_art.js')
    def frames_first_box(path):
        im = Image.open(path); im.seek(0); c = np.array(im.convert('RGB'))[:, :im.width // 4].max(axis=2)
        ys, xs = np.where(c > 45); return xs.max() - xs.min(), ys.max() - ys.min()
    only = {a for a in STEPS if a not in ('gif', 'icons', 'props', 'faces', 'misc', 'sound')}
    for key, src, _ in JOBS:
        if only and key not in only: continue
        poses = [p for p in ('idle', 'atk', 'sp') if os.path.exists(P(f'{src}_{p}.gif'))] or ['idle']
        gif = lambda p: P(f'{src}_{p}.gif') if os.path.exists(P(f'{src}_{p}.gif')) else P(f'{src}.gif')
        iw, ih = frames_first_box(gif('idle')); k_idle = None; meta = {}
        for pose in poses:
            fr = cm.devignette(cm.frames_of(gif(pose)))
            if pose == 'idle': a, e = cm.pick_loop(fr); idx = list(range(a, e))
            else: idx = list(range(1, len(fr), 2))
            sub = [fr[i] for i in idx]
            cm.GLOWFX = False; cm.USE_RB = True; cm.WM_TPL = False; cm.ADAPT = True
            cm.HOLE_MAX = None if pose == 'idle' else 2800   # 효과 동작: 빛 효과 덩어리를 살림 (1280 크기라 640 기준 700 의 4배)
            strips = cm.cut_strip(sub, 0, len(sub))
            def sil(cl): return cv2.resize(cl[..., 3], (48, 96)).astype(np.float32)
            Lc, Rc = strips['left'][0], strips['right'][0]
            if np.abs(sil(Lc[0]) - sil(Rc[0])).mean() < np.abs(sil(Lc[0]) - sil(Rc[0])[:, ::-1]).mean():   # 3 · 4칸이 같은 쪽을 봄 → 3칸을 오른쪽으로, 왼쪽은 좌우 반전
                _, ax, ay, hm = strips['left']; w = Lc[0].shape[1]
                strips['right'] = strips['left']; strips['left'] = ([np.ascontiguousarray(c[:, ::-1]) for c in Lc], w - ax, ay, hm)
                print('  side columns face the same way -> mirrored left', flush=True)
            if pose == 'idle': k_idle = TARGET[key] / strips['front'][3]; k = k_idle
            else:
                pw, ph = frames_first_box(gif(pose)); k = k_idle * ((iw / pw + ih / ph) / 2)
            for d, (cells, ax, ay, hmed) in strips.items():
                kk = min(k, 16000 / (cells[0].shape[1] * len(cells)))   # webp 최대 너비 16383
                nm = f'{key}_{pose}_{d}'
                w, h = cm.save_strip(cells, kk, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
                meta[nm] = {'w': w, 'h': h, 'ax': round(ax * kk, 1), 'ay': round(ay * kk, 1), 'n': len(cells), 'fps': 10 if pose == 'idle' else 15}
                if pose == 'idle' and d == 'front': meta[f'{key}_base'] = round(float(hmed) * kk, 1)
            print(key, pose, 'frames', len(sub), 'k', round(k, 3), flush=True)
        def clean_frame(f, thr):   # fix_asgard.clean_frame 과 같음 — 검은 바탕으로 볼 밝기만 thr 로 (티르는 어두운 다리 갑옷이 지워지지 않게 12)
            rgb = f[..., :3].astype(np.int32); mx = rgb.max(-1); keep = f[..., 3].copy()
            lo = f.copy(); lo[..., :3] = np.where(((mx >= thr) & (mx < 24))[..., None], 24, lo[..., :3])   # thr~24 사이를 24 로 올려 '검은 바탕'에서 빼고 돌림
            fa.clean_frame(lo); f[..., 3] = lo[..., 3]
        # 손질 (fix_asgard.py 와 같은 것): 빛 효과 둘레에 남은 검은 판 · 테두리 · 부스러기, 고리 안쪽에 갇힌 넓은 새까만 바탕 지우기
        import fix_asgard as fa
        for nm, M in meta.items():
            if nm.endswith('_base') or (key == 'tyr' and '_idle_' in nm): continue   # 티르 대기: 어두운 다리 갑옷이 검은 바탕으로 지워져서 손질 안 함
            pth = os.path.join(ROOT, 'media', 'mobs', nm + '.webp'); im = np.array(Image.open(pth).convert('RGBA')); w = M['w']
            for i in range(M['n']): fr = im[:, i * w:(i + 1) * w].copy(); clean_frame(fr, 12 if key == 'tyr' else 24); fa.holes_frame(fr); im[:, i * w:(i + 1) * w] = fr
            Image.fromarray(im, 'RGBA').save(pth, quality=86, method=6)
        print(key, 'cleaned', flush=True)
        if key == 'hel_chained':   # 멈춘 한 장(대기 전면 첫 프레임) — nm_boss.js 가 media/mobs/hel_chained.webp 로 씀
            M = meta['hel_chained_idle_front']; Image.open(os.path.join(ROOT, 'media', 'mobs', 'hel_chained_idle_front.webp')).crop((0, 0, M['w'], M['h'])).save(os.path.join(ROOT, 'media', 'mobs', 'hel_chained.webp'), quality=88, method=6)
        if key == 'hel_chained':   # NPC 로 세워도 쓰이게 npc_hel_chained_* 도 같은 그림으로
            for nm in list(meta):
                alias = 'npc_' + nm; meta[alias] = meta[nm]
                if not nm.endswith('_base'):
                    Image.open(os.path.join(ROOT, 'media', 'mobs', nm + '.webp')).save(os.path.join(ROOT, 'media', 'mobs', alias + '.webp'), lossless=False, quality=86, method=6)
        t2 = open(MP, encoding='utf-8').read(); m2 = re.search(r'const MOB_ART = (\{.*?\});', t2, re.S); cur = json.loads(m2.group(1))
        cur.update(meta); open(MP, 'w', encoding='utf-8').write(t2[:m2.start(1)] + json.dumps(cur) + t2[m2.end(1):])

# ---------- 소리 ----------
def ff(*args): subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-y', *args], check=True)
def peak(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[\d.]+) dB', r).group(1))
def dur(path): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout)
if 'sound' in STEPS:
    for n in ['thread_cut', 'thread_break_all', 'mut_spawn', 'mut_guard', 'mut_dead', 'mut_thread', 'contract_stone', 'contract_oblivion', 'contract_dead', 'contract_ready', 'whiteshield_break']:
        s = P(f'sfx_{n}.mp3'); g = min(14.0, max(0.0, -3.0 - peak(s))); d = dur(s)
        out = os.path.join(ROOT, 'media', 'sfx', f'sfx_{n}.mp3')
        ff('-i', s, '-af', f'volume={g:.1f}dB,afade=t=out:st={max(0, d - 0.05):.3f}:d=0.05', '-b:a', '128k', out); print(' ', f'sfx_{n}', f'+{g:.1f}dB', round(d, 2), 's', flush=True)
    # 징글: Suno 가 1분짜리 곡으로 만들어 옴 → 첫 소절만 (소리 크기 흐름을 보고 고른 자리: 첫 소절이 잦아든 곳)
    for n, a, b, fo in (('nightmare', 0.0, 10.8, 1.5), ('nightmareclear', 0.45, 7.4, 1.0)):
        ff('-ss', str(a), '-t', str(b - a), '-i', P(f'jingle_{n}.mp3'), '-af', f'afade=t=out:st={b - a - fo:.2f}:d={fo}', '-b:a', '128k', os.path.join(ROOT, 'media', 'sfx', f'jingle_{n}.mp3'))
        print(' ', f'jingle_{n}', round(b - a, 2), 's', flush=True)
    for n in ['boss_runeshackle', 'boss_tyr_1', 'boss_tyr_2']:
        s = P(f'bgm_{n}.mp3'); d = dur(s)
        ff('-i', s, '-af', f'afade=t=in:d=0.3,afade=t=out:st={d - 2:.2f}:d=2', '-b:a', '96k', os.path.join(ROOT, 'media', 'bgm', f'bgm_{n}.mp3'))
        print(' ', f'bgm_{n}', round(d, 1), 's', flush=True)
