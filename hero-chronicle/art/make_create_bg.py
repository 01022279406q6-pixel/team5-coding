"""캐릭터 생성 창 배경 (#1292): art/maps/src_create_bg.webp → media/create_bg.webp. 구석 표식 자리는 바로 옆 땅 그림으로 메움(다른 그림들과 같은 방식)"""
from PIL import Image, ImageDraw, ImageFilter
im = Image.open('art/maps/src_create_bg.webp').convert('RGB'); x, y, r, dx, dy = 1917, 1041, 50, -118, 34
m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse((x - r, y - r, x + r, y + r), fill=255); m = m.filter(ImageFilter.GaussianBlur(7))
im.paste(im.transform(im.size, Image.AFFINE, (1, 0, dx, 0, 1, dy)), (0, 0), m)
im.resize((1920, 1080), Image.LANCZOS).save('media/create_bg.webp', quality=86, method=6)
