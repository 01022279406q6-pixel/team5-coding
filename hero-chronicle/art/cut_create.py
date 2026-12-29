"""v1.03 캐릭터 생성 창의 큰 초보자 그림: 이미 받은 R3 대기 GIF(몸 높이 약 395px)를 줄이지 않고 자름
→ media/hero/create_<m|f>_<방향>.webp 프레임 띠 + src/create_art.js (CREATE_ART: s = 게임 안 그림 크기로 맞추는 배율)
실행: python3 art/cut_create.py"""
import json, os
import cut_r3_hero as R
CM = R.CM; meta = R.load(); out = {}
CM.GLOWFX = False; CM.USE_RB = True; CM.ADAPT = False; CM.HOLE_MAX = None
for g in 'mf':
    b = f'hero_beginner_{g}_idle'; fr = CM.devignette(R.compose(R.gif(b + '_fb'), R.gif(b + '_side')))
    a, e = CM.pick_loop(fr); st = CM.cut_strip(fr[a:e], 0, e - a, col_w=640)
    for d, (cells, ax, ay, _) in st.items():
        o = meta[f'beginner_{g}_idle_{d}']; w, h = CM.save_strip(cells, 1.0, os.path.join(R.ROOT, 'media', 'hero', f'create_{g}_{d}.webp')); s = o['h'] / h
        out[f'{g}_{d}'] = {'w': w, 'h': h, 'ax': round(o['ax'] / s, 1), 'ay': round(o['ay'] / s, 1), 'n': len(cells), 'fps': o['fps'], 'pp': o.get('pp', 0), 's': round(s, 4)}
        print(g, d, w, h, len(cells), round(s, 3), 'game n', o['n'], flush=True)
open(os.path.join(R.ROOT, 'src', 'create_art.js'), 'w', encoding='utf-8').write('// 자동 생성: art/cut_create.py\nconst CREATE_ART = ' + json.dumps(out) + ';\n')
