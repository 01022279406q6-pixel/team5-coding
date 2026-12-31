//go:build stove

package main

import (
	"os"
	"path/filepath"
	"testing"
)

// 스토브 판: 같은 폴더만 봄 · 하나라도 없거나 버전이 다르면 안 켜짐 · 저장 폴더에 아무것도 적지 않음 · 처음 만든 폴더와 상관없이 옮겨도 됨
func TestLocateData(t *testing.T) {
	r := t.TempDir()
	save := filepath.Join(r, "save")
	put := func(dir string, bad string) {
		for _, l := range lines(wantData()) {
			v := l[1]
			if l[0] == bad {
				v = "x"
			}
			mk(t, filepath.Join(r, dir, l[0]), v)
		}
	}
	put("설치 [1]", "")
	if d, _ := locateData(filepath.Join(r, "설치 [1]"), save); d == nil || d.open("media/bgm/zz_test.mp3") == nil {
		t.Fatal("같은 폴더")
	}
	os.MkdirAll(filepath.Join(r, "옆"), 0o755)
	if d, _ := locateData(filepath.Join(r, "옆"), save); d != nil {
		t.Fatal("옆 폴더를 뒤짐")
	}
	for i, l := range lines(wantData()) {
		n := []string{"a", "b", "c"}[i]
		put(n, l[0])
		if d, _ := locateData(filepath.Join(r, n), save); d != nil {
			t.Fatal("버전 다름", l[0])
		}
		put(n+"2", "")
		os.Remove(filepath.Join(r, n+"2", l[0]))
		if d, _ := locateData(filepath.Join(r, n+"2"), save); d != nil {
			t.Fatal("빠짐", l[0])
		}
	}
	if _, err := os.Stat(save); err == nil {
		t.Fatal("저장 폴더에 적음")
	}
}
