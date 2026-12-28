# 오딘 리메이크 요청서 (아트 OD1 · 사운드 OD1)와 첨부 그림 만들기
from PIL import Image
import re, json
R = 'docs/ref_OD1/'
src = open('src/mob_art.js').read()
def meta(k):
    m = re.search(r'"' + k + r'": \{"w": (\d+), "h": (\d+)', src); return int(m[1]), int(m[2])
def frame(k, d, i=0):
    w, h = meta(f'{k}_{d}'); im = Image.open(f'media/mobs/{k}_{d}.webp').convert('RGBA'); n = max(1, round(im.width / w)); i = min(i, n - 1); fw = im.width // n
    return im.crop((i * fw, 0, (i + 1) * fw, im.height))
def sheet(name, k, dirs, i=0, H=620):
    fs = [frame(k, d, i) for d in dirs]; hh = max(f.height for f in fs); o = Image.new('RGB', (640 * len(dirs), 720), (0, 0, 0))
    for j, f in enumerate(fs):
        s = min(H / hh, 600 / max(q.width for q in fs)); g = f.resize((int(f.width * s), int(f.height * s)), Image.LANCZOS); o.paste(g, (640 * j + (640 - g.width) // 2, 670 - g.height), g)
    o.save(R + name + '.png')
FB, SD = ('front', 'back'), ('left', 'right')
for n, k in (('odin1', 'odin1_idle'), ('odin2', 'odin2_idle'), ('sleipnir', 'sleipnir_idle')):
    sheet(n + '_fb', k, FB); sheet(n + '_side', k, SD)
for a, b in (('faces/odin_3', 'face_odin_3'), ('faces/odin_1', 'face_odin_1'), ('maps/as_root', 'map_as_root')):
    im = Image.open(f'media/{a}.webp').convert('RGBA'); o = Image.new('RGB', im.size, (0, 0, 0)); o.paste(im, (0, 0), im); o.save(R + b + '.png')

im = Image.open(R + 'face_odin_1.png').crop((255, 105, 393, 235)); im.resize((im.width * 5, im.height * 5), Image.LANCZOS).save(R + 'raven.png')   # 어깨 위 까마귀

GIF = '''형식: 움직이는 GIF 한 개, 가로 1280 × 세로 720(16:9, 640 × 360도 괜찮음), 약 3초(30프레임 안팎), 마지막 장면이 첫 장면으로 자연스럽게 이어지는 반복.
완전한 검정(#000000) 배경, 카메라 고정(줌 · 이동 · 흔들림 없음). {cells}
2.5D 아이소메트릭 게임 시점(조금 위에서 내려다봄), 채도 높고 선명한 판타지 반실사 일러스트, 어둡지만 형체가 또렷하게(검게 뭉개지지 않게), 빛은 왼쪽 위에서. 검정 배경과 섞이지 않게 몸 가장자리에 {rim} 테두리 빛(림라이트)을 넣음.
{size} 칸끼리 겹치지 않게, 화면 위치가 바뀌지 않게 제자리에서 움직임. {room} 이펙트는 몸과 무기에 바로 붙은 작은 빛만 넣고, 칸을 넘어가는 큰 궤적 · 떠 있는 연기 · 구름 · 불씨 없이. 글자 · 라벨 · 바닥 · 그림자 · 마법진 · 테두리 · 워터마크 없이 캐릭터만.'''
CELL = {'fb': '같은 캐릭터를 가로로 2칸 나란히: 왼쪽 칸 ① 전면(카메라 쪽, 화면 아래를 향함), 오른쪽 칸 ② 후면(등을 보임, 화면 위를 향함). 두 칸이 같은 동작을 동시에 움직임.',
        'side': '같은 캐릭터를 가로로 2칸 나란히: 왼쪽 칸 ① 얼굴과 몸이 완전히 화면 왼쪽을 향한 옆모습, 오른쪽 칸 ② 얼굴과 몸이 완전히 화면 오른쪽을 향한 옆모습. 비스듬한 3/4 각도가 아니라 정확한 옆모습. 두 칸이 같은 동작을 동시에 움직임.'}
KO = {'fb': '전면 · 후면', 'side': '측면 왼쪽 · 오른쪽'}
S_MAN = '몸은 칸 높이의 70%로 하고, 동작 내내 몸 크기를 똑같이 유지.'
ROOM = '긴 창 · 망토가 칸 밖으로 잘리지 않게 위아래와 양옆에 넉넉한 여유를 둠.'
HU = '후긴(생각의 까마귀): 사람만 한 거대한 큰까마귀 한 마리, 윤기 나는 칠흑색 깃털에 끝만 붉은 금빛, 핏빛으로 타는 붉은 눈, 칼날처럼 길고 날카로운 강철빛 부리와 붉게 물든 발톱, 목에 작은 금빛 룬 목걸이.'
MU = '무닌(기억의 까마귀): 사람만 한 거대한 큰까마귀 한 마리, 윤기 나는 짙은 남보라빛 검은 깃털에 끝만 은빛, 하얗게 빛나는 안개 낀 눈, 넓고 풍성한 날개와 긴 꼬리깃, 목에 작은 은빛 룬 목걸이. 날개 끝에서 어둠이 얇게 스며 나옴.'
SL = '슬레이프니르: 다리가 정확히 여덟 개(앞다리 넷 · 뒷다리 넷)인 거대한 전투마, 은빛이 도는 흰 털, 흰 갈기와 꼬리, 금빛 마구와 이마 장식, 발굽마다 하늘색 빛'
EIGHT = ' 첨부한 말 그림은 색 · 마구 · 그림체 참고용이고 다리 수가 잘못 그려져 있으니 따르지 말고, 앞다리 네 개와 뒷다리 네 개가 모두 따로 보이게 그림.'
O1 = '오딘(1페이즈, 베틀의 왕. 주신): 첨부한 그림과 같은 인물. 키 크고 위엄 있는 노인, 금빛 안대와 하늘색으로 빛나는 다른 눈, 길고 흰 수염, 금빛 관을 두른 넓은 챙의 짙은 청색 모자, 짙은 청색 망토와 금빛 갑옷, 금빛 날의 긴 창 궁니르.'
O2 = '오딘(2페이즈, 어둠을 삼킨 자): 첨부한 그림과 같은 얼굴과 체격의 노인이지만 태초의 어둠에 잠식된 모습. 모자는 없고 흰 머리와 수염이 헝클어져 날리며 끝이 잿빛으로 물듦, 안대가 없는 빈 눈구멍에서 검은 실이 눈물처럼 흘러내리고 다른 눈은 보랏빛으로 타오름, 금빛 갑옷은 검게 그을려 금이 갔고 그 틈에서 보랏빛이 새어 나옴, 찢어진 망토 끝이 검은 실로 풀려 나감, 양팔에 검은 핏줄 같은 문양이 뻗음, 손에는 검게 물들고 보랏빛 룬이 새겨진 온전한 긴 창 궁니르(날이 있는 창이며 지팡이가 아님).'
RID = O1 + ' 이 오딘이 말의 등에 타고 있으며 한 몸처럼 함께 움직임.\n[말] ' + SL + '.'
# 파일, 제목, 설명, 동작, 첨부, 림, 크기, 여유
M = [
 ('od_huginn_idle', '후긴 날기', HU, '제자리에서 힘차게 날갯짓하며 떠 있음. 날개를 완전히 폈다가 접는 동작이 부드럽게 이어지고 붉은 눈이 앞을 노려봄.', 'raven', '붉은 금빛'),
 ('od_huginn_atk', '후긴 쪼기', HU, '공격: 날개를 뒤로 크게 젖혔다가 몸을 앞으로 내밀며 부리로 날카롭게 두 번 찍고 발톱으로 할퀸 뒤 처음 자세로 돌아옴.', '@od_huginn_idle', '붉은 금빛'),
 ('od_muninn_idle', '무닌 날기', MU, '제자리에서 느리고 크게 날갯짓하며 떠 있음. 긴 꼬리깃이 물결치고 하얀 눈이 천천히 깜빡임.', 'raven', '은빛'),
 ('od_muninn_atk', '무닌 눈가림 날갯짓', MU, '공격: 두 날개로 몸을 감싸 웅크렸다가 날개를 앞으로 확 펼쳐 휘두르고, 날개 안쪽이 짧게 어둠으로 물든 뒤 처음 자세로 돌아옴.', '@od_muninn_idle', '은빛'),
 ('od_sleipnir_run', '슬레이프니르 돌진', SL + '. 등에 사람 없음.' + EIGHT, '고개를 낮추고 전속력으로 돌진하는 달리기를 제자리에서 반복. 여덟 다리가 물결처럼 차례로 움직이고 갈기와 꼬리가 뒤로 세차게 날림.', 'sleipnir', '옅은 금빛'),
 ('od_ride_run', '오딘 탑승 달리기', RID, '오딘이 한 손으로 고삐를 잡고 다른 손으로 궁니르를 옆에 비스듬히 든 채, 말이 제자리에서 힘차게 달리는 동작을 반복. 망토와 갈기가 뒤로 날림.', 'odin1+sleipnir', '옅은 금빛'),
 ('od_ride_thrust', '오딘 탑승 찌르기', RID, '공격: 말이 달리는 가운데 오딘이 궁니르를 어깨 뒤로 당겼다가 말이 향한 앞쪽으로 길고 빠르게 찌르고, 창을 거두어 처음 자세로 돌아옴.', '@od_ride_run', '옅은 금빛'),
 ('od_odin1_combo', '오딘 1페이즈 3연속 베기', O1, '공격: 두 손으로 궁니르를 잡고 오른쪽에서 왼쪽으로 베고, 왼쪽에서 오른쪽으로 되돌려 베고, 머리 위에서 아래로 힘껏 내려찍은 뒤 처음 자세로 돌아옴. 세 번의 베기가 또렷이 구분됨.', 'odin1', '옅은 금빛'),
 ('od_odin3_idle', '오딘 2페이즈 대기', O2, '대기: 발끝이 살짝 떠 있는 채로 검은 궁니르를 옆에 쥐고 낮게 숨을 몰아쉼. 망토 끝의 검은 실이 물속처럼 흔들리고 갑옷 틈의 보랏빛이 숨에 맞춰 밝아졌다 어두워짐.', 'odin2', '옅은 보랏빛'),
 ('od_odin3_sweep', '오딘 2페이즈 쓸어 베기', O2, '공격: 몸을 낮추며 궁니르를 뒤로 돌렸다가 앞쪽을 넓게 반원으로 쓸어 베고, 그대로 한 바퀴 돌아 뒤쪽까지 베어 낸 뒤 처음 자세로 돌아옴. 매우 빠르고 사나움.', '@od_odin3_idle', '옅은 보랏빛'),
 ('od_odin3_thrust', '오딘 2페이즈 검은 찌르기', O2, '공격: 한 발을 내디디며 궁니르를 몸이 향한 앞쪽으로 번개처럼 빠르게 세 번 연달아 찌르고 처음 자세로 돌아옴. 찌를 때마다 창끝에 짧은 보랏빛.', '@od_odin3_idle', '옅은 보랏빛'),
 ('od_odin3_cast', '오딘 2페이즈 흑마법', O2, '특수기: 궁니르를 두 손으로 세워 들고 고개를 젖히면 눈구멍의 검은 실이 창을 타고 올라가 창날이 새까맣게 물들고, 창끝을 아래로 내리찍은 뒤 처음 자세로 돌아옴.', '@od_odin3_idle', '옅은 보랏빛'),
]
n = 1263; rows = []; blocks = []
def add(fn, title, att, prompt, sec):
    global n
    rows.append(f'| {n} | {fn} | {title} |'); blocks.append((sec, f'### #{n} {fn} — {title}  📎 첨부: {att}\n```\n{prompt}\n```\n')); n += 1
SEC = {'od_huginn': 2, 'od_muninn': 2, 'od_sleipnir': 3, 'od_ride': 3, 'od_odin1': 3, 'od_odin3': 4}
for f, t, d, a, att, rim in M:
    bird, ride = 'inn_' in f, 'ride' in f or 'sleipnir' in f
    size = '날개를 활짝 폈을 때 칸 너비의 85%를 채우고, 동작 내내 몸 크기를 똑같이 유지.' if bird else ('말의 귀 끝부터 발굽까지(탄 사람이 있으면 머리까지) 칸 높이의 75%, 옆모습은 칸 너비의 80%로 하고, 동작 내내 크기를 똑같이 유지.' if ride else S_MAN)
    room = '날개 · 꼬리깃이 칸 밖으로 잘리지 않게 여유를 둠.' if bird else ROOM
    for v in ('fb', 'side'):
        if att.startswith('@'): A = f'새로 받은 `{att[1:]}_{v}` 의 한 장면'; same = '첨부한 그림과 똑같은 캐릭터(생김새 · 색 · 크기 그대로)로'
        else:
            A = ' · '.join('`raven.png`' if q == 'raven' else f'`{q}_{v}.png`' for q in att.split('+')); same = '첨부한 그림의 그림체에 맞추고, 생김새는 아래 설명대로'
            if v == 'side': A += f' · 새로 받은 `{f}_fb` 의 한 장면'
        if v == 'side' and att.startswith('@'): A += f' · 새로 받은 `{f}_fb` 의 한 장면'
        p = f'{same} 판타지 게임 보스전 캐릭터의 움직이는 GIF를 만들어 줘.\n[캐릭터] {d + (EIGHT if 'ride_run' in f else '')}\n[동작] {a}\n' + GIF.format(cells=CELL[v], rim=rim, size=size, room=room)
        add(f'{f}_{v}.gif', f'{t} ({KO[v]})', A, p, SEC['_'.join(f.split('_')[:2])])
NG = 5
add('map_od_gap.png', '긴눙가가프의 밑바닥 (2페이즈 배경) · 4096 × 2304', '`map_as_root.png`', '''첨부한 그림과 같은 시점 · 그림체로 판타지 액션 RPG 게임의 보스전 배경 그림을 그려 줘. 싸움터 바닥은 게임이 따로 그리므로, 이 그림은 바닥 뒤로 보이는 끝없는 공간이야.
[장소] 긴눙가가프의 밑바닥. 세계가 생기기 전부터 있던 태초의 빈틈. 끝을 알 수 없는 검푸른 심연, 아득히 아래에 소용돌이치는 옅은 보랏빛 안개, 왼쪽 가장자리는 니플헤임의 푸른 얼음 절벽, 오른쪽 가장자리는 무스펠의 붉은 불씨가 식어 가는 검은 바위 절벽. 위쪽 가장자리에는 부서져 떨어지는 거대한 황금 베틀의 조각과 끊어진 금빛 실이 멀리 떠 있음.
[배치] 그림 한가운데의 넓은 마름모 자리(가로 86%, 세로 76%, 꼭짓점이 위 · 아래 · 왼쪽 · 오른쪽)는 어둡고 잔잔한 빈 공간으로 비워 둠. 이 자리에는 섬 · 바위 · 다리 · 발판 · 밝은 빛을 넣지 않음. 볼거리는 모두 네 모서리와 가장자리에만 둠.
시점: 아이소메트릭 2 : 1, 위에서 비스듬히 내려다봄. 빛은 왼쪽 위에서.
색감: 검푸른 남색 · 짙은 보라 · 먹색이 중심, 가장자리에 얼음 하늘색과 식은 주황색을 조금. 새까맣게 뭉개지지 않고 깊이가 느껴지게.
형식: 가로 4096 × 세로 2304 한 장(최소 2688 × 1512), PNG. 채도 높고 선명한 판타지 반실사 일러스트.
사람 · 괴물 · 동물 · 글자 · 룬 글씨 · 라벨 · UI · 테두리 · 워터마크 · 서명 없이 배경만.''', NG)
add('tiles_od.png', '발판 12종 시트 · 2720 × 1530', '`map_as_root.png` (색감 · 시점)', '''2.5D 아이소메트릭 판타지 게임의 바닥 발판 12개를 한 장에 그려 줘. 첨부한 그림은 시점과 그림체 참고용이야.
모든 발판은 크기 · 각도 · 두께가 완전히 똑같음: 윗면이 가로 2 : 세로 1의 정확한 마름모(꼭짓점이 위 · 아래 · 왼쪽 · 오른쪽)인 평평한 돌판, 아래로 윗면 높이의 4분의 1쯤 되는 얇은 옆면. 서로 빈틈없이 이어 붙일 수 있게 윗면 가장자리는 곧은 직선이고, 튀어나온 장식이 없음. 윗면 바탕은 모두 같은 청회색 돌.
칸 순서(윗줄 왼쪽부터 오른쪽, 그다음 줄):
1. 보통 발판 — 은은한 결만 있는 매끈한 청회색 돌
2. 보통 발판 다른 무늬 — 1번과 같은 색, 결만 조금 다름
3. 금 간 발판 1단계 — 머리카락처럼 가는 회색 잔금 몇 줄
4. 금 간 발판 2단계 — 굵어진 틈에서 금빛이 새어 나옴
5. 금 간 발판 3단계 — 거의 부서진 돌, 넓은 틈에서 붉은빛이 강하게 타오름
6. 은빛 실 문양 — 가운데에 은빛으로 빛나는 실타래 매듭 문양
7. 금빛 창 문양 — 가운데에 금빛으로 빛나는 창 문양
8. 푸른 샘 문양 — 가운데에 하늘색으로 빛나는 물방울과 물결 문양
9. 검은 눈 문양 — 가운데에 보랏빛 테두리의 새까만 눈 문양
10. 검은 뿌리 문양 — 가운데에 보랏빛 테두리의 새까만 뿌리 문양
11. 검은 심장 문양 — 가운데에 보랏빛 테두리의 새까만 심장 문양
12. 흑마법에 물든 발판 — 윗면 전체가 검보라색으로 물들고 가는 보랏빛 핏줄이 퍼짐
형식: 가로 2720 × 세로 1530 한 장, PNG, 완전한 검정(#000000) 배경, 4개씩 3줄로 고르게 배치. 각 발판은 칸 너비의 80%, 서로 닿지 않게.
채도 높고 선명한 판타지 반실사 일러스트, 빛은 왼쪽 위에서. 글자 · 숫자 · 라벨 · 칸 선 · 바닥 그림자 · 연기 · 워터마크 없이 발판만.''', NG)
add('od_brand.png', '흑마법 장판 문양 (8×8) · 2048 × 2048', '없음', '''판타지 게임의 바닥에 깔릴 흑마법 장판 문양 하나를 그려 줘. 바로 위에서 수직으로 내려다본 완전히 평평한 그림(원근 · 기울기 없음).
[문양] 그림을 거의 꽉 채우는 정사각형 장판. 바깥은 네 변이 곧은 두 겹의 보랏빛 테두리, 그 안에 큰 원, 원 안에 세 갈래로 얽힌 북유럽 매듭 무늬와 가운데의 감긴 눈. 매듭은 검은 실을 꼬아 만든 듯하고 가장자리가 보라색(#9A3CFF)으로 타오름. 네 모서리에는 가시처럼 뻗은 검은 뿌리.
가운데 눈 둘레는 숫자가 올라갈 자리이므로 무늬를 단순하게 비워 둠.
형식: 정사각형 2048 × 2048 한 장, PNG, 완전한 검정(#000000) 배경, 좌우 대칭, 네 변에 3%씩 여유.
채도 높고 선명한 판타지 일러스트, 빛나는 선이 또렷하게. 글자 · 숫자 · 라벨 · 사람 · 연기 · 바닥 돌 · 워터마크 없이 문양만.''', NG)
add('face_odin_4.png', '오딘 (어둠을 삼킨 자) 초상화 · 1024 × 1024', '`face_odin_3.png`', '첨부한 그림과 같은 인물의 대화창 초상화를 그려 줘. 얼굴 골격 · 수염 모양은 첨부 그림 그대로, 모습만 아래 설명대로 바뀜.\n[인물] ' + O2.replace('첨부한 그림과 같은 얼굴과 체격의 노인이지만 ', '').replace(', 손에는 검게 물들고 보랏빛 룬이 새겨진 온전한 긴 창 궁니르(날이 있는 창이며 지팡이가 아님)', '') + ''' 머리와 어깨 둘레로 끊어진 검은 실이 몇 가닥 떠오름.
[표정] 모든 것을 내려놓은 듯한 차가운 분노, 입꼬리가 살짝 비틀림.
형식: 정사각형 1024 × 1024, PNG, 완전한 검정(#000000) 배경, 가슴 위 상반신, 몸을 살짝 비스듬히 하고 카메라를 봄.
채도 높고 선명한 판타지 반실사 일러스트, 어둡지만 이목구비가 또렷하게, 빛은 왼쪽 위에서, 머리와 어깨 가장자리에 옅은 보랏빛 테두리 빛. 글자 · 테두리 · 배경 장식 · 구름 덩어리 · 워터마크 없이 인물만.''', NG)
add('icons_od.png', '버프 · 디버프 아이콘 8개 · 2720 × 1360', '`face_odin_1.png` (그림체 맞추기)', '''판타지 RPG의 상태 아이콘 8개를 한 장에 그려 줘. 첨부한 그림은 그림체와 색감 참고용이야. 각 아이콘은 작게 줄여도 알아볼 수 있게 굵고 단순한 상징 하나만 크게.
칸 순서(윗줄 왼쪽부터 오른쪽, 그다음 아랫줄 왼쪽부터 오른쪽):
1. 주신의 위엄 — 금빛 왕관 아래 하늘색으로 빛나는 외눈, 뒤로 금빛 햇살
2. 어둠에 물든 위엄 — 1번과 같은 구도지만 왕관은 검게 그을리고 눈은 보랏빛, 뒤로 검은 실
3. 출혈 — 까마귀 발톱 자국 세 줄에서 흐르는 붉은 핏방울
4. 좁아진 시야 — 검은 깃털에 반쯤 가려진 하얀 눈
5. 꺾인 기운 — 가운데가 부러진 창 아래로 떨어지는 초록 물방울과 파란 물방울
6. 은빛 실의 보호 — 은빛 실로 짠 둥근 방패
7. 금빛 창의 힘 — 위로 솟은 금빛 창날과 불꽃
8. 검은 눈의 가속 — 보랏빛 소용돌이 가운데의 새까만 눈
형식: 가로 2720 × 세로 1360 한 장, PNG, 완전한 검정(#000000) 배경, 4개씩 2줄로 고르게 배치(한 칸 680 × 680, 상징은 칸의 75%, 서로 닿지 않게).
채도 높고 선명한 판타지 반실사 일러스트, 빛은 왼쪽 위에서, 테두리는 밝고 또렷하게. 글자 · 숫자 · 라벨 · 칸 선 · 네모 테두리 · 바닥 그림자 · 워터마크 없이 상징만.''', NG)
N = n - 1263
HEAD = {2: '★1 까마귀 둘 (8개)', 3: '★2 슬레이프니르 · 탑승 오딘 · 1페이즈 오딘 (8개)', 4: '★3 2페이즈 오딘 (8개)', 5: f'★4 배경 · 발판 · 문양 · 초상화 · 아이콘 ({N - 24}개)'}
doc = f'''# 영웅 연대기 — 아트 요청서 OD1 (오딘전 리메이크)

> 오딘전 리메이크의 그림입니다. 내용은 `docs/오딘_리메이크_기획안.md` 를 보시면 됩니다. 효과음은 `docs/사운드요청서_OD1.md`.
> 받아서 넣은 그림은 이 문서에서 지웁니다.
>
> **남은 그림: {N}개** — GIF 24 · 그림 {N - 24} (#1263~#{n - 1})

---

## 0. 쓰는 법

1. **코드 블록 하나 = 결과물 하나**입니다. 블록을 통째로 복사해 Gemini 에 붙여 넣기만 하면 되고, 고쳐 넣을 곳은 없습니다.
2. 블록 제목의 **📎 첨부** 를 함께 첨부하세요. `.png` 로 적힌 그림은 함께 드리는 `ref_OD1` 폴더에 있습니다. "새로 받은 …"은 앞 번호에서 만든 GIF의 한 장면을 캡처해 첨부하시면 됩니다.
3. 캐릭터마다 **전면 · 후면(`_fb`)을 먼저**, 그다음 측면(`_side`)을 만들어 주세요. 2페이즈 오딘은 **대기(#1279)를 가장 먼저** 만들어야 나머지 동작의 모습이 같아집니다.
4. 다시 만들 때: 옆모습이 비스듬한 정면으로 나왔을 때 · 창이나 날개가 칸 밖으로 잘렸을 때 · 동작 중에 몸 크기가 변할 때 · 슬레이프니르의 다리가 여덟 개가 아닐 때.
5. 파일 이름은 블록 제목의 이름 그대로 저장해 주세요.
6. 한 번에 다 주지 않으셔도 됩니다. **★ 묶음 하나가 모이면 그 묶음만 먼저** 넣을 수 있습니다. 게임은 지금 있는 그림으로 먼저 만들고 있겠습니다.

지금 그림을 그대로 쓰는 것: 1페이즈 오딘 대기 · 공격 · 창 던지기 · 실 짜기, 펜리르의 아가리, 1페이즈 맵, 1페이즈 초상화 2장. 장판 · 번개 · 폭발 · 창 되부르기 이펙트는 코드로 그립니다.

---

## 1. 남은 그림 목록 ({N}개)

| # | 파일 이름 | 내용 |
|---|---|---|
''' + '\n'.join(rows) + '\n'
for s in (2, 3, 4, 5): doc += f'\n---\n\n## {s}. {HEAD[s]}\n\n' + '\n'.join(b for q, b in blocks if q == s)
open('docs/아트요청서_OD1.md', 'w').write(doc)

SF = [
 ('tile_crack', '발판에 금이 감 (자주 들림, 작게)', 0.5, 'a thin stone slab cracking lightly underfoot, short dry crackle, subtle', 'stone crack short'),
 ('tile_fall', '발판이 무너져 떨어짐', 1.4, 'a stone floor tile shatters and its pieces tumble away into a deep endless abyss, fading echo', 'stone crumble fall'),
 ('brand_cast', '흑마법 장판이 새겨짐', 1.8, 'a dark magic seal burns itself into the stone floor, deep ominous whoosh with a low whispering hum and a heavy thud at the end', 'dark magic cast'),
 ('brand_tick', '흑마법 장판 마지막 5초 (1초에 한 번씩 재생)', 0.6, 'one single deep heartbeat mixed with a dark bell tick, ominous countdown pulse', 'heartbeat single'),
 ('brand_boom', '흑마법 장판 폭발 (8×8)', 2.5, 'a massive dark magic explosion, a short inward suction then a huge low blast, a wide stone floor collapsing into the void', 'dark explosion'),
 ('charge', '반정산: 궁니르에 기운이 모임 (반복 재생)', 8, 'divine energy steadily gathering into a golden spear, rising electric hum with deep choir-like resonance, tense, seamless loop', 'energy charge loop'),
 ('shield_break', '반정산 성공: 보호막이 깨짐', 1.5, 'a giant magical glass barrier shatters in one blow, bright crystal shards and a deep resonant release of power', 'magic shield break'),
 ('airburst', '궁니르가 허공에서 폭발', 2.5, 'a spear screams through the air then detonates in the sky with a gigantic golden thunder explosion, long rolling echo', 'thunder explosion'),
 ('recall', '던진 궁니르가 손으로 되돌아옴', 0.9, 'a heavy metal spear rips out of the stone ground, flies back spinning through the air and is caught with a firm metallic clang', 'spear whoosh metal'),
 ('hoof', '슬레이프니르 돌진', 1.6, 'a gigantic eight-legged warhorse charging past at full gallop, very fast thunderous hooves on stone with a short neigh', 'horse gallop fast'),
 ('huginn', '후긴 쪼기 (출혈)', 0.9, 'a giant raven gives a harsh aggressive caw and slashes with beak and talons, sharp tearing cut', 'raven attack'),
 ('muninn', '무닌 눈가림 날갯짓 (시야 좁아짐)', 1.4, 'huge feathered wings sweep forward with a deep whoosh, a hollow distant raven call, the sound becomes muffled and dark', 'large wings flap'),
 ('majesty', '「주신의 위엄」이 한 단계 내려감', 1.0, 'a golden royal aura cracks and loses one layer, a short low gong with a soft glass fracture', 'gong short crack'),
 ('thrust', '2페이즈 검은 찌르기 (자주 들림, 짧게)', 0.4, 'an extremely fast heavy spear thrust piercing the air, sharp whoosh with a dark metallic edge, very short', 'spear thrust whoosh'),
 ('awaken', '2페이즈 시작: 어둠을 삼킴', 3.5, 'an ancient god swallows primordial darkness, reversed whispers rush inward, a deep monstrous breath, then a heavy dark impact', 'dark transformation'),
 ('forbidden', '2페이즈 정산 시작: 금지된 일격', 3, 'a forbidden black magic strike being prepared, a low war horn drone, chains of dark energy tightening, rising dread, ends with a hard stop', 'ominous horn rise'),
 ('rune', '문양 발판을 밟음 (좋은 문양)', 0.7, 'a gentle magical rune activates underfoot, warm crystalline chime rising', 'magic chime short'),
 ('rune_dark', '검은 문양을 밟아 지움', 0.8, 'a dark rune sizzles and dissolves underfoot, hissing out with a short burned whisper', 'magic dispel hiss'),
]
s0 = 188; L = len(SF); from urllib.parse import quote
sec = lambda t: f'{t:g}초'
snd = f'''# 영웅 연대기 — 사운드 요청서 OD1 (오딘전 리메이크)

> 오딘전 리메이크의 효과음입니다. **배경음악은 지금 곡(1페이즈 · 2페이즈)을 그대로 쓰므로 새로 만들 곡이 없습니다.** 받아서 넣은 소리는 이 문서에서 지웁니다.
>
> **남은 소리: {L}개** — 효과음 {L} (S{s0}~S{s0 + L - 1})

---

## 0. 쓰는 법

- **효과음(ElevenLabs Sound Effects)**: 영어 프롬프트를 그대로 붙여 넣고 길이를 맞춥니다. 아래 Pixabay 검색 링크에서 비슷한 소리를 골라 받아도 됩니다.
- S193 하나는 **반복 재생**용입니다. ElevenLabs 에서 만들 때 Looping 을 켜 주세요.
- 파일 이름은 제목의 이름 그대로 저장해 주세요.
- 까마귀 울음 · 번개 · 베틀 소리처럼 지금 게임에 있는 소리는 그대로 씁니다.

---

## 1. 남은 소리 목록

| 번호 | 파일 이름 | 쓰는 곳 | 길이 |
|---|---|---|---|
''' + '\n'.join(f'| S{s0 + i} | sfx_od_{f}.mp3 | {u} | {sec(t)} |' for i, (f, u, t, p, q) in enumerate(SF)) + f'\n\n---\n\n## 2. 효과음 ({L}개)\n\n'
for i, (f, u, t, p, q) in enumerate(SF):
    snd += f'### S{s0 + i} sfx_od_{f}.mp3 — {u} · {sec(t)}\n```\n{p}, epic fantasy game sound effect, no music, {t:g} seconds\n```\nPixabay 검색: https://pixabay.com/sound-effects/search/{quote(q)}/\n\n'
open('docs/사운드요청서_OD1.md', 'w').write(snd)
print(N, L, [r[:40] for r in rows if 'odin3_idle_fb' in r], [i + s0 for i, x in enumerate(SF) if x[0] == 'charge'])
