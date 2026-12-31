//go:build !stove

package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestFindData(t *testing.T) {
	for _, c := range []struct{ name, exe, dat string }{
		{"같은 폴더", "게임", "게임"}, {"옆 폴더", "HeroChronicle-v0.87 [1]", "데이터 v0.87"}, {"옆 폴더의 안쪽", "a", "b/c"}, {"안쪽 폴더", "a", "a/b"}, {"위 폴더", "a/b", "a"},
	} {
		r := t.TempDir()
		os.MkdirAll(filepath.Join(r, c.exe), 0o755)
		mk(t, filepath.Join(r, c.dat, dataName), "v0.87")
		d, _ := findData(filepath.Join(r, c.exe), filepath.Join(r, "save"), "v0.87")
		if d == nil {
			t.Fatal(c.name)
		}
		d.f.Close()
		// 다음 버전의 exe 를 멀리 떨어진 폴더에서 켜도 지난번 위치로 찾음
		if d, _ = findData(filepath.Join(r, "x/y/z/새 버전"), filepath.Join(r, "save"), "v0.87"); d == nil {
			t.Fatal(c.name + " 기억")
		}
		d.f.Close()
		if d, found := findData(filepath.Join(r, c.exe), filepath.Join(r, "save"), "v0.99"); d != nil || found != "v0.87" {
			t.Fatal(c.name + " 버전")
		}
	}
	r := filepath.Join(t.TempDir(), "a/b/c/d") // 앞 시험의 폴더가 옆 폴더로 잡히지 않게 깊이
	os.MkdirAll(r, 0o755)
	os.WriteFile(filepath.Join(r, dataName), []byte("깨진 파일"), 0o644)
	if d, found := findData(r, filepath.Join(r, "save"), "v0.87"); d != nil || found != "" {
		t.Fatal("없음 · 깨짐")
	}
}
