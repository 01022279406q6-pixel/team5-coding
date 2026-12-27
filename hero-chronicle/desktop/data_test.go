package main

import (
	"archive/zip"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"testing"
)

func mk(t *testing.T, p, ver string) {
	os.MkdirAll(filepath.Dir(p), 0o755)
	f, _ := os.Create(p)
	z := zip.NewWriter(f)
	z.SetComment(dataMark + ver)
	w, _ := z.CreateHeader(&zip.FileHeader{Name: "media/bgm/zz_test.mp3", Method: zip.Store})
	w.Write([]byte("0123456789"))
	z.Close()
	f.Close()
}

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

func TestServe(t *testing.T) {
	r := t.TempDir()
	mk(t, filepath.Join(r, dataName), "v0.87")
	d, _ := findData(r, r, "v0.87")
	if _, _, err := serve(d); err != nil {
		t.Fatal(err)
	}
	get := func(p, rng string) (int, string, string) {
		q, _ := http.NewRequest("GET", "http://127.0.0.1:47821"+p, nil)
		if rng != "" {
			q.Header.Set("Range", rng)
		}
		s, err := http.DefaultTransport.RoundTrip(q)
		if err != nil {
			t.Fatal(err)
		}
		defer s.Body.Close()
		b, _ := io.ReadAll(s.Body)
		return s.StatusCode, s.Header.Get("Content-Type"), string(b)
	}
	if c, m, b := get("/media/bgm/zz_test.mp3", ""); c != 200 || m != "audio/mpeg" || b != "0123456789" {
		t.Fatal(c, m, b)
	}
	if c, _, b := get("/media/bgm/zz_test.mp3", "bytes=3-5"); c != 206 || b != "345" {
		t.Fatal(c, b)
	}
	if c, _, _ := get("/media/none.webp", ""); c != 204 {
		t.Fatal(c)
	}
	if c, m, b := get("/?app=win", ""); c != 200 || m != mimes[".html"] || len(b) < 1000000 {
		t.Fatal(c, m, len(b))
	}
}
