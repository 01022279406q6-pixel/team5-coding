//go:build stove

package main

import (
	"encoding/json"
	"fmt"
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
			if p := c.Packs[k]; p.GameID != "" && strings.TrimSpace(o.id) == p.GameID && o.game == 5 && o.code == 1 {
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

type stoveFail struct {
	code, ext uint32 // code 0 = 90초 동안 대답이 없음
	msg       string
}

// 런처를 확인하지 못했을 때의 안내. 번호는 스토브 SDK 의 결과 코드
func launcherHelp(f stoveFail) string {
	ko, en := "스토브 클라이언트에서 이 게임을 확인하지 못했습니다.\n스토브에 로그인한 다음, 스토브에서 게임을 실행해 주세요.", "The STOVE client could not confirm this game. Please sign in to STOVE and start the game from there."
	switch f.code {
	case 84:
		ko, en = "이 게임은 스토브를 통해 실행해야 합니다.\n잠시 뒤 저절로 켜지지 않으면, 스토브에 로그인한 다음 스토브에서 게임을 실행해 주세요.", "Please start this game through STOVE. If it does not start by itself shortly, sign in to STOVE and start it from there."
	case 87, 88, 89:
		ko, en = "스토브 클라이언트와 연결하지 못했습니다.\n스토브를 완전히 종료했다가 다시 켜고 로그인한 다음, 스토브에서 게임을 실행해 주세요.", "Could not connect to the STOVE client. Please fully close STOVE, open it again, sign in, and start the game from there."
	case 22, 23, 24, 25, 26, 250:
		ko, en = "네트워크 연결이 원활하지 않습니다.\n네트워크 상태를 확인하고 다시 실행해 주세요.", "The network connection is unstable. Please check it and try again."
	}
	first, _, _ := strings.Cut(strings.TrimSpace(f.msg), "\n") // 둘째 줄부터는 SDK 안쪽 함수 이름
	m := []rune(strings.TrimSpace(first))
	if len(m) > 200 {
		m = m[:200]
	}
	return strings.TrimSpace(fmt.Sprintf("%s\n\n%s\n\n[STOVE %d / %d] %s", ko, en, f.code, f.ext, string(m)))
}
