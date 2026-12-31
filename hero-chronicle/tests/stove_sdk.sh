#!/usr/bin/env bash
# 스토브 SDK 연결을 가짜 DLL 로 시험 (clang · lld-link · wine 필요). 진짜 런처와 결제는 스토브 스튜디오에서만 확인할 수 있음
set -euo pipefail
cd "$(dirname "$0")/../desktop"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
clang --target=x86_64-pc-windows-msvc -O1 -fno-builtin -fshort-wchar -mno-stack-arg-probe -c testdata/fake_stove.c -o "$T/f.obj"
lld-link /dll /noentry /nodefaultlib /out:"$T/BaseSDK.dll" "$T/f.obj"
# OwnershipSDK 는 BaseSDK 로 넘기기만 함 (상태를 함께 쓰도록)
echo "int d;" | clang --target=x86_64-pc-windows-msvc -x c -c - -o "$T/d.obj"
lld-link /dll /noentry /nodefaultlib "$T/d.obj" /out:"$T/OwnershipSDK.dll" $(for f in OwnershipInitialize OwnershipUnInitialize OwnershipList; do echo "/export:StoveAPI_$f=BaseSDK.StoveAPI_$f"; done)
mkdir -p "$T/src/web"; cp ./*.go go.mod go.sum "$T/src/"; echo x > "$T/src/web/index.html"; cp stove.json "$T/src/web/"; echo "a.dat 1" > "$T/src/web/data_version.txt"
(cd "$T/src"; GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go test -tags stove -c -o "$T/t.exe" .)
W="env -i HOME=$HOME PATH=$PATH WINEPREFIX=${STOVE_WINE:-$HOME/.wp} WINEDEBUG=-all"
cd "$T"; for m in MAIN OTHER; do timeout 60 $W STOVE_FAKE="Z:$T" STOVE_MAIN=$m wine t.exe -test.run TestSDK -test.v; done
