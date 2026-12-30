#!/usr/bin/env python3
"""src/ 의 CSS·JS 를 한 파일(index.html)로 합친다.
v0.51: 모든 JS 가 <script> 하나의 같은 범위를 쓰므로, 합치기 전에
  ① 파일 사이 최상위 이름(const/let/var/function/class) 겹침  ② 합친 번들의 문법(node --check)
을 검사하고, 문제가 있으면 index.html 을 쓰지 않고 멈춘다 (v0.50 'LOOPS' 겹침으로 페이지가 죽은 사고 재발 방지)."""
import pathlib, re, shutil, subprocess, sys, tempfile
root = pathlib.Path(__file__).parent
src = root / 'src'
FILES = ['assets.js', 'maps_art.js', 'hero_art.js', 'create_art.js', 'fx_art.js', 'mob_art.js', 'data.js', 'keys.js', 'loading.js', 'maps.js', 'game.js', 'boss.js', 'hard.js', 'hard_boss.js', 'hb_a.js', 'hb_b.js', 'hb_c.js', 'asgard.js', 'hb_as.js', 'hb_odin.js', 'hb_od1.js', 'hb_od2.js', 'boss_gate.js', 'nightmare.js', 'nm_coop.js', 'nm_pat.js', 'nm_contract.js', 'nm_boss.js', 'infinite.js', 'inf_boss.js', 'inf_meta.js', 'inf_auto.js', 'render.js', 'skill_fx.js', 'story.js', 'saveslot.js', 'ui.js', 'credits.js', 'settings.js', 'syslog.js', 'emo.js', 'create.js', 'title_vid.js', 'quickslot.js', 'alchemy.js', 'nm_media.js', 'hell.js', 'hell_boss.js', 'hell_bosses.js', 'hell_shop.js', 'hell_story.js', 'hell_end.js', 'hell_media.js', 'job3.js', 'job3_mage.js', 'job3_archer.js', 'job3_fighter.js', 'job3_assassin.js', 'firsttips.js', 'cosmetic.js', 'dev_quest.js']
# v1.02 --release [파일]: 출시용 — 제작자 모드(9406M) · 제작자 퀘스트를 뺀 판을 따로 만든다 (index.html 은 그대로)
RELEASE = '--release' in sys.argv
if RELEASE: FILES.remove('dev_quest.js')
html = (src / 'index.template.html').read_text(encoding='utf-8')
css = (src / 'style.css').read_text(encoding='utf-8')
parts = [(f, (src / f).read_text(encoding='utf-8')) for f in FILES]

# ① 최상위 이름 겹침 (줄 맨 앞에서 선언된 이름만 본다 — 함수 안 선언은 들여쓰기가 있어 제외)
DECL = re.compile(r'^(?:const|let|var|function\*?|class|async function)\s+([A-Za-z_$][\w$]*)', re.M)
seen, errors = {}, []
for f, code in parts:
    for m in DECL.finditer(code):
        name = m.group(1)
        if name in seen and seen[name] != f:
            errors.append(f'최상위 이름 겹침: {name} ({seen[name]} / {f})')
        elif name in seen:
            errors.append(f'최상위 이름 겹침: {name} ({f} 안에서 두 번)')
        seen.setdefault(name, f)
js = '\n'.join(code for _, code in parts)
if RELEASE:
    if js.count('const RELEASE = false;') != 1: errors.append('data.js 의 RELEASE 줄을 찾지 못함')
    js = js.replace('const RELEASE = false;', 'const RELEASE = true;')

# ② 번들 문법 검사
node = shutil.which('node')
if node:
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as t:
        t.write(js); tmp = t.name
    r = subprocess.run([node, '--check', tmp], capture_output=True, text=True)
    pathlib.Path(tmp).unlink()
    if r.returncode != 0:
        errors.append('번들 문법 오류:\n' + (r.stderr or r.stdout).strip()[-1500:])
else:
    print('경고: node 가 없어 번들 문법 검사를 건너뜀', file=sys.stderr)

if errors:
    print('빌드 중단 — index.html 을 쓰지 않았습니다:', file=sys.stderr)
    for e in errors: print(' -', e, file=sys.stderr)
    sys.exit(1)
out = html.replace('/*CSS*/', css).replace('/*JS*/', '\n' + js + '\n')
dst = root / 'index.html'
if RELEASE:
    i = sys.argv.index('--release') + 1; dst = pathlib.Path(sys.argv[i]) if len(sys.argv) > i else root / 'release.html'
dst.write_text(out, encoding='utf-8')
if RELEASE and "url: ''" in js: print('참고: 캐시상점 상품의 스토브 주소(cosmetic.js COS_PACKS url)가 아직 비어 있음')
print(dst.name, len(out.encode('utf-8')), 'bytes')
