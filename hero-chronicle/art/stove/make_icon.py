# 게임 아이콘 만들기: docs/ref_A1/app_icon_hc.png (#1406) → 스토브 · exe · 창 아이콘
# 큰 크기는 원화의 검은 바탕을 투명하게 잘라 쓰고, 64px 이하는 HC 가 읽히게 단순하게 다시 그린다
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

src = Image.open('docs/ref_A1/app_icon_hc.png').convert('RGB')
W = src.width
hi = np.asarray(src).max(axis=2)
bg = Image.fromarray(((hi < 14) * 255).astype('uint8')).copy()
for c in ((0, 0), (W - 1, 0), (0, W - 1), (W - 1, W - 1)):  # 가장자리에서 이어진 검정만 바탕
    if bg.getpixel(c) == 255: ImageDraw.floodfill(bg, c, 128)
solid = Image.fromarray(((np.asarray(bg) != 128) * 255).astype('uint8'))
solid = solid.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
im = src.convert('RGBA'); im.putalpha(solid)
x0, y0, x1, y1 = solid.point(lambda v: 255 * (v > 100)).getbbox()
side = max(x1 - x0, y1 - y0) + 12; cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
im = im.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side))

def big(n):
    a = np.asarray(im).astype('float32') / 255; a[..., :3] *= a[..., 3:]  # 가장자리에 검은 테가 생기지 않게
    ch = [Image.fromarray(a[..., i], 'F').resize((n, n), Image.LANCZOS) for i in range(4)]
    b = np.clip(np.stack([np.asarray(c) for c in ch], 2), 0, 1); b[..., :3] = np.where(b[..., 3:] > 0, b[..., :3] / np.maximum(b[..., 3:], 1e-4), 0)
    return Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype('uint8'), 'RGBA')

def small(n):  # n px 격자에 맞춰 그린 뒤 줄임
    k = 16; N = n * k; c = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(c)
    u = lambda v: int(round(v * k))
    f = {16: 1, 32: 2, 48: 3, 64: 4}[n]  # 테두리 굵기
    d.rounded_rectangle((0, 0, N - 1, N - 1), u(n * .2), fill=(58, 34, 14, 255))
    m = Image.new('L', (N, N)); ImageDraw.Draw(m).rounded_rectangle((u(f * .4), u(f * .4), N - 1 - u(f * .4), N - 1 - u(f * .4)), u(n * .18), fill=255)
    g = np.linspace(0, 1, N)[:, None, None]
    grad = lambda a, b: Image.fromarray(np.broadcast_to((np.array(a) * (1 - g) + np.array(b) * g), (N, N, 3)).astype('uint8').copy())
    c.paste(grad((236, 196, 108), (150, 102, 40)), (0, 0), m)
    m2 = Image.new('L', (N, N)); ImageDraw.Draw(m2).rounded_rectangle((u(f), u(f), N - 1 - u(f), N - 1 - u(f)), u(n * .14), fill=255)
    c.paste(grad((176, 84, 18), (104, 40, 8)), (0, 0), m2)
    # 글자: 획을 픽셀 줄에 맞춘 H · C
    H = {16: ((2, 4, 7, 12), 2, 1.5), 32: ((4, 8, 15, 24), 3.5, 3), 48: ((6, 12, 22, 36), 5, 4), 64: ((8, 16, 29, 48), 6.5, 5.5)}[n]
    (lx, ty, rx, by), s, bar = H; L = Image.new('L', (N, N)); q = ImageDraw.Draw(L)
    mid = (ty + by) / 2
    q.rectangle((u(lx), u(ty), u(lx + s) - 1, u(by) - 1), fill=255); q.rectangle((u(rx - s), u(ty), u(rx) - 1, u(by) - 1), fill=255)
    q.rectangle((u(lx), u(mid - bar / 2), u(rx) - 1, u(mid + bar / 2) - 1), fill=255)
    a, b = n - rx, n - lx; r = (b - a) * .46
    q.rounded_rectangle((u(a), u(ty), u(b) - 1, u(by) - 1), u(r), fill=255)
    q.rounded_rectangle((u(a + s), u(ty + bar), u(b - s * .9) - 1, u(by - bar) - 1), u(max(r - s, .6)), fill=0)
    gap = (by - ty) * .15; q.rectangle((u(a + s + .2), u(mid - gap), u(b), u(mid + gap) - 1), fill=0)
    o = L.filter(ImageFilter.MaxFilter(2 * int(k * (n / 48 if n > 16 else .5)) + 1))
    c.paste((44, 18, 6, 255), (0, 0), o); c.paste(grad((255, 255, 255), (226, 214, 190)), (0, 0), L)
    return c.resize((n, n), Image.BOX)

out = lambda i, p: i.save(p, optimize=True)
out(big(256), 'art/stove/stove_icon_256.png'); out(big(256), 'desktop/winres/icon.png')
for n in (48, 32, 16): out(small(n), f'desktop/winres/icon{n}.png')
out(big(192), 'media/ui/app_icon_192.png'); out(small(64), 'media/ui/app_icon_64.png'); out(small(32), 'media/ui/app_icon_32.png')
import io, struct  # 스토브 「상품 실행 아이콘」 칸에 올릴 ico (256 · 64 · 48 · 32 · 16)
parts = []
for i in (big(256), small(64), small(48), small(32), small(16)):
    b = io.BytesIO(); i.save(b, 'PNG', optimize=True); parts.append((i.width, b.getvalue()))
pos = 6 + 16 * len(parts); head = struct.pack('<3H', 0, 1, len(parts))
for n, b in parts: head += struct.pack('<4B2H2I', n % 256, n % 256, 0, 0, 1, 32, len(b), pos); pos += len(b)
open('art/stove/stove_icon.ico', 'wb').write(head + b''.join(b for _, b in parts))
