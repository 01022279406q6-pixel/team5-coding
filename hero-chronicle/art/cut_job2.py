"""v0.38 2차 직업 외형(움직이는 GIF, 아트요청서 4X #255~#332): art/jobs/anim2/job2_<직업>_<m|f>_<idle|atk|run>.gif
→ media/hero/<직업>_<m|f>_<동작>_<방향>.webp 프레임 띠 (+ src/hero_art.js 의 HERO_ART 에 n · fps)
대기 · 달리기는 처음과 끝이 가장 비슷한 한 바퀴, 공격은 처음부터 끝까지(2프레임마다 1장) 한 번 재생.
크기는 1차 직업 대기 전면 높이에 맞춤(같은 인물이므로). 실행: python3 art/cut_job2.py [이름 일부 …]"""
import glob, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, 'cut_motion.py'), encoding='utf-8').read()
exec(_src[:_src.index("if __name__ == '__main__':")])
ROOT_OF = {'greatsword': 'warrior', 'spellblade': 'warrior', 'knight': 'warrior', 'elemental': 'mage', 'summoner': 'mage',
           'thief': 'assassin', 'shade': 'assassin', 'ranger': 'archer', 'gunner': 'archer', 'heavygunner': 'archer',
           'brawler': 'fighter', 'monk': 'fighter', 'ninja': 'fighter'}
HP = os.path.join(ROOT, 'src', 'hero_art.js')
def load():
    head, body = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1)
    return json.loads(body.strip().rstrip(';'))
def save(meta):
    with open(HP, 'w', encoding='utf-8') as fo:
        fo.write('// 자동 생성: art/cut_hero.py + art/cut_hero_move.py + art/cut_jobs.py + art/cut_motion.py + art/cut_job2.py\nconst HERO_ART = ' + json.dumps(meta) + ';\n')
filt = sys.argv[1:]
ONLY = set(x for x in os.environ.get('J2_ONLY', '').split(',') if x)   # v0.42.2: 이 이름만 저장(나머지는 크기 기준만 잡음)
files = sorted(glob.glob(os.path.join(HERE, 'jobs', 'anim2', 'job2_*.gif')), key=lambda f: ('_idle' not in f, f))
kmap = {}
for f in files:
    b = os.path.basename(f)[:-4]
    if filt and not any(x in b for x in filt): continue
    m = re.match(r'job2_(\w+?)_([mf])_(idle|atk|run)$', b); cls, g, pose = m.groups()
    USE_RB = True; HOLE_MAX = 700 if pose == 'atk' or cls == 'summoner' else None
    fr = devignette(frames_of(f))
    if pose == 'atk': idx = list(range(1, len(fr), 2))
    else: a, e = pick_loop(fr); idx = list(range(a, e))
    sub = [fr[i] for i in idx]
    strips = cut_strip(sub, 0, len(sub))
    def sil(c): return cv2.resize(c[..., 3], (48, 96)).astype(np.float32)
    Lc, Rc = strips['left'][0], strips['right'][0]
    if np.abs(sil(Lc[0]) - sil(Rc[0])).mean() < np.abs(sil(Lc[0]) - sil(Rc[0])[:, ::-1]).mean():
        _, ax, ay, hm = strips['left']; w = Lc[0].shape[1]
        strips['right'] = strips['left']; strips['left'] = ([np.ascontiguousarray(c[:, ::-1]) for c in Lc], w - ax, ay, hm)
        print('  side columns face the same way -> mirrored left', flush=True)
    meta = load()
    key = (cls, g)
    if pose == 'idle' or key not in kmap:
        ref = meta[f'{ROOT_OF[cls]}_{g}_idle_front']['h']
        if pose == 'idle': kmap[key] = ref / strips['front'][3]
        else:   # 대기 GIF 가 없으면(아직 못 받음) 이 동작으로 직접 맞춤
            kmap[key] = ref * (0.97 if pose == 'run' else 1.0) / strips['front'][3]
    k = kmap[key]
    if ONLY and b not in ONLY: print('  scale only', b, flush=True); continue
    for d, (cells, ax, ay, _) in strips.items():
        nm = f'{cls}_{g}_{pose}_{d}'
        w, h = save_strip(cells, k, os.path.join(ROOT, 'media', 'hero', nm + '.webp'))
        meta[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 15 if pose == 'atk' else 10}
    save(meta)
    print(cls, g, pose, 'frames', len(sub), 'k', round(k, 3), flush=True)
