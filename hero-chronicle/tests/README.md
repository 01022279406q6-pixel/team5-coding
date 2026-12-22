# 테스트

저장소 맨 위 폴더(hero-chronicle)에서 실행합니다. 먼저 `python3 build.py` 로 index.html 을 만들어 두세요.

## 데이터 검사 (브라우저 필요 없음)
```
node tests/check_data.js
```
- 파일 사이 최상위 이름(const/let/function/class) 겹침
- 퀘스트의 NPC · 목표(몬스터 · 아이템 · 맵) · 보상 아이템, 몬스터 드롭, 제작법, 상점 목록이 실제로 있는지
- 코드에 적힌 media 파일(효과음 · 배경음 · 초상화 · 아이콘 등)이 실제로 있는지

## 스모크 테스트 (Playwright)
```
python3 -m http.server 8765      # 다른 터미널에서 계속 켜 둠
node tests/smoke.js              # 다른 주소: node tests/smoke.js http://127.0.0.1:8781/index.html
```
새 게임 → 마을 → 하드 전환(맵 이름 하드 표시) → 노말 복귀 → 저장 → 새로고침 → 이어하기를 확인하고, 페이지 오류가 없는지 봅니다.

두 테스트 모두 문제가 없으면 마지막 줄에 `NO ERRORS` 가 나오고, 있으면 목록을 찍고 실패(exit 1)합니다.
