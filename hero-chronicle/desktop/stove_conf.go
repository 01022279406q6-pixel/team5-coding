//go:build stove

package main

import (
	"encoding/json"
	"net/url"
	"os"
	"strings"
)

// 스토브 연결 값 (desktop/stove.json → web/stove.json 으로 exe 에 들어감). 공개되는 상품 번호와 주소만 적는다.
// 앱 키는 저장소에 올리지 않고 exe 옆 stove_key.txt 에서 읽음
type stovePack struct {
	GameID string `json:"game_id"`
	URL    string `json:"url"`
}
type stoveConf struct {
	Env    string               `json:"env"`
	GameID string               `json:"game_id"`
	Packs  map[string]stovePack `json:"packs"`
}

func loadStoveConf() (c stoveConf) {
	b, _ := webFS.ReadFile("web/stove.json")
	json.Unmarshal(b, &c)
	return
}

// # 로 시작하는 줄은 설명. 첫 내용 줄이 앱 키
func readStoveKey(path string) string {
	b, _ := os.ReadFile(path)
	for _, l := range strings.Split(strings.TrimPrefix(string(b), "\ufeff"), "\n") {
		if l = strings.TrimSpace(l); l != "" && !strings.HasPrefix(l, "#") {
			return l
		}
	}
	return ""
}

type stoveOwn struct {
	id         string
	game, code uint32
}

// 가진 팩: DLC(5)이고 소유(1) 상태인 것만. 환불(2)은 빠짐
func (c stoveConf) owned(l []stoveOwn) []string {
	r := []string{}
	for _, k := range []string{"sup", "fx"} {
		for _, o := range l {
			if p := c.Packs[k]; p.GameID != "" && o.id == p.GameID && o.game == 5 && o.code == 1 {
				r = append(r, k)
				break
			}
		}
	}
	return r
}

// 상품 페이지 주소. 구매자용 상점 주소가 아니면(관리 화면 studio 등) 열지 않음
func (c stoveConf) store(id string) string {
	u, err := url.Parse(c.Packs[id].URL)
	if err != nil || u.Scheme != "https" || u.Hostname() != "store.onstove.com" {
		return ""
	}
	return u.String()
}
func (c stoveConf) shops() []string {
	r := []string{}
	for _, k := range []string{"sup", "fx"} {
		if c.store(k) != "" {
			r = append(r, k)
		}
	}
	return r
}
