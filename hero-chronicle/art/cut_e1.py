"""v0.67 헬 E1 원화 · 소리 넣기 (아트요청서_E1 #722~#727 · 사운드요청서_E1 J16 · J17 · S112~S119 · B57)
원본은 repo 에 넣지 않음 — 받은 폴더를 인자로 줌:  python3 art/cut_e1.py <받은 폴더> [img] [sound]
  img  : icon_skuldknot → media/icons/icon_skuldknot.webp (128) · sk_contract_seidr → media/icons/sk_contract_seidr.webp (128, 꽉 찬 타일)
         ui_hourglass (3칸) → media/ui/hourglass_0 · 1 · 2.webp (48, 검정 투명) · face_skuld(_free) → media/faces/skuld · skuld_free.webp
         cut_ashsky → media/ui/cut_ashsky.webp
  sound: 효과음 8 → media/sfx/sfx_*.mp3 (최고 −3 dB 까지 키움 · 끝 0.05초 페이드), 징글 2 → media/sfx/jingle_hell · jingle_hellclear (Suno 곡 한 소절),
         B57 → media/bgm/bgm_story_skuld.mp3 (96k · 0.3초 페이드 인 · 2초 페이드 아웃)
Gemini ✦ 워터마크는 cut_nm.py 와 같은 방식(별 α 지도를 거꾸로 풀기). 별 지도는 icon_skuldknot(검정 배경)에서 얻음."""
import os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = sys.argv[1] if len(sys.argv) > 1 else None
STEPS = set(sys.argv[2:]) or {'img', 'sound'}
if not SRC or not os.path.isdir(SRC): sys.exit('사용법: python3 art/cut_e1.py <받은 폴더> [img] [sound]')
P = lambda n: os.path.join(SRC, n)
_RB = None
def rb(c):
    global _RB
    from rembg import remove, new_session
    if _RB is None: _RB = new_session('isnet-general-use')
    return np.array(remove(Image.fromarray(c), session=_RB))[..., 3].astype(np.float32)

def _star():
    im = np.array(Image.open(P('icon_skuldknot.png')).convert('RGB')).astype(np.float32); H, W = im.shape[:2]
    reg = im[H - 160:H - 60, W - 160:W - 60].max(axis=2) / 255.0
    ys, xs = np.where(reg > 0.05); a = reg[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3]
    return a, (W - 160 + xs.min() - 2 - W, H - 160 + ys.min() - 2 - H)
STAR = None
def unwatermark(arr):
    global STAR
    if STAR is None: STAR = _star()
    a, (ox, oy) = STAR; H, W = arr.shape[:2]; h, w = a.shape
    f = arr.astype(np.float32); best = None
    for dy in range(-20, 21, 2):
        for dx in range(-20, 21, 2):
            x0, y0 = W + ox + dx, H + oy + dy
            if x0 < 0 or y0 < 0 or x0 + w > W or y0 + h > H: continue
            reg = f[y0:y0 + h, x0:x0 + w]; fix = (reg - a[..., None] * 255) / (1 - a[..., None] + 1e-6)
            e = np.abs(cv2.Laplacian(np.clip(fix, 0, 255).mean(axis=2), cv2.CV_32F)).sum()
            if best is None or e < best[0]: best = (e, x0, y0, fix)
    _, x0, y0, fix = best
    out = f.copy(); out[y0:y0 + h, x0:x0 + w] = np.clip(fix, 0, 255)
    return out.astype(np.uint8)
def load(name): return unwatermark(np.array(Image.open(P(name)).convert('RGB')))
def save(img, *path, q=90):
    p = os.path.join(ROOT, 'media', *path); os.makedirs(os.path.dirname(p), exist_ok=True); img.save(p, quality=q, method=6); print(' ', os.path.relpath(p, ROOT), img.size, flush=True)
def cut_obj(cell, pad=4):   # rembg 알파 + 빛나는 부분은 밝기도 알파로 (cut_nm.cut_obj 의 glow 판)
    al = rb(cell); mx = cell.max(axis=2).astype(np.float32)
    near = cv2.GaussianBlur(cv2.dilate((al > 30).astype(np.uint8) * 255, np.ones((81, 81), np.uint8)), (81, 81), 0).astype(np.float32) / 255
    a = np.maximum(al, np.clip((mx - 12) * 2.2, 0, 255) * np.maximum(near, 0.35)).clip(0, 255).astype(np.uint8); a[a < 12] = 0
    ys, xs = np.where(a > 24); y0, y1, x0, x1 = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    return Image.fromarray(np.dstack([cell, a])[y0:y1, x0:x1])
def icon(spr, size):
    spr = spr.copy(); spr.thumbnail((size - max(2, size // 16), size - max(2, size // 16)), Image.LANCZOS)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0)); out.alpha_composite(spr, ((size - spr.width) // 2, (size - spr.height) // 2)); return out
def face(c):   # cut_nm 의 티르 초상화와 같은 방식 (rembg + 밝기 실루엣, 가장 큰 덩어리 · 큰 조각만)
    al = rb(c); lm = (cv2.GaussianBlur(c.max(axis=2), (5, 5), 0) > 22).astype(np.uint8)
    cnts, _ = cv2.findContours(lm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    fill = np.zeros_like(lm); cv2.drawContours(fill, [max(cnts, key=cv2.contourArea)], -1, 255, -1)
    al = np.maximum(al, cv2.GaussianBlur(fill, (5, 5), 0).astype(np.float32) * (al > 10))
    fg = (al > 100).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
    for i in range(1, n):
        if i == big or st[i, cv2.CC_STAT_AREA] > st[big, cv2.CC_STAT_AREA] * 0.05: keep[lab == i] = 1
    alpha = np.where(cv2.dilate(keep, np.ones((5, 5), np.uint8)) > 0, al, 0).astype(np.uint8); alpha[alpha < 20] = 0
    # 검은 테두리 줄이기: 가장자리를 3px 깎고 부드럽게 (검은 배경 위 그림이라 가장자리 색이 어두움)
    alpha = np.minimum(alpha, cv2.GaussianBlur(cv2.erode(alpha, np.ones((7, 7), np.uint8)), (5, 5), 0))
    ys, xs = np.where(alpha > 40); out = Image.fromarray(np.dstack([c, alpha])[ys.min():, xs.min():xs.max() + 1])
    out.thumbnail((420, 420), Image.LANCZOS); return out

if 'img' in STEPS:
    save(icon(cut_obj(load('icon_skuldknot.png')), 128), 'icons', 'icon_skuldknot.webp')
    save(Image.fromarray(load('sk_contract_seidr.png')).resize((128, 128), Image.LANCZOS), 'icons', 'sk_contract_seidr.webp')
    hg = load('ui_hourglass.png'); cw = hg.shape[1] // 3
    for i in range(3): save(icon(cut_obj(np.ascontiguousarray(hg[:, i * cw:(i + 1) * cw])), 48), 'ui', f'hourglass_{i}.webp')
    for src, key in (('face_skuld.png', 'skuld'), ('face_skuld_free.png', 'skuld_free')): save(face(load(src)), 'faces', key + '.webp', q=88)
    save(Image.fromarray(load('cut_ashsky.png')), 'ui', 'cut_ashsky.webp', q=86)

def ff(*args): subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-y', *args], check=True)
def peak(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[\d.]+) dB', r).group(1))
def dur(path): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout)
if 'sound' in STEPS:
    for n in ['hourglass_tick', 'time_over', 'rewind_warn', 'rewind', 'enrage', 'contract_seidr', 'skuldknot', 'reconcile_bell']:
        s = P(f'sfx_{n}.mp3'); g = min(14.0, max(0.0, -3.0 - peak(s))); d = dur(s)
        ff('-i', s, '-af', f'volume={g:.1f}dB,afade=t=out:st={max(0, d - 0.05):.3f}:d=0.05', '-b:a', '128k', os.path.join(ROOT, 'media', 'sfx', f'sfx_{n}.mp3'))
        print(' ', f'sfx_{n}', f'+{g:.1f}dB', round(d, 2), 's', flush=True)
    # 징글: Suno 1분짜리 곡 → 한 소절 (소리 크기 흐름을 보고 고름: hell 은 4초에 부풀기 시작 → 8초 큰 울림이 잦아드는 12.5초까지,
    #        hellclear 는 앞 9초가 아주 작아 8.5초부터 부풀어 오르는 소절 8초)
    for n, a, b, fo in (('hell', 3.5, 12.5, 2.0), ('hellclear', 8.5, 16.5, 1.5)):
        ff('-ss', str(a), '-t', str(b - a), '-i', P(f'jingle_{n}.mp3'), '-af', f'afade=t=in:d=0.15,afade=t=out:st={b - a - fo:.2f}:d={fo}', '-b:a', '128k', os.path.join(ROOT, 'media', 'sfx', f'jingle_{n}.mp3'))
        print(' ', f'jingle_{n}', round(b - a, 2), 's', flush=True)
    s = P('bgm_story_skuld.mp3'); d = dur(s)
    ff('-i', s, '-af', f'afade=t=in:d=0.3,afade=t=out:st={d - 2:.2f}:d=2', '-b:a', '96k', os.path.join(ROOT, 'media', 'bgm', 'bgm_story_skuld.mp3'))
    print('  bgm_story_skuld', round(d, 1), 's', flush=True)
