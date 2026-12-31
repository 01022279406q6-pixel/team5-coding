//go:build windows && !stove

package main

import (
	"os/exec"

	webview2 "github.com/jchv/go-webview2"
)

func noWebView(url string) {
	// WebView2 런타임이 없음 → 기본 브라우저로 열고, 창을 닫을 때까지 서버 유지
	exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	msgBox("영웅 연대기", "이 PC에 Microsoft Edge WebView2 런타임이 없어 기본 브라우저로 게임을 열었습니다.\n\n이 창의 [확인]을 누르면 게임 서버가 꺼집니다 — 다 놀고 나서 누르세요.\n(WebView2 런타임을 설치하면 전용 창으로 열립니다.)\n\nMicrosoft Edge WebView2 Runtime was not found, so the game opened in your browser. Press OK only when you are done playing.")
}

// 스토브 연결은 스토브 판에만 있음 (stove_sdk.go)
func platformStart(string) bool       { return true }
func platformBind(w webview2.WebView) {}
func platformStop()                   {}
