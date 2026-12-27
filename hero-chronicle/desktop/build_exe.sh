#!/usr/bin/env bash
# Windows 실행 파일(HeroChronicle.exe) + zip 만들기 — python3 ../build.py 로 index.html 을 만든 뒤 실행
# 필요: Go 1.22+ · go-winres (go install github.com/tc-hib/go-winres@latest)
set -euo pipefail
cd "$(dirname "$0")"
python3 ../build.py
VER=$(grep -o "GAME_VERSION = '[^']*'" ../src/data.js | cut -d"'" -f2)
mkdir -p web dist
rm -rf web/media; cp ../index.html web/index.html; cp -r ../media web/media
python3 pack_media.py   # 전달 한도(400MB) 때문에 exe 에 넣는 그림만 다시 압축
WINRES=${WINRES:-$(command -v go-winres || echo "$(go env GOPATH)/bin/go-winres")}
N=${VER#v}; [[ $N =~ ^[0-9]+\.[0-9]+$ ]] && N=$N.0
sed -i -E "s/\"(file_version|product_version)\": \"[0-9.]+\"/\"\1\": \"$N.0\"/; s/\"version\": \"[0-9.]+\"/\"version\": \"$N.0\"/; s/\"(ProductVersion|FileVersion)\": \"[^\"]*\"/\"\1\": \"${VER#v}\"/" winres/winres.json
"$WINRES" make --arch amd64
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o dist/HeroChronicle.exe .
cp README_KO.txt "dist/읽어주세요.txt"
sed -i "s/{VER}/$VER/g" "dist/읽어주세요.txt"
mkdir -p ../downloads; rm -f ../downloads/HeroChronicle-windows.zip
# 파이썬 zipfile: 한글 파일 이름에 UTF-8 표시를 붙여 윈도우 탐색기에서도 안 깨짐
python3 -c "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED,compresslevel=9); [z.write('dist/'+n,n) for n in sys.argv[2:]]; z.close()" ../downloads/HeroChronicle-windows.zip HeroChronicle.exe 읽어주세요.txt
ls -l dist/HeroChronicle.exe ../downloads/HeroChronicle-windows.zip
