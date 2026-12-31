#!/usr/bin/env bash
# 스토브용 완성본 만들기 → hero-chronicle/dist-stove/ (이 폴더를 통째로 올림)
#   ./build_stove.sh          폴더를 새로 만듦
#   ./build_stove.sh verify   한 번 더 만들어 지금 dist-stove 와 내용이 똑같은지 비교 (폴더는 바꾸지 않음)
# 출시용 판(제작자 모드 없음) · 데이터는 exe 옆에서만 읽음 · 자체 업데이트 없음 · 저장은 지금까지의 exe 와 같은 곳
# 임시 폴더에서 만들고 끝까지 성공했을 때만 바꾸므로, 기존 배포(build_exe.sh)의 web/ · dist/ · winres 는 건드리지 않음
# 필요: build_exe.sh 와 같음 (Go · go-winres · python3 + Pillow · node)
set -euo pipefail
cd "$(dirname "$0")"
OUT="$PWD/../dist-stove"; NEW="$OUT.new"; T=$(mktemp -d); trap 'rm -rf "$T" "$NEW"' EXIT
VER=$(grep -o "GAME_VERSION = '[^']*'" ../src/data.js | cut -d"'" -f2); N=${VER#v}; [[ $N =~ ^[0-9]+\.[0-9]+$ ]] && N=$N.0
rm -rf "$NEW"; mkdir -p "$NEW" "$T/web"
cp ./*.go go.mod go.sum "$T/"; cp -r winres "$T/"
python3 ../build.py --release "$T/web/index.html"
# 스토브 SDK: stove.json 에 본편 게임 ID 가 있으면 DLL 두 개와 앱 키 파일을 함께 넣음 (비어 있으면 SDK 없는 판)
CFG=${STOVE_CFG:-stove.json}; cp "$CFG" "$T/web/stove.json"
if [ -n "$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["game_id"])' "$CFG")" ]; then
  Z="$PWD/stove_sdk/StovePCSDK_Studio_Cpp_3.4.2.zip"; SUM=03d3dfb051619dc94973b8f6302e0e4dea5b1e46c35ce07299fedfc05f08ed9d
  mkdir -p stove_sdk
  [ -f "$Z" ] || curl -fsSL -o "$Z" "https://static-resource.onstove.com/live/application_no/STATIC/developer-center/PC/${Z##*/}"
  echo "$SUM  $Z" | sha256sum -c - >/dev/null
  unzip -qjo "$Z" dll/x64/BaseSDK.dll dll/x64/OwnershipSDK.dll -d "$NEW"
  if [ -f stove_key.txt ]; then cp stove_key.txt "$NEW/"; else sed 's/$/\r/' stove_key_empty.txt > "$NEW/stove_key.txt"; echo "주의: stove_key.txt 가 비어 있음 — 올리기 전에 앱 키를 적어야 게임이 켜짐" >&2; fi
fi
python3 pack_media.py stove "$NEW" | tee "$T/web/data_version.txt"
# 자체 업데이트 · 바깥 주소 검사: 스토브 상품 페이지와 WebView2 설치 안내 말고는 바깥으로 나가는 주소가 없어야 함
BAD=$( { grep -ohE "https?://[A-Za-z0-9.-]+" "$T/web/index.html" "$T"/{main,data,server,edition_stove,webview_stove,stove_conf,stove_sdk}.go "$T/web/stove.json" || true; } | sort -u | grep -vE '^http://(127\.0\.0\.1|www\.w3\.org)$|^https://([a-z0-9-]+\.)*onstove\.com$|^https://go\.microsoft\.com$' || true)
[ -z "$BAD" ] || { echo "빌드 중단 — 허락하지 않은 바깥 주소: $BAD" >&2; exit 1; }
grep -q "const RELEASE = true;" "$T/web/index.html" || { echo "빌드 중단 — 출시용 판이 아님" >&2; exit 1; }
sed -i -E "s/\"(file_version|product_version)\": \"[0-9.]+\"/\"\1\": \"$N.0\"/; s/\"version\": \"[0-9.]+\"/\"version\": \"$N.0\"/; s/\"(ProductVersion|FileVersion)\": \"[^\"]*\"/\"\1\": \"${VER#v}\"/" "$T/winres/winres.json"
WINRES=${WINRES:-$(command -v go-winres || echo "$(go env GOPATH)/bin/go-winres")}
(cd "$T"; "$WINRES" make --arch amd64; go test -tags stove ./...
 GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -tags stove -buildvcs=false -trimpath -ldflags "-H windowsgui -s -w" -o "$NEW/HeroChronicle.exe" .)
sed 's/$/\r/' THIRD_PARTY.txt > "$NEW/THIRD_PARTY.txt"
if [ "${1:-}" = verify ]; then
  diff <(cd "$OUT"; sha256sum *) <(cd "$NEW"; sha256sum *) && echo "똑같음: 다시 만들어도 같은 폴더"; exit
fi
rm -rf "$OUT"; mv "$NEW" "$OUT"
echo "dist-stove $VER"; (cd "$OUT"; ls -l; sha256sum *)
