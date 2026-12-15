from PIL import Image
import numpy as np, cv2
img = cv2.cvtColor(np.array(Image.open('2.webp').convert('RGB')), cv2.COLOR_RGB2BGR)
R = {'n_chief': (568, 374, 634, 512), 'n_merchant': (1370, 368, 1436, 510), 'n_hero': (1112, 584, 1200, 738), 'n_smith': (668, 788, 764, 938), 'n_trainer': (1456, 886, 1522, 1014)}
full = np.zeros(img.shape[:2], np.uint8)
for k, (x0, y0, x1, y1) in R.items():
    m = np.zeros(img.shape[:2], np.uint8); bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, m, (x0, y0, x1 - x0, y1 - y0), bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
    fg = np.where((m == 1) | (m == 3), 1, 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); fg = (lab == big).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    full |= fg
    a = cv2.GaussianBlur(fg.astype(np.float32), (3, 3), 0)
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    out = np.dstack([rgb, (a * 255).astype(np.uint8)])[y0:y1, x0:x1]
    Image.fromarray(out, 'RGBA').save(k + '.png')
np.save('npcmask.npy', full)
