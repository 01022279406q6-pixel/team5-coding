# 영웅 연대기 (가칭)

2.5D 아이소메트릭 액션 RPG · 싱글 · 밝은 판타지. 현재 **서막 + 1막 「알프헤임」 프로토타입 (v0.8, 서막~1막 전 맵 + 용사 남/여 외형·걷기·뛰기 사용자 그림 적용, 우클릭 이동)** · 스토리: 북유럽 신화 타임루프 「노른의 실타래」.

- 웹: https://hero-chronicle.vercel.app
- Windows: `downloads/HeroChronicle-windows.zip` (웹 타이틀 화면에서도 내려받기 가능)
- 기획서: [docs/기획서.md](docs/기획서.md)
- 아트 요청서: [맵](docs/아트요청서.md) · [캐릭터·아이콘 4X](docs/아트요청서_4X.md) · [사운드 4X1R](docs/사운드요청서_4X1R.md) · [4막 아트 5X](docs/아트요청서_5X.md) · [4막 사운드 2X](docs/사운드요청서_2X.md)

## 구조
- `src/` — 게임 소스 (data · maps · game · render · ui, style, 템플릿)
- `media/` — 타이틀 그림·배경음악, `media/maps/` 맵 그림·1막 건물. 웹은 그대로, exe 는 안에 넣어 씀
- `art/cut_hero.py` — 용사 시트(`art/hero/src_*.webp`) → 방향별 스프라이트 `media/hero/` + `src/hero_art.js` (pip: rembg[cpu]), `art/cut_hero_move.py` — 걷기·뛰기 시트 → 같은 곳에 추가
- `art/make_maps.py` — 맵 그림(`art/maps/src_*.webp`) → 충돌·포탈·스폰(`src/maps_art.js`) + `media/maps/`
- `docs/아트요청서.md` — 서막~1막 맵 그림 요청서 (해상도·배치)
- `art/` — 원본 아트 · 잘라낸 스프라이트 · `make_assets.py` (아트 → `src/assets.js`)
- `build.py` — `src/` 를 한 파일 `index.html` 로 합침 (Vercel 이 그대로 서비스)
- `desktop/build_exe.sh` — `index.html` 을 넣은 Windows exe + zip 생성 (Go + WebView2)
- `art/fx/make_fx.py` — pixelfx 이펙트(MIT, github.com/patch-gg/pixelfx)를 `media/fx/` 시트 + `src/fx_art.js` 로 굽기 (`python3 art/fx/make_fx.py <pixelfx 체크아웃>`)
- `art/cut_mobs.py` — 받은 몬스터·보스·NPC 그림(`art/mobs/src`, `art/npc/src`)을 배경 지우고 방향별로 잘라 `media/mobs/` + `src/mob_art.js` 로 만들기 (`python3 art/cut_mobs.py [종류...]`)
- `art/cut_faces.py` — NPC 대화 초상화(`art/npc/src/face_*.webp`)의 배경·워터마크를 지워 `media/faces/` 로 저장

## 사용한 외부 자료
- 이펙트: [pixelfx](https://github.com/patch-gg/pixelfx) © 2026 Patch, Hugo Duprez — MIT. 고지: `media/fx/LICENSE-pixelfx.txt`
