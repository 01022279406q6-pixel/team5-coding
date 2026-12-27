package main

import (
	"embed"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"path"
	"time"
)

// web/ = index.html + data_version.txt + media/ (데이터 파일을 만든 뒤에 새로 생기거나 바뀐 그림 · 소리만)
//
//go:embed all:web
var webFS embed.FS

var mimes = map[string]string{".html": "text/html; charset=utf-8", ".webp": "image/webp", ".mp3": "audio/mpeg", ".png": "image/png", ".ogg": "audio/ogg", ".json": "application/json", ".webm": "video/webm", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".gif": "image/gif"}

// 주소(포트)가 바뀌면 저장 위치도 바뀌므로 늘 같은 포트를 먼저 씀
var ports = []int{47821, 47822, 47823, 47824, 47825}

// 이미 영웅 연대기가 그 포트에서 돌고 있는지
func ours(port int) bool {
	c := http.Client{Timeout: 700 * time.Millisecond}
	r, err := c.Get(fmt.Sprintf("http://127.0.0.1:%d/hc-ping", port))
	if err != nil {
		return false
	}
	r.Body.Close()
	return r.Header.Get("X-HeroChronicle") == "1"
}

// 비어 있는 첫 포트에서 게임을 띄움. 이미 영웅 연대기가 떠 있으면 running=true
func serve(data *dataPack) (url string, running bool, err error) {
	var ln net.Listener
	port := 0
	for _, p := range ports {
		l, e := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", p))
		if e == nil {
			ln, port = l, p
			break
		}
		if ours(p) {
			return "", true, nil
		}
	}
	if ln == nil {
		return "", false, fmt.Errorf("no port")
	}
	sub, _ := fs.Sub(webFS, "web")
	files := http.FileServer(http.FS(sub))
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-HeroChronicle", "1")
		p := r.URL.Path
		m, known := mimes[path.Ext(p)]
		if p == "/" || p == "/index.html" {
			w.Header().Set("Cache-Control", "no-store")
			r.URL.Path = "/"
		} else if _, err := fs.Stat(sub, p[1:]); err != nil {
			f := data.open(p[1:])
			if f == nil {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			if known {
				w.Header().Set("Content-Type", m)
			}
			http.ServeContent(w, r, p, time.Time{}, f)
			return
		}
		if known && r.URL.Path != "/" {
			w.Header().Set("Content-Type", m)
		} else if r.URL.Path == "/" {
			w.Header().Set("Content-Type", mimes[".html"])
		}
		files.ServeHTTP(w, r)
	})
	go http.Serve(ln, mux)
	return fmt.Sprintf("http://127.0.0.1:%d/?app=win", port), false, nil
}
