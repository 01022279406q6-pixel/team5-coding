//go:build windows && stove

package main

import "os/exec"

// 브라우저로 열면 저장이 따로 남으므로, 스토브 판은 설치를 안내하고 끝낸다 (마이크로소프트 공식 설치 파일 주소)
func noWebView(string) {
	msgBox("영웅 연대기", "게임 화면을 그리는 Microsoft Edge WebView2 를 시작하지 못했습니다.\n\n[확인]을 누르면 마이크로소프트의 설치 파일을 받습니다. 설치한 뒤 게임을 다시 실행해 주세요.\n\nMicrosoft Edge WebView2 could not be started. Press OK to download the installer from Microsoft, install it, then start the game again.")
	exec.Command("rundll32", "url.dll,FileProtocolHandler", "https://go.microsoft.com/fwlink/p/?LinkId=2124703").Start()
}
