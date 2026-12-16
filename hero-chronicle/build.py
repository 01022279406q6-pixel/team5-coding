#!/usr/bin/env python3
"""src/ 의 CSS·JS 를 한 파일(index.html)로 합친다. Vercel 은 index.html 을 그대로 내보낸다."""
import pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
html = (src / 'index.template.html').read_text(encoding='utf-8')
css = (src / 'style.css').read_text(encoding='utf-8')
js = '\n'.join((src / f).read_text(encoding='utf-8') for f in ['assets.js', 'maps_art.js', 'hero_art.js', 'fx_art.js', 'mob_art.js', 'data.js', 'maps.js', 'game.js', 'render.js', 'ui.js'])
out = html.replace('/*CSS*/', css).replace('/*JS*/', '\n' + js + '\n')
(root / 'index.html').write_text(out, encoding='utf-8')
print('index.html', len(out.encode('utf-8')), 'bytes')
