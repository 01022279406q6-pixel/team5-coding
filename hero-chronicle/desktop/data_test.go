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
