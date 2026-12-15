# 타이틀 원화(src_title.webp)에서 버튼/리본 위에 구워진 글자를 지우고 media/title_bg.webp 로 저장
import cv2, numpy as np
im = cv2.imread('art/src_title.webp')
mask = np.zeros(im.shape[:2], np.uint8)
def textmask(x0,y0,x1,y1,thr=28):
    roi = im[y0:y1, x0:x1]
    g = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY).astype(np.int16)
    bg = cv2.medianBlur(cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY), 31).astype(np.int16)
    m = (np.abs(g-bg) > thr).astype(np.uint8)*255
    m = cv2.dilate(m, np.ones((5,5),np.uint8), iterations=2)
    mask[y0:y1, x0:x1] |= m
textmask(755,515,1240,560)      # 리본 부제 + 버전
textmask(795,680,1150,728,18)   # 이름칸 placeholder + 커서
textmask(885,775,1112,824)      # 새로운 모험 시작
textmask(922,868,1085,935)      # 이어하기 / Lv
textmask(855,1070,1145,1108)    # 다운로드 줄
textmask(725,1003,1275,1068,22) # 조작 안내 2줄 (v0.8: 조작이 바뀌어 HTML 글자로 다시 씀)
out = cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA)
# 이름칸 내부는 어두운 단색 판이므로 바깥 줄무늬를 남기고 평균색으로 채운 뒤 약한 노이즈
x0,y0,x1,y1 = 790,684,1188,726
ref = np.concatenate([im[y0:y0+3,x0:x1].reshape(-1,3), im[y1-3:y1,x0:x1].reshape(-1,3)])
col = np.median(ref,axis=0)
rng = np.random.default_rng(1)
patch = np.clip(col + rng.normal(0,3,(y1-y0,x1-x0,3)),0,255).astype(np.uint8)
out[y0:y1,x0:x1] = cv2.GaussianBlur(patch,(3,3),0)

cv2.imwrite('media/title_bg.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 88])
