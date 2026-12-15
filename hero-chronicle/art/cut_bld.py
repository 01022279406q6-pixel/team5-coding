from PIL import Image
import numpy as np, cv2
im = np.array(Image.open('1.webp').convert('RGB')).astype(np.int32)
boxes = {'b_chief': (60, 120, 700, 590), 'b_shop': (880, 120, 1500, 570), 'b_smith': (440, 540, 1090, 1030), 'b_hall': (1270, 440, 1925, 1030)}
for k, (x0, y0, x1, y1) in boxes.items():
    c = im[y0:y1, x0:x1]; mx = c.max(axis=2)
    dark = (mx < (48 if k == 'b_hall' else 34)).astype(np.uint8)
    h, w = dark.shape
    ff = dark.copy(); mask = np.zeros((h + 2, w + 2), np.uint8)
    bg = np.zeros_like(dark)
    # flood from every border dark pixel
    num, lab = cv2.connectedComponents(dark, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    for b in border: bg[lab == b] = 1
    # remove text labels: keep only largest non-bg component (plus smoke attached)
    fg = (1 - bg).astype(np.uint8)
    n2, lab2, st, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    keep = np.zeros_like(fg)
    for i in range(1, n2):
        if i == big or (k != 'b_hall' and st[i, cv2.CC_STAT_AREA] > 4000): keep[lab2 == i] = 1
    alpha = keep.astype(np.float32)
    # soft edge: ramp alpha by brightness near the edge
    edge = cv2.dilate(keep, np.ones((5, 5), np.uint8)) - cv2.erode(keep, np.ones((5, 5), np.uint8))
    ramp = np.clip((mx - 12) / 50.0, 0, 1)
    alpha = np.where(edge > 0, np.minimum(alpha, ramp) if False else ramp * keep + 0, alpha)
    # smoke: grey low-sat pixels -> alpha from luminance
    sat = c.max(axis=2) - c.min(axis=2)
    smoke = (sat < 14) & (mx < 150) & (keep > 0)
    ys = np.arange(h)[:, None] * np.ones((1, w))
    lim = {'b_chief': 0.1, 'b_smith': 0.12}.get(k, 0)
    smoke = smoke & (mx < 120)
    alpha = np.where(smoke & (ys < h * lim), 0, alpha)
    rgb = c.astype(np.float32)
    a = np.clip(alpha, 0, 1)
    un = np.where(a[..., None] > 0.05, np.clip(rgb / np.maximum(a[..., None], 0.35), 0, 255), rgb)
    out = np.dstack([un, a * 255]).astype(np.uint8)
    ys_, xs_ = np.where(a > 0.05)
    out = out[ys_.min():ys_.max() + 1, xs_.min():xs_.max() + 1]
    Image.fromarray(out, 'RGBA').save(k + '.png')
    print(k, out.shape, 'offset', x0 + xs_.min(), y0 + ys_.min())
