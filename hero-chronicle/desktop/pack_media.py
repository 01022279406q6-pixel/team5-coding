#!/usr/bin/env python3
"""exe 에 넣을 그림만 다시 압축 (전달 한도 400MB). desktop/web/media 의 mobs · hero 만 고치고 원본 media/ 는 그대로 둔다.
이 두 폴더는 화면에 나오는 크기보다 크게 저장돼 있어 눈에 띄는 차이가 없다. 같은 그림은 .packcache 에서 바로 꺼내 쓴다."""
import glob, hashlib, io, os
from multiprocessing import Pool
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HERE, '.packcache'); Q, AQ = 76, 85

def one(f):
    b = open(f, 'rb').read(); c = os.path.join(CACHE, hashlib.sha1(b).hexdigest() + f'_{Q}_{AQ}')
    if os.path.exists(c): o = open(c, 'rb').read()
    else:
        im = Image.open(io.BytesIO(b)); o = b
        if not getattr(im, 'is_animated', False) and b'VP8L' not in b[:64]:
            t = io.BytesIO(); im.convert('RGBA' if 'A' in im.getbands() else 'RGB').save(t, 'WEBP', quality=Q, alpha_quality=AQ, method=5)
            if t.tell() < len(b) * .95: o = t.getvalue()
        with open(c + f'.{os.getpid()}', 'wb') as w: w.write(o)
        os.replace(c + f'.{os.getpid()}', c)
    if o is not b and len(o) < len(b):
        with open(f, 'wb') as w: w.write(o)
    return len(b), min(len(o), len(b))

if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    fs = [f for d in ('mobs', 'hero') for f in glob.glob(os.path.join(HERE, 'web/media', d, '*.webp'))]
    with Pool(4) as p: r = p.map(one, fs, chunksize=4)
    print(f'그림 {len(fs)}장 {sum(a for a, _ in r) >> 20} → {sum(b for _, b in r) >> 20} MiB')
