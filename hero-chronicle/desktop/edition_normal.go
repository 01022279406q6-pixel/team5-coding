//go:build !stove

package main

// 지금까지의 배포(zip 두 개): 데이터 파일을 여러 곳에서 찾고, WebView2 가 없으면 기본 브라우저로 연다
func locateData(exeDir, saveDir string) (*dataPack, string) {
	return findData(exeDir, saveDir, wantData())
}

func dataMsg(found string) string {
	how := "「HeroChronicle-데이터-" + wantData() + ".zip」의 압축을 풀어, 안에 든 " + dataName + " 를 이 게임(HeroChronicle.exe)과 같은 폴더에 넣은 뒤 다시 실행해 주세요."
	if found != "" {
		return "그림 · 소리 데이터의 버전이 이 게임과 다릅니다.\nThe game data version does not match this game.\n(있는 것 / found: " + found + " · 필요한 것: " + wantData() + ")\n\n" + how
	}
	return "그림 · 소리 데이터 파일을 찾지 못했습니다.\n\n" + how + "\n\n(zip 안에서 바로 실행했다면, 먼저 폴더에 압축을 풀어 주세요.)\n\nGame data (HeroChronicle.dat) was not found. Extract the zip and keep the data file in the same folder as the exe."
}
