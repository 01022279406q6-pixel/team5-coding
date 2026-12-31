//go:build stove

package main

import (
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestStoveConf(t *testing.T) {
	c := stoveConf{GameID: "MAIN", Packs: map[string]stovePack{"sup": {"D1", "https://store.onstove.com/ko/games/1"}, "fx": {"D2", "https://evil.example/onstove.com"}}}
	for _, v := range []struct {
		l []stoveOwn
		w []string
	}{
		{nil, []string{}},
		{[]stoveOwn{{"MAIN", 3, 1}}, []string{}},
		{[]stoveOwn{{"MAIN", 3, 1}, {" D2", 5, 1}, {"D1", 5, 1}}, []string{"sup", "fx"}},
		{[]stoveOwn{{"D1", 5, 2}, {"D2", 5, 1}}, []string{"fx"}}, // 환불한 팩은 빠짐
		{[]stoveOwn{{"D1", 3, 1}, {"", 5, 1}}, []string{}},       // 본편 코드 · 빈 번호는 팩이 아님
	} {
		if g := c.owned(v.l); !reflect.DeepEqual(g, v.w) {
			t.Fatal(v.l, g)
		}
	}
	if g := (stoveConf{Packs: map[string]stovePack{"sup": {}}}).owned([]stoveOwn{{"", 5, 1}}); len(g) != 0 {
		t.Fatal("번호가 비었는데 열림")
	}
	if c.store("fx") != "" || c.store("없음") != "" || !reflect.DeepEqual(c.shops(), []string{"sup"}) {
		t.Fatal("주소 검사")
	}
	if (stoveConf{Packs: map[string]stovePack{"sup": {"D1", "https://studio.onstove.com/ko/a"}}}).store("sup") != "" {
		t.Fatal("관리 화면 주소가 열림")
	}
	if h := launcherHelp(stoveFail{87, 3, " IPC Connect Failed\nFunctions: x"}); !strings.HasSuffix(h, "[STOVE 87 / 3] IPC Connect Failed") || !strings.Contains(h, "연결하지 못했습니다") || !strings.HasSuffix(launcherHelp(stoveFail{}), "[STOVE 0 / 0]") {
		t.Fatal(h)
	}
	p := filepath.Join(t.TempDir(), "k.txt")
	os.WriteFile(p, []byte("\ufeff# 설명\r\n\r\n  abc-123 \r\n"), 0o644)
	if readStoveKey(p) != "abc-123" || readStoveKey(p+"x") != "" {
		t.Fatal("앱 키 읽기")
	}
}
