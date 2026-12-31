//go:build windows && stove

// 스토브 PC SDK 3.4.2 연결: 런처 확인 → 초기화 → 소유권 조회(DLC) · 과몰입 방지 · 게임시간선택제 알림.
// SDK DLL 의 C 함수(StoveAPI_*)를 바로 부른다. 구조체는 4바이트 정렬. SDK 호출과 콜백은 모두 loop 의 한 스레드에서 돈다.
// stove.json 의 game_id 가 비어 있으면 SDK 없이 그대로 시작한다 (DRM Maker 를 쓰는 판).
package main

import (
	"path/filepath"
	"runtime"
	"sync"
	"syscall"
	"time"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

type stoveNotice struct {
	Text string `json:"text"`
	Sec  int32  `json:"sec"`
	End  bool   `json:"end"` // 이용 시간이 끝남 → 저장하고 종료
}
type stoveState struct {
	Ready   bool          `json:"ready"` // 소유권을 한 번이라도 받아 옴
	Owned   []string      `json:"owned"`
	Shops   []string      `json:"shops"`
	Notices []stoveNotice `json:"notices"`
}

var stv struct {
	sync.Mutex
	conf    stoveConf
	ready   bool
	owned   []string
	notices []stoveNotice
	asked   time.Time
	jobs    chan string // "" = 소유권 다시 묻기, 그 밖 = 열 주소
	quit    chan struct{}
	done    chan struct{}
}

func wstr(p uintptr) string {
	if p == 0 {
		return ""
	}
	var b []uint16
	for i := uintptr(0); i < 4096; i++ {
		c := *(*uint16)(unsafe.Pointer(p + i*2))
		if c == 0 {
			break
		}
		b = append(b, c)
	}
	return syscall.UTF16ToString(b)
}
func u32(p uintptr) uint32  { return *(*uint32)(unsafe.Pointer(p)) }
func ptr(p uintptr) uintptr { return *(*uintptr)(unsafe.Pointer(p)) }
func w16(s string) *uint16 {
	p, _ := syscall.UTF16PtrFromString(s)
	return p
}

// SDK 가 쓰거나 나중에 읽는 메모리는 전역에 둔다 (Go 스택은 옮겨질 수 있음)
var (
	stvRes [72]byte
	stvPar [3]*uint16
	stvURL *uint16
)

// StoveAPIResult = sdk_name[32](64) · method(4) · result(4)
func cbCode(r uintptr) uint32 { return u32(r + 68) }

const (
	stOK         = iota
	stQuit       // 런처가 게임을 다시 켬 → 이 창은 끝냄
	stNoLauncher // 런처를 확인하지 못함
	stMissing    // DLL · 앱 키가 없음
)

func platformStart(exeDir string) bool {
	stv.conf = loadStoveConf()
	return stv.conf.GameID == "" || stoveBegin(exeDir)
}

func stoveBegin(exeDir string) bool {
	stv.owned = []string{}
	stv.jobs, stv.quit, stv.done = make(chan string, 8), make(chan struct{}), make(chan struct{})
	first := make(chan int, 1)
	go stoveLoop(exeDir, first)
	switch <-first {
	case stQuit:
		return false
	case stNoLauncher:
		msgBox("영웅 연대기", "스토브 런처에서 게임을 확인하지 못했습니다.\n잠시 뒤 게임이 저절로 켜지지 않으면, 스토브에 로그인한 다음 스토브에서 게임을 실행해 주세요.\n\nThe game could not be confirmed with the STOVE launcher. If it does not start by itself shortly, sign in to STOVE and start the game from there.")
		return false
	case stMissing:
		msgBox("영웅 연대기", "스토브에 연결하는 파일이 빠졌거나 열리지 않습니다.\n스토브에서 게임을 지우고 다시 설치해 주세요. 저장된 모험은 지워지지 않습니다.\n\n그래도 같으면 [Microsoft Visual C++ 재배포 가능 패키지(x64)]를 설치해 주세요.\n\nThe STOVE files are missing or could not be loaded. Please reinstall the game from STOVE, or install the Microsoft Visual C++ Redistributable (x64). Your saves will not be deleted.")
		return false
	}
	return true
}

func stoveLoop(dir string, first chan int) {
	runtime.LockOSThread()
	defer close(stv.done)
	key := readStoveKey(filepath.Join(dir, "stove_key.txt"))
	base, e1 := syscall.LoadDLL(filepath.Join(dir, "BaseSDK.dll"))
	if key == "" || e1 != nil {
		first <- stMissing
		return
	}
	own, e2 := syscall.LoadDLL(filepath.Join(dir, "OwnershipSDK.dll"))
	if e2 != nil {
		first <- stMissing
		return
	}
	proc := map[string]*syscall.Proc{}
	for _, n := range []string{"RestartAppIfNecessaryAsyncEx", "BaseInitializeEx", "BaseUnInitialize", "RunCallback", "OverImmersionNotification", "ShutdownNotification", "OpenExternalUrl", "OwnershipInitialize", "OwnershipUnInitialize", "OwnershipList"} {
		d := base
		if len(n) > 9 && n[:9] == "Ownership" {
			d = own
		}
		p, err := d.FindProc("StoveAPI_" + n)
		if err != nil {
			first <- stMissing
			return
		}
		proc[n] = p
	}
	call := func(n string, a ...uintptr) { proc[n].Call(a...) }
	rp := uintptr(unsafe.Pointer(&stvRes))
	said, gone, inited, ownOK := false, stOK, false, false
	say := func(v int) {
		if !said {
			said = true
			first <- v
		}
	}
	onOwn := syscall.NewCallback(func(r, list, n uintptr) uintptr {
		if cbCode(r) != 0 {
			return 0
		}
		var l []stoveOwn // { deleter, gameId, gameCode, ownershipCode, purchaseDate } = 32바이트
		for i := uintptr(0); i < uintptr(uint32(n)) && list != 0; i++ {
			p := list + i*32
			l = append(l, stoveOwn{wstr(ptr(p + 8)), u32(p + 16), u32(p + 20)})
		}
		stv.Lock()
		stv.owned, stv.ready = stv.conf.owned(l), true
		stv.Unlock()
		return 0
	})
	ask := func() {
		if ownOK {
			call("OwnershipList", onOwn, 0)
		}
	}
	note := func(n stoveNotice) {
		if n.Text != "" || n.End {
			stv.Lock()
			stv.notices = append(stv.notices, n)
			stv.Unlock()
		}
	}
	onOver := syscall.NewCallback(func(r, d uintptr) uintptr { // { deleter, message, elapsedHours, exposureSec }
		if cbCode(r) == 0 && d != 0 {
			note(stoveNotice{wstr(ptr(d + 8)), int32(u32(d + 20)), false})
		}
		return 0
	})
	onShut := syscall.NewCallback(func(r, d uintptr) uintptr { // { deleter, message, exposureSec, 남은 분 }
		if cbCode(r) == 0 && d != 0 {
			note(stoveNotice{wstr(ptr(d + 8)), int32(u32(d + 16)), int32(u32(d+20)) <= 0})
		}
		return 0
	})
	onInit := syscall.NewCallback(func(r uintptr) uintptr {
		if cbCode(r) == 0 {
			inited = true
			call("OverImmersionNotification", onOver, 0)
			call("ShutdownNotification", onShut, 0)
			call("OwnershipInitialize", rp)
			ownOK = cbCode(rp) == 0
			ask()
		}
		say(stOK) // 런처는 확인됐으므로, 초기화가 안 돼도(인터넷 끊김 등) 게임은 시작함. 유료 팩만 잠긴 채
		return 0
	})
	onRestart := syscall.NewCallback(func(r, again uintptr) uintptr {
		if again&0xff != 0 {
			gone = stQuit
			if cbCode(r) != 0 {
				gone = stNoLauncher
			}
		} else {
			call("BaseInitializeEx", onInit, 0)
		}
		return 0
	})
	onOpen := syscall.NewCallback(func(r uintptr) uintptr { return 0 })
	stvPar = [3]*uint16{w16(stv.conf.Env), w16(stv.conf.GameID), w16(key)}
	call("RestartAppIfNecessaryAsyncEx", uintptr(unsafe.Pointer(&stvPar)), 60000, 1, onRestart, 0)
	begin := time.Now()
	tick := time.NewTicker(50 * time.Millisecond)
	defer tick.Stop()
	for run := true; run; {
		select {
		case <-tick.C:
		case u := <-stv.jobs:
			if u == "" {
				ask()
			} else {
				stvURL = w16(u)
				call("OpenExternalUrl", uintptr(unsafe.Pointer(stvURL)), onOpen, 0)
			}
		case <-stv.quit:
			run = false
		}
		call("RunCallback")
		if !said && gone == stOK && time.Since(begin) > 90*time.Second {
			gone = stNoLauncher
		}
		if gone != stOK {
			say(gone)
			return
		}
	}
	if ownOK {
		call("OwnershipUnInitialize", rp)
	}
	if inited {
		call("BaseUnInitialize", rp)
	}
}

// 게임 화면에서 부르는 함수 두 개: stovePoll(다시 묻기) → 지금 상태, stoveShop(팩) → 상품 페이지 열기
func platformBind(w webview2.WebView) {
	if stv.jobs == nil {
		return
	}
	w.Bind("stovePoll", func(again bool) stoveState {
		stv.Lock()
		defer stv.Unlock()
		if again && time.Since(stv.asked) > 5*time.Second {
			stv.asked = time.Now()
			send("")
		}
		r := stoveState{stv.ready, stv.owned, stv.conf.shops(), stv.notices}
		if r.Notices == nil {
			r.Notices = []stoveNotice{}
		}
		stv.notices = nil
		return r
	})
	w.Bind("stoveShop", func(id string) {
		if u := stv.conf.store(id); u != "" {
			send(u)
		}
	})
}
func send(u string) {
	select {
	case stv.jobs <- u:
	default:
	}
}

func platformStop() {
	if stv.quit == nil {
		return
	}
	close(stv.quit)
	select {
	case <-stv.done:
	case <-time.After(3 * time.Second):
	}
}
