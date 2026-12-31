//go:build windows && stove

package main

import (
	"os"
	"path/filepath"
	"reflect"
	"testing"
	"time"

	webview2 "github.com/jchv/go-webview2"
)

type fakeView struct {
	webview2.WebView
	f map[string]any
}

func (v fakeView) Bind(n string, f any) error { v.f[n] = f; return nil }

// 윈도우(또는 wine)에서만: STOVE_FAKE = 가짜 DLL 이 든 폴더. tests/stove_sdk.sh 가 돌림
func TestSDK(t *testing.T) {
	d := os.Getenv("STOVE_FAKE")
	if d == "" {
		t.Skip("STOVE_FAKE 없음")
	}
	os.WriteFile(filepath.Join(d, "stove_key.txt"), []byte("# 설명\r\nkey-1\r\n"), 0o644)
	c := stoveConf{"LIVE", os.Getenv("STOVE_MAIN"), map[string]stovePack{"sup": {"D1", "https://store.onstove.com/ko/games/1"}, "fx": {"D2", ""}}}
	stv.conf = c
	ok := stoveBegin(d)
	if c.GameID != "MAIN" { // 런처를 거치지 않은 실행
		if ok {
			t.Fatal("런처가 다시 켜라고 했는데 시작함")
		}
		return
	}
	if !ok {
		t.Fatal("시작 못 함")
	}
	v := fakeView{f: map[string]any{}}
	platformBind(v)
	poll, shop := v.f["stovePoll"].(func(bool) stoveState), v.f["stoveShop"].(func(string))
	time.Sleep(600 * time.Millisecond)
	s := poll(false)
	if !s.Ready || !reflect.DeepEqual(s.Owned, []string{"fx"}) || !reflect.DeepEqual(s.Shops, []string{"sup"}) {
		t.Fatal(s)
	}
	if !reflect.DeepEqual(s.Notices, []stoveNotice{{"한 시간이 지났습니다", 7, false}, {"끝", 12, true}}) {
		t.Fatal(s.Notices)
	}
	shop("fx") // 주소 없음 → 아무 일 없음
	shop("sup")
	time.Sleep(200 * time.Millisecond)
	poll(true)
	time.Sleep(400 * time.Millisecond)
	if s = poll(false); !reflect.DeepEqual(s.Owned, []string{"sup", "fx"}) || len(s.Notices) != 0 {
		t.Fatal("산 뒤", s)
	}
	b := time.Now()
	platformStop()
	if time.Since(b) > time.Second {
		t.Fatal("늦게 끝남")
	}
}
