//go:build stove

package main

import (
	"path/filepath"
	"strings"
)

// 스토브 판: 데이터는 exe 와 같은 폴더의 두 파일만 읽는다. 다른 폴더를 뒤지거나 위치를 기억하지 않음.
// 필요한 버전은 web/data_version.txt 에 「파일 이름 버전」으로 한 줄씩 (버전 = 내용의 해시. build_stove.sh 가 적음)
func locateData(exeDir, _ string) (*dataPack, string) {
	all := &dataPack{files: map[string]entry{}}
	for _, w := range lines(wantData()) {
		d, err := openPack(filepath.Join(exeDir, w[0]))
		if err != nil {
			return nil, ""
		}
		if d.ver != w[1] {
			d.f.Close()
			return nil, d.ver
		}
		for k, e := range d.files {
			all.files[k] = e
		}
	}
	return all, ""
}

func dataMsg(string) string {
	return "게임 파일이 빠졌거나 이 버전과 맞지 않습니다.\n스토브에서 게임을 지우고 다시 설치해 주세요. 저장된 모험은 지워지지 않습니다.\n\nSome game files are missing or do not match this version. Please reinstall the game from STOVE. Your saves will not be deleted."
}

func lines(s string) (r [][2]string) {
	for _, l := range strings.Split(s, "\n") {
		if w := strings.Fields(l); len(w) == 2 {
			r = append(r, [2]string{w[0], w[1]})
		}
	}
	return
}
