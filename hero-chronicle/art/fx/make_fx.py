# pixelfx 이펙트를 게임용 스프라이트 시트로 굽는 스크립트 (v0.9)
#   python3 art/fx/make_fx.py <pixelfx 체크아웃 경로>
# pixelfx: https://github.com/patch-gg/pixelfx (MIT) — 고정 커밋 PIXELFX_REV 로 렌더
# 결과: media/fx/<key>.webp (프레임 격자) + src/fx_art.js (FX_ART 메타)
import json, os, subprocess, sys
from PIL import Image

PIXELFX_REV = '5294518ce7c72e48b6100a744596e0acf57f2826'
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
PX = os.path.abspath(sys.argv[1])
GOLD = ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"]
VOLT = ["#0a0f2e", "#172a78", "#2550d0", "#3f8cff", "#7cc8ff", "#c8f0ff", "#ffffff"]
SHADOW = ["#0f0a18", "#2c1a4a", "#432468", "#5e3290", "#8048b8", "#a970e0", "#e0c8ff"]
BLOOD = ["#14040a", "#3a0a14", "#6a101c", "#a01824", "#d42a30", "#ff5a50", "#ff9a8a"]
LIGHT = 0.3
# key: (pixelfx id, opts, fps, cut 초)
FX = {
  'slash':     ('melee/sword-slash', {}, 30, 0.55),
  'slash_gold':('melee/sword-slash', {'palette': GOLD}, 30, 0.55),
  'slash_mob': ('melee/sword-slash', {'palette': BLOOD}, 30, 0.45),
  'spin':      ('melee/spin-slash', {}, 30, 0.65),
  'hit':       ('impacts/hit-spark', {}, 30, 0.45),
  'crit':      ('impacts/crit-hit', {}, 30, 0.7),
  'zap':       ('impacts/hit-spark', {'palette': VOLT}, 30, 0.45),
  'poof':      ('spawn/poof', {}, 20, 1.2),
  'poof_dark': ('spawn/poof', {'palette': SHADOW}, 20, 1.0),
  'boom':      ('explosions/small-explosion', {}, 20, 1.8),
  'quake':     ('impacts/ground-slam', {}, 20, 1.7),
  'heal':      ('holy/heal-aoe', {}, 20, 2.2),
  'buff':      ('arcane/mana-burst', {}, 20, 1.4),
  'levelup':   ('ui/level-up', {}, 20, 2.6),
}
os.makedirs(os.path.join(ROOT, 'media/fx'), exist_ok=True)
meta = {}
for key, (fid, opts, fps, cut) in FX.items():
  out = os.path.join('/tmp', 'pxfx_' + key)
  cmd = ['node', 'tools/render.mjs', fid, '--no-actor', '--sheet', '--fps', str(fps), '--out', out]
  opts = dict({'light': LIGHT}, **opts)  # 밝은 맵 위에서 빛 번짐이 탁해지지 않게 빛 세기를 낮춤
  cmd += ['--opts', json.dumps(opts)]
  subprocess.run(cmd, cwd=PX, check=True, capture_output=True)
  name = fid.split('/')[1]; d = os.path.join(out, fid)
  J = json.load(open(os.path.join(d, name + '.json'))); sheet = Image.open(os.path.join(d, name + '.png')).convert('RGBA')
  pm = J['meta']['pixelfx']; fw, fh = pm['frameSize']; n = min(pm['frames'], int(cut * fps) + 1)
  frames = [sheet.crop((f['frame']['x'], f['frame']['y'], f['frame']['x'] + fw, f['frame']['y'] + fh)) for f in J['frames'][:n]]
  # 모든 프레임을 합친 영역만 남김 (빈 테두리 잘라 용량 줄이기)
  bb = None
  for im in frames:
    b = im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
    if b: bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
  x0, y0, x1, y1 = bb; w, h = x1 - x0, y1 - y0
  cols = max(1, min(n, 2048 // w)); rows = (n + cols - 1) // cols
  outim = Image.new('RGBA', (cols * w, rows * h))
  for i, im in enumerate(frames): outim.paste(im.crop(bb), ((i % cols) * w, (i // cols) * h))
  dst = os.path.join(ROOT, 'media/fx', key + '.webp'); outim.save(dst, 'WEBP', lossless=True, quality=100, method=6)
  meta[key] = {'w': w, 'h': h, 'n': n, 'cols': cols, 'fps': fps, 'px': pm['pivot'][0] - x0, 'py': pm['pivot'][1] - y0}
  print(key, fid, n, 'frames', w, 'x', h, os.path.getsize(dst) // 1024, 'KB')
open(os.path.join(ROOT, 'src/fx_art.js'), 'w').write(
  '// art/fx/make_fx.py 가 만듦 — pixelfx (MIT, github.com/patch-gg/pixelfx) 이펙트를 구운 시트\n'
  'const FX_ART = ' + json.dumps(meta) + ';\n')
