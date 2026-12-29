#!/usr/bin/env bash
# Windows 실행 파일 zip 만들기 — 한 번에 전달할 수 있는 파일이 400MB 라서 게임(exe)과 그림 · 소리(dat)를 나눈다
#   ./build_exe.sh        → downloads/HeroChronicle-windows.zip (exe + 읽어주세요). 데이터를 만든 뒤 새로 생긴 그림 · 소리는 exe 에 담김
#   ./build_exe.sh data   → 데이터도 새로 만듦: downloads/HeroChronicle-data.zip (exe 에 담긴 새 그림이 너무 많아졌을 때만. 사용자가 다시 받아야 함)
#   ./build_exe.sh release → downloads/HeroChronicle-release.zip (정식 출시용: 제작자 모드 · 제작자 퀘스트 · 테스터 쿠폰 없음)
# 필요: Go 1.22+ · go-winres (go install github.com/tc-hib/go-winres@latest)
set -euo pipefail
cd "$(dirname "$0")"
python3 ../build.py
VER=$(grep -o "GAME_VERSION = '[^']*'" ../src/data.js | cut -d"'" -f2)
mkdir -p web dist ../downloads
if [ "${1:-}" = data ]; then python3 pack_media.py data "$VER"; fi
python3 pack_media.py exe
if [ "${1:-}" = release ]; then python3 ../build.py --release "$PWD/web/index.html"; OUT=HeroChronicle-release.zip; else cp ../index.html web/index.html; OUT=HeroChronicle-windows.zip; fi
WINRES=${WINRES:-$(command -v go-winres || echo "$(go env GOPATH)/bin/go-winres")}
N=${VER#v}; [[ $N =~ ^[0-9]+\.[0-9]+$ ]] && N=$N.0
sed -i -E "s/\"(file_version|product_version)\": \"[0-9.]+\"/\"\1\": \"$N.0\"/; s/\"version\": \"[0-9.]+\"/\"version\": \"$N.0\"/; s/\"(ProductVersion|FileVersion)\": \"[^\"]*\"/\"\1\": \"${VER#v}\"/" winres/winres.json
"$WINRES" make --arch amd64
go test ./...   # 데이터 찾기 · 내보내기
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o dist/HeroChronicle.exe .
sed "s/{VER}/$VER/g; s/{DATA}/$(cat web/data_version.txt)/g" README_KO.txt | sed 's/$/\r/' > "dist/읽어주세요.txt"
sed 's/$/\r/' THIRD_PARTY.txt > "dist/오픈소스_고지.txt"
# 파이썬 zipfile: 한글 파일 이름에 UTF-8 표시를 붙여 윈도우 탐색기에서도 안 깨짐
pack() { rm -f "../downloads/$1"; python3 -c "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED,compresslevel=9); [z.write('dist/'+n,n) for n in sys.argv[2:]]; z.close()" "../downloads/$1" "${@:2}"; }
pack "$OUT" HeroChronicle.exe 읽어주세요.txt 오픈소스_고지.txt
if [ "${1:-}" = data ]; then pack HeroChronicle-data.zip HeroChronicle.dat 읽어주세요.txt; fi
ls -l dist/HeroChronicle.exe ../downloads/*.zip
