#!/usr/bin/env python3
"""exe 와 데이터 나누기 (한 번에 전달할 수 있는 파일이 400MB 라서)
  python3 pack_media.py data v0.87   media/ 전체를 dist/HeroChronicle.dat 로 묶고 data_manifest.json(파일별 sha1)을 새로 씀
  python3 pack_media.py exe          data_manifest.json 과 다른(새로 생기거나 바뀐) 파일만 web/media 에 넣어 exe 에 담음
  python3 pack_media.py stove <폴더>   스토브용: media/ 전체를 <폴더>/HeroChronicle.dat(그림) · HeroChronicle-sound.dat(소리 · 영상)로 새로 묶고 「이름 버전」을 출력.
                                       버전은 내용의 해시라, 그림 · 소리가 그대로면 파일도 똑같이 나옴. data_manifest.json · web/ 은 건드리지 않음
mobs · hero 그림은 화면에 나오는 크기보다 크게 저장돼 있어 넣을 때만 다시 압축함. 원본 media/ 는 그대로. 결과는 .packcache 에 둠."""
import hashlib, io, json, os, shutil, sys, zipfile
from multiprocessing import Pool
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); CACHE = os.path.join(HERE, '.packcache'); Q, AQ = 76, 85
MAN = os.path.join(HERE, 'data_manifest.json'); DAT = os.path.join(HERE, 'dist', 'HeroChronicle.dat')

def sha(rel): return rel, hashlib.sha1(open(os.path.join(ROOT, rel), 'rb').read()).hexdigest()

def small(rel):
    """넣을 내용"""
    b = open(os.path.join(ROOT, rel), 'rb').read()
    if not (rel.startswith(('media/mobs/', 'media/hero/')) and rel.endswith('.webp')): return rel, b
    c = os.path.join(CACHE, hashlib.sha1(b).hexdigest() + f'_{Q}_{AQ}')
    if os.path.exists(c): return rel, open(c, 'rb').read()
    im = Image.open(io.BytesIO(b)); o = b
    if not getattr(im, 'is_animated', False) and b'VP8L' not in b[:64]:
        t = io.BytesIO(); im.convert('RGBA' if 'A' in im.getbands() else 'RGB').save(t, 'WEBP', quality=Q, alpha_quality=AQ, method=5)
        if t.tell() < len(b) * .95: o = t.getvalue()
    with open(c + f'.{os.getpid()}', 'wb') as w: w.write(o)
    os.replace(c + f'.{os.getpid()}', c); return rel, o

if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True); os.makedirs(os.path.dirname(DAT), exist_ok=True)
    fs = sorted(os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/') for d, _, n in os.walk(os.path.join(ROOT, 'media')) for f in n)
    if sys.argv[1] == 'stove':
        P = {'HeroChronicle.dat': [], 'HeroChronicle-sound.dat': []}
        with Pool(4) as p:
            for rel, o in p.imap(small, fs, chunksize=4): P['HeroChronicle-sound.dat' if rel.endswith(('.mp3', '.ogg', '.webm', '.mp4')) else 'HeroChronicle.dat'].append((rel, o))
        for name, L in P.items():
            v = hashlib.sha256(''.join(f'{r} {hashlib.sha256(o).hexdigest()}\n' for r, o in L).encode()).hexdigest()[:16]
            with zipfile.ZipFile(os.path.join(sys.argv[2], name), 'w', zipfile.ZIP_STORED) as z:
                z.comment = f'HeroChronicle data {v}'.encode()
                for rel, o in L: z.writestr(zipfile.ZipInfo(rel, (2026, 1, 1, 0, 0, 0)), o)
            print(name, v)
        sys.exit()
    with Pool(4) as p:
        H = dict(p.imap(sha, fs, chunksize=32))
        if sys.argv[1] == 'data':
            tot = 0
            with zipfile.ZipFile(DAT, 'w', zipfile.ZIP_STORED) as z:
                z.comment = f'HeroChronicle data {sys.argv[2]}'.encode()
                for rel, o in p.imap(small, fs, chunksize=4): z.writestr(zipfile.ZipInfo(rel, (2026, 1, 1, 0, 0, 0)), o); tot += len(o)
            json.dump({'version': sys.argv[2], 'files': H}, open(MAN, 'w'), indent=0); print(f'데이터 {sys.argv[2]}: {len(fs)}개 {tot / 2**20:.1f} MiB')
        else:
            man = json.load(open(MAN)); new = [f for f in fs if man['files'].get(f) != H[f]]; web = os.path.join(HERE, 'web'); tot = 0
            shutil.rmtree(os.path.join(web, 'media'), ignore_errors=True); os.makedirs(web, exist_ok=True)
            for rel, o in p.imap(small, new):
                d = os.path.join(web, rel); os.makedirs(os.path.dirname(d), exist_ok=True); open(d, 'wb').write(o); tot += len(o)
            open(os.path.join(web, 'data_version.txt'), 'w').write(man['version'])
            print(f"exe 에 담은 새 그림 · 소리 {len(new)}개 {tot / 2**20:.1f} MiB (데이터 {man['version']} 와 함께 씀)")
