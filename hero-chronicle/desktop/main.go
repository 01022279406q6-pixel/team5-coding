//go:build windows

// 영웅 연대기 윈도우 실행 파일 — 한 파일짜리 게임(web/index.html)을 exe 안에 넣고 그림 · 소리는 옆의 HeroChronicle.dat 에서 읽어(data.go),
// 내 컴퓨터 안에서만 열리는 주소(127.0.0.1)로 띄워 WebView2 창에 보여 준다.
// 저장(localStorage)은 %LOCALAPPDATA%\HeroChronicle 에 남아 다음 실행 때도 이어진다.
// WebView2 런타임이 없으면 기본 브라우저로 연다.
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

func msgBox(title, text string) {
	u := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(title)
	m, _ := syscall.UTF16PtrFromString(text)
	u.Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), 0x40)
}

func main() {
	save := filepath.Join(os.Getenv("LOCALAPPDATA"), "HeroChronicle")
	exe, _ := os.Executable()
	pack, found := findData(filepath.Dir(exe), save, wantData())
	if pack == nil {
		how := "「HeroChronicle-데이터-" + wantData() + ".zip」의 압축을 풀어, 안에 든 " + dataName + " 를 이 게임(HeroChronicle.exe)과 같은 폴더에 넣은 뒤 다시 실행해 주세요."
		if found != "" {
			msgBox("영웅 연대기", "그림 · 소리 데이터의 버전이 이 게임과 다릅니다.\nThe game data version does not match this game.\n(있는 것 / found: "+found+" · 필요한 것: "+wantData()+")\n\n"+how)
		} else {
			msgBox("영웅 연대기", "그림 · 소리 데이터 파일을 찾지 못했습니다.\n\n"+how+"\n\n(zip 안에서 바로 실행했다면, 먼저 폴더에 압축을 풀어 주세요.)\n\nGame data (HeroChronicle.dat) was not found. Extract the zip and keep the data file in the same folder as the exe.")
		}
		return
	}
	url, running, err := serve(pack)
	if running {
		msgBox("영웅 연대기", "영웅 연대기가 이미 실행 중입니다.\n작업 표시줄에서 열린 창을 찾아 주세요.\n\nHero Chronicle is already running. Look for its window on the taskbar.")
		return
	}
	if err != nil {
		msgBox("영웅 연대기", "게임을 띄울 포트(47821~47825)를 열 수 없습니다.\n\nCould not open a local port (47821-47825) for the game.")
		return
	}
	if !strings.Contains(url, ":47821/") {
		msgBox("영웅 연대기", "다른 프로그램이 게임이 쓰는 주소(127.0.0.1:47821)를 먼저 쓰고 있어, 이번에는 다른 주소로 엽니다.\n\n저장은 주소마다 따로 남기 때문에 이전 모험이 보이지 않을 수 있습니다. 지워진 것은 아닙니다.\n이어서 하려면 게임을 닫고, 그 프로그램을 끄거나 PC 를 다시 켠 뒤 실행해 주세요.\n\nAnother program is using the game's address, so saves from before may not show up this time. They are not deleted: close that program or restart the PC, then run the game again.")
	}
	os.MkdirAll(save, 0o755)
	// 타이틀 배경음악이 클릭 없이 바로 나오도록 (WebView2 자동재생 허용)
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--autoplay-policy=no-user-gesture-required")
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		AutoFocus:     true,
		DataPath:      save,
		WindowOptions: webview2.WindowOptions{Title: "영웅 연대기 · Hero Chronicle", Width: 1440, Height: 900, IconId: 1, Center: true},
	})
	if w == nil {
		// WebView2 런타임이 없음 → 기본 브라우저로 열고, 창을 닫을 때까지 서버 유지
		exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
		msgBox("영웅 연대기", "이 PC에 Microsoft Edge WebView2 런타임이 없어 기본 브라우저로 게임을 열었습니다.\n\n이 창의 [확인]을 누르면 게임 서버가 꺼집니다 — 다 놀고 나서 누르세요.\n(WebView2 런타임을 설치하면 전용 창으로 열립니다.)\n\nMicrosoft Edge WebView2 Runtime was not found, so the game opened in your browser. Press OK only when you are done playing.")
		return
	}
	defer w.Destroy()
	// 메인 메뉴 「EXIT」: 페이지에서 appQuit() 를 부르면 창을 닫음
	w.Bind("appQuit", func() { w.Dispatch(func() { w.Terminate() }) })
	w.Navigate(url)
	w.Run()
}
