package main

import (
	"archive/zip"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

// 그림 · 소리는 exe 밖의 HeroChronicle.dat (압축하지 않은 zip, 주석 = 데이터 버전) 에 있음.
// 데이터를 만든 뒤에 새로 생기거나 바뀐 파일은 exe 안(web/media)에 들어 있고, 그쪽을 먼저 씀.
const dataName = "HeroChronicle.dat"
const dataMark = "HeroChronicle data "

type entry struct {
	f         *os.File
	off, size int64
}
type dataPack struct {
	f     *os.File
	ver   string
	files map[string]entry
}

func openPack(p string) (*dataPack, error) {
	f, err := os.Open(p)
	if err != nil {
		return nil, err
	}
	st, err := f.Stat()
	if err != nil {
		f.Close()
		return nil, err
	}
	z, err := zip.NewReader(f, st.Size())
	if err != nil {
		f.Close()
		return nil, err
	}
	if !strings.HasPrefix(z.Comment, dataMark) {
		f.Close()
		return nil, fmt.Errorf("not a data file")
	}
	d := &dataPack{f: f, ver: strings.TrimPrefix(z.Comment, dataMark), files: make(map[string]entry, len(z.File))}
	for _, e := range z.File {
		if e.Method != zip.Store {
			continue
		}
		o, err := e.DataOffset()
		if err != nil {
			f.Close()
			return nil, err
		}
		d.files[e.Name] = entry{f, o, int64(e.UncompressedSize64)}
	}
	return d, nil
}

func (d *dataPack) open(name string) io.ReadSeeker {
	if d == nil {
		return nil
	}
	e, ok := d.files[name]
	if !ok {
		return nil
	}
	return io.NewSectionReader(e.f, e.off, e.size)
}

// 이 exe 가 필요로 하는 데이터 버전 (build_exe.sh 가 web/data_version.txt 에 적음)
func wantData() string {
	b, _ := fs.ReadFile(webFS, "web/data_version.txt")
	return strings.TrimSpace(string(b))
}

// 데이터 파일 찾기: exe 와 같은 폴더 → 지난번에 찾은 곳 → 그 안의 폴더 → 옆 폴더 → 옆 폴더의 안쪽 폴더
// (윈도우에서 zip 두 개를 각각 풀면 서로 다른 폴더에 풀리므로). found = 버전이 다른 데이터만 있을 때 그 버전
func findData(exeDir, saveDir, want string) (d *dataPack, found string) {
	memo := filepath.Join(saveDir, "datapath.txt")
	c := []string{filepath.Join(exeDir, dataName)}
	if b, err := os.ReadFile(memo); err == nil && len(b) > 0 {
		c = append(c, strings.TrimSpace(string(b)))
	}
	up := filepath.Dir(exeDir)
	for _, dir := range [][]string{{exeDir, "*"}, {up}, {up, "*"}, {up, "*", "*"}} {
		base, pat := dir[0], append(append([]string{}, dir[1:]...), dataName)
		// 폴더 이름의 [ ] 가 무늬로 읽히지 않게 DirFS 안에서 찾음
		m, _ := fs.Glob(os.DirFS(base), strings.Join(pat, "/"))
		for _, x := range m {
			c = append(c, filepath.Join(base, filepath.FromSlash(x)))
		}
	}
	seen := map[string]bool{}
	for _, p := range c {
		if seen[p] {
			continue
		}
		seen[p] = true
		k, err := openPack(p)
		if err != nil {
			continue
		}
		if k.ver == want {
			os.MkdirAll(saveDir, 0o755)
			os.WriteFile(memo, []byte(p), 0o644)
			return k, k.ver
		}
		found = k.ver
		k.f.Close()
	}
	return nil, found
}
