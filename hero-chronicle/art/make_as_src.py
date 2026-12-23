# v0.59 아스가르드 맵 원본: Gemini 1344×756 → ×2 (2688×1512) src_as_*.webp, 오른쪽 아래 ✦ 워터마크 지움
import sys, os, numpy as np, cv2
from PIL import Image
U = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
for k in ['nest', 'field', 'watch', 'drill', 'yard', 'hall', 'thor', 'stairs', 'loom', 'root']:
    f = os.path.join(U, 'Gemini_Generated_Image_aeb592cdd2a8c6f7.png' if k == 'nest' else f'map_as_{k}.png')
    im = Image.open(f).convert('RGB')
    if im.size != (2688, 1512): im = im.resize((2688, 1512), Image.LANCZOS)
    a = np.array(im); H, W = a.shape[:2]
    y0, x0 = int(H * 0.88), int(W * 0.93); sub = a[y0:, x0:]
    g = cv2.cvtColor(sub, cv2.COLOR_RGB2GRAY); m = ((g > 200) & (sub.max(axis=2) - sub.min(axis=2) < 40)).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((9, 9), np.uint8))
    a[y0:, x0:] = cv2.inpaint(np.ascontiguousarray(sub), m, 9, cv2.INPAINT_TELEA)
    Image.fromarray(a).save(os.path.join(OUT, f'src_as_{k}.webp'), quality=88, method=6)
    g = Image.fromarray(a).resize((1600, 900)); import PIL.ImageDraw as D; d = D.Draw(g)
    for x in range(0, 1600, 100): d.line([(x, 0), (x, 900)], fill=(255, 0, 0) if x % 500 == 0 else (0, 255, 255), width=1); d.text((x + 2, 2), str(x), fill=(255, 255, 0))
    for y in range(0, 900, 100): d.line([(0, y), (1600, y)], fill=(255, 0, 0) if y % 500 == 0 else (0, 255, 255), width=1); d.text((2, y + 2), str(y), fill=(255, 255, 0))
    g.save(f'/tmp/claude-0/s/728023362000/scratchpad/grid_{k}.jpg', quality=85)
print('ok')
