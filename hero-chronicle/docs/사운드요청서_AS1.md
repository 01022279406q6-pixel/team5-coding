# 영웅 연대기 — 사운드 요청서 AS1 (진 종막 「아스가르드」 배경음악)

> 헬 회차 마지막에 가는 **진 종막 「아스가르드」**(거점 없이 9맵이 한 줄로 이어짐)의 배경음악입니다. 맵 구성은 `docs/향후계획서.md` 5-1-A, 오딘은 `docs/오딘_기획안.md` 를 보시면 됩니다.
> **오딘 1 · 2페이즈(`bgm_odin_1` · `bgm_odin_2`)는 이미 받았으므로 빠져 있습니다.** 나머지 맵 · 보스 · 엔딩 곡만 담았습니다.
> 번호는 무한 모드 B44 뒤에 이어 붙였습니다. (6막 곡 B28~B32 는 v0.58.1 에서 모두 받음)
>
> **남은 소리: 9개** — 배경음악 9 (B45~B53)
> 다음 차례 → **★1 B52 토르 · B47 이름 없는 수리 · B45 발할라의 들**

---

## 0. 쓰는 법

### 배경음악 (Suno)
1. https://suno.com/create 에서 **Custom** 모드를 켭니다.
2. 곡마다 **Lyrics · Styles · Exclude Styles** 세 칸을 그대로 붙여 넣고, **아래 바(More Options)** 를 곡별 값대로 맞춥니다.
   - Lyrics 칸에는 가사 대신 곡 구조 태그만 적었습니다(사람 목소리가 나오지 않게).
3. **Instrumental 스위치**
   - 켜도 Lyrics 칸이 보이면: 켠 채로 구조 태그를 붙여 넣습니다(가장 안전).
   - 켜면 Lyrics 칸이 사라지는 버전이면: Instrumental을 **끄고** 구조 태그를 붙여 넣습니다. 목소리(가사)가 섞이면 Instrumental을 켜고 Lyrics 없이 다시 만들어 주세요. 「가사 없는 합창(우우 · 아아)」은 일부러 넣은 것이라 괜찮습니다.
4. 2곡씩 나오면 반복 재생했을 때 더 자연스러운 쪽을 **mp3** 로 받아 제목의 파일 이름으로 저장해 주세요. 목표 길이보다 길어도 괜찮습니다(제가 다듬어 반복 지점을 잇습니다).

**아래 바 공통 설정**
| 항목 | 값 |
|---|---|
| Model | 최신 모델 (v5 이상) |
| Vocal Gender | 고르지 않음 (연주곡) |
| Lyrics Mode | Manual |
| Weirdness · Style Influence | 곡별 값 |
| Audio Influence | 쓰지 않음 (B53 만 선택 — 아래 설명) |
| Song Title | 파일 이름에서 .mp3를 뺀 것 |

### 아스가르드 곡들의 공통 색
- 아스가르드는 **"같은 하루가 끝없이 되풀이되는 신들의 세계"** 입니다(에인헤랴르는 매일 죽고 매일 되살아남). 그래서 모든 곡에 **장엄한 금관 · 북 + 어딘가 멈춰 있는 듯한 낮은 지속음(드론)** 을 공통으로 넣었습니다.
- 앞선 막보다 한 단계 더 크고 웅장하게(관현악 + 북유럽 민속 악기 + 가사 없는 합창), 오딘 곡(타이틀 오마주)으로 갈수록 점점 무겁고 어두워지도록 순서를 맞췄습니다.

---

## 1. 남은 소리 목록

| 번호 | 파일 이름 | 쓰는 곳 | 맵 # |
|---|---|---|---|
| B45 | bgm_as_field | 발할라의 들 (일반) | 2 |
| B46 | bgm_as_hall | 무너진 발할라 회랑 (일반, 엘리트 많음) | 6 |
| B47 | bgm_boss_eagle | 세계수 꼭대기 · 바람의 둥지 — 이름 없는 수리 (보스) | 1 |
| B48 | bgm_boss_heimdall | 걀라르 망루 — 헤임달 (보스) | 3 |
| B49 | bgm_named_sigrun | 에인헤랴르 연병장 — 시그룬 (네임드) | 4 |
| B50 | bgm_named_sigrun_2 | 흘리드스캴프 계단 — 다시 일어난 시그룬 (네임드) | 8 |
| B51 | bgm_boss_modimagni | 빌스키르니르 앞뜰 — 모디와 마그니 (2인 보스) | 5 |
| B52 | bgm_boss_thor | 빌스키르니르 — 토르 (보스) | 7 |
| B53 | bgm_ending_newworld | 새 세계 엔딩 (오딘을 쓰러뜨린 뒤) | — |

> ★1 B52 · B47 · B45 → ★2 B48 · B51 · B49 → ★3 B46 · B50 · B53 순서를 권합니다. 받기 전까지는 종막 곡(헬 · 4천왕 · 헬헤임 사냥터)을 빌려 씁니다. 맵 · 보스 구성은 `docs/아스가르드_기획안.md`.
> 맵 9(오딘)는 이미 받은 `bgm_odin_1` · `bgm_odin_2` 를 씁니다.

---

## 2. 배경음악 (BGM)

### B45 bgm_as_field.mp3 — 발할라의 들 (아스가르드 일반 맵)
분위기: 끝없이 펼쳐진 황금빛 들판, 하늘 높이 방패 지붕의 발할라 궁전. 에인헤랴르 전사들이 오늘도 싸우고 쓰러지고 다시 일어나는 곳. 장엄하고 아름답지만, 같은 하루가 되풀이되는 묘한 섬뜩함이 깔려 있음.  
목표 길이: 약 2:30 · 108 BPM · D dorian

**Lyrics**
```
[Instrumental]
[Intro: golden brass fanfare from far away, low sustained drone]
[Theme A: heroic french horns and strings over steady war drums]
[Theme B: hardanger fiddle melody, wordless male choir hum underneath]
[Bridge: everything thins out, a ticking harp ostinato repeats like the same day again]
[Theme A: full orchestra, majestic and tireless]
[Outro: fanfare echoes fade into the drone, loop-ready ending]
[End]
```
**Styles**
```
instrumental, epic nordic orchestral fantasy, golden fields of valhalla, eternal battle that repeats every day, heroic french horns, soaring strings, steady war drums and taiko, hardanger fiddle melody, wordless deep male choir hum, harp ostinato like a ticking loop, low sustained drone, majestic yet eerie, video game field theme, seamless loop, 108 bpm, D dorian
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **30%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_as_field`

---

### B46 bgm_as_hall.mp3 — 무너진 발할라 회랑 (아스가르드 일반 맵 · 엘리트 많음)
분위기: 금빛 방패 지붕이 무너져 내린 거대한 회랑. 쓰러진 기둥 사이로 빛이 비스듬히 들고, 정예 에인헤랴르가 끊임없이 덤빔. 발할라의 들보다 어둡고 긴장되며, 오딘의 궁이 가까워졌다는 압박감.  
목표 길이: 약 2:30 · 120 BPM · C minor

**Lyrics**
```
[Instrumental]
[Intro: echoing hall reverb, low cello drone, distant metal clangs]
[Theme A: driving low strings ostinato, heavy frame drums]
[Theme B: dark trombones and horns melody, wordless choir swells]
[Bridge: broken silence, only nyckelharpa and dripping echoes, tension rising]
[Theme A: full ensemble, relentless and grim]
[Outro: drums cut out, drone and echo remain, loop-ready ending]
[End]
```
**Styles**
```
instrumental, dark epic nordic orchestral, ruined golden hall of valhalla, collapsed shield roof, cathedral-like echo, driving low string ostinato, heavy frame drums and taiko, dark trombones and horns, nyckelharpa, wordless choir swells, low cello drone, tense and relentless, video game dungeon theme, seamless loop, 120 bpm, C minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **30%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_as_hall`

---

### B47 bgm_boss_eagle.mp3 — 이름 없는 수리 (아스가르드 첫 보스 · 세계수 꼭대기)
분위기: 세계수 가장 꼭대기, 구름 위 바람의 둥지. 이름조차 없는 거대한 독수리가 날개를 펼치면 세상 모든 바람이 일어남. 아스가르드에 들어서자마자 맞닥뜨리는 첫 시험 — 높고 휘몰아치며 숨이 막힘.  
목표 길이: 약 2:30 · 140 BPM · E minor

**Lyrics**
```
[Instrumental]
[Intro: howling wind, a single piercing bone flute cry]
[Theme A: fast swirling strings and flutes like gusts, pounding toms]
[Theme B: soaring brass melody, wordless female choir high above]
[Breakdown: wind roars, only taiko and low brass hits]
[Theme A: everything returns faster and higher, wings beating]
[Outro: wind swallows the music, loop-ready ending]
[End]
```
**Styles**
```
instrumental, epic nordic boss battle, top of the world tree above the clouds, giant nameless eagle, howling storm wind, fast swirling strings and flutes like gusts, piercing bone flute, pounding taiko and toms, soaring brass, wordless high female choir, airborne and breathless, intense and majestic, video game boss theme, seamless loop, 140 bpm, E minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **35%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_boss_eagle`

---

### B48 bgm_boss_heimdall.mp3 — 아스가르드의 파수꾼, 헤임달 (보스 · 걀라르 망루)
분위기: 무지개다리 비프로스트 끝의 망루. 모든 소리를 듣고 모든 것을 보는 파수꾼이 걀라르호른 뿔피리를 붙잡고 길을 막음. 위엄 있고 냉정하며, 뿔피리 소리가 곡의 뼈대.  
목표 길이: 약 2:30 · 132 BPM · G minor

**Lyrics**
```
[Instrumental]
[Intro: one long deep war horn blast, shimmering rainbow chimes]
[Theme A: stately marching brass and timpani, stern and noble]
[Theme B: crystal glockenspiel and strings melody like light on the rainbow bridge]
[Breakdown: horn calls answer each other from far away, low drums pulse]
[Theme A: full orchestra with the war horn on top, unstoppable]
[Outro: final horn blast rings out, loop-ready ending]
[End]
```
**Styles**
```
instrumental, epic nordic boss battle, guardian of the rainbow bridge, watchtower of asgard, huge deep war horn gjallarhorn calls, stately marching brass, timpani and war drums, shimmering glockenspiel and crystal chimes like rainbow light, noble strings, wordless male choir, stern and dignified, video game boss theme, seamless loop, 132 bpm, G minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **30%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_boss_heimdall`

---

### B49 bgm_named_sigrun.mp3 — 에인헤랴르의 수장, 시그룬 (네임드 · 에인헤랴르 연병장)
분위기: 전사들이 매일 훈련하는 넓은 연병장. 에인헤랴르를 이끄는 여전사 시그룬과 그 부하들이 방패벽을 세우고 덤빔. 군대의 행진처럼 박자가 딱딱 맞고 용맹함.  
목표 길이: 약 2:00 · 126 BPM · A minor

**Lyrics**
```
[Instrumental]
[Intro: shields struck in rhythm, low war drum]
[Theme A: martial snare and frame drum march, strings ostinato]
[Theme B: bold horn melody, wordless battle chant of many men (hey, ha)]
[Bridge: lone hardanger fiddle, drums keep marching quietly]
[Theme A: full shield wall, horns and chant together]
[Outro: final shield strike, loop-ready ending]
[End]
```
**Styles**
```
instrumental, nordic martial battle theme, valkyrie commander and her einherjar warriors, training ground, shields struck in rhythm, marching war drums and snare, string ostinato, bold french horn melody, wordless battle chant shouts hey ha, hardanger fiddle, disciplined and brave, video game mini boss theme, seamless loop, 126 bpm, A minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **25%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_named_sigrun`

---

### B50 bgm_named_sigrun_2.mp3 — 다시 일어난 시그룬 (네임드 · 흘리드스캴프 계단)
분위기: 연병장에서 쓰러뜨린 시그룬이 오딘의 궁 앞 계단에서 다시 일어나 길을 막음. "에인헤랴르는 매일 죽고 매일 되살아난다." B49 와 같은 행진이지만 더 느리고 무겁고 슬픔 — 되풀이되는 하루의 저주.  
목표 길이: 약 2:00 · 112 BPM · A minor (B49 와 같은 조)

**Lyrics**
```
[Instrumental]
[Intro: a heartbeat-like drum, reversed shimmer like time rewinding]
[Theme A: slow heavy march, low strings and shields struck in rhythm]
[Theme B: sorrowful horn melody, wordless female choir lament above the chant]
[Bridge: a ticking clock-like harp, the same phrase repeating, then a sudden swell]
[Theme A: march returns heavier, choir and chant together, tragic and defiant]
[Outro: heartbeat drum fades, reversed shimmer, loop-ready ending]
[End]
```
**Styles**
```
instrumental, dark nordic martial battle theme, warrior who rises again every day, cursed endless repeating day, slow heavy march, shields struck in rhythm, low strings, sorrowful french horn melody, wordless female choir lament, wordless male battle chant, ticking harp ostinato, reversed shimmer like time rewinding, tragic and defiant, video game mini boss theme, seamless loop, 112 bpm, A minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **30%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_named_sigrun_2`

---

### B51 bgm_boss_modimagni.mp3 — 쌍둥이 신, 모디와 마그니 (2인 보스 · 빌스키르니르 앞뜰)
분위기: 토르의 궁 앞뜰. 토르의 두 아들 — 용기의 모디와 힘의 마그니 — 가 함께 덤빔. 헬 회차에서 유일하게 둘을 동시에 상대하는 싸움이라, 두 악기 무리가 주고받으며 쫓고 쫓기는 느낌.  
목표 길이: 약 2:30 · 144 BPM · F minor

**Lyrics**
```
[Instrumental]
[Intro: two different war drums answer each other left and right]
[Theme A: call and response, fast strings versus heavy low brass]
[Theme B: twin horn melodies in harmony, galloping rhythm]
[Breakdown: both drum groups clash together, thunder rumble far away]
[Theme A: call and response faster and fiercer, wordless choir joins]
[Outro: two final hits together, loop-ready ending]
[End]
```
**Styles**
```
instrumental, epic nordic twin boss battle, two young gods of courage and strength, sons of the thunder god, call and response between fast strings and heavy low brass, two war drum groups answering each other, twin harmonized horn melodies, galloping rhythm, distant thunder rumble, wordless male choir, fierce and energetic, video game boss theme, seamless loop, 144 bpm, F minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **30%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_boss_modimagni`

---

### B52 bgm_boss_thor.mp3 — 천둥과 풍요의 신, 토르 (보스 · 빌스키르니르)
분위기: 540개의 방이 있다는 토르의 궁. 망치 묠니르를 휘두를 때마다 천둥이 울림. 오딘 바로 앞의 가장 강한 신 — 아스가르드 곡 중 가장 크고 거칠고 뜨거움. 「풍요의 신」이기도 해서 거친 가운데 따뜻하고 당당한 선율이 한 번 지나감.  
목표 길이: 약 3:00 · 150 BPM · D minor

**Lyrics**
```
[Instrumental]
[Intro: thunder crack, massive taiko hits like a hammer]
[Theme A: pounding drums and aggressive low brass riff, racing strings]
[Theme B: huge heroic horn melody, wordless deep male choir roaring]
[Bridge: storm calms for a moment, warm nordic folk melody on fiddle and harp like a golden harvest]
[Breakdown: thunder returns, hammer hits on every beat, choir shouts]
[Theme A: full orchestra and choir at maximum power]
[Outro: final thunder crack and hammer hit, loop-ready ending]
[End]
```
**Styles**
```
instrumental, massive epic nordic boss battle, the thunder god with his hammer, palace of thunder, thunder cracks, huge taiko and war drums hitting like a hammer, aggressive low brass riff, racing strings, huge heroic horn melody, roaring wordless deep male choir, a warm folk fiddle and harp interlude like a golden harvest, powerful and furious, video game boss theme, seamless loop, 150 bpm, D minor
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar, heavy metal
```
**아래 바**: Weirdness **35%** · Style Influence **75%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_boss_thor`

---

### B53 bgm_ending_newworld.mp3 — 새 세계 엔딩 (오딘을 쓰러뜨린 뒤)
분위기: 운명의 베틀이 무너지고, 되풀이되던 하루가 마침내 끝남. 실이 끊어진 자리에서 처음 보는 새벽이 밝아 옴. 길고 긴 여정의 끝 — 조용히 시작해 따뜻하고 벅차게 차오르고, 마지막엔 평화롭게 가라앉음. 반복하지 않는 한 번짜리 곡(엔딩 크레딧).  
목표 길이: 약 3:00 · 76 BPM · D major (끝에서 G major 로 밝게)

**Lyrics**
```
[Instrumental]
[Intro: silence, a single music box melody, soft morning birds]
[Verse: gentle piano and kantele, warm solo cello]
[Build: strings slowly rise, hardanger fiddle joins, first light of dawn]
[Climax: full orchestra and wordless choir, bright and overwhelming joy, the cycle is broken]
[Resolution: key lifts brighter, horns sing the main melody one last time]
[Outro: music box melody alone again, fading into morning silence]
[End]
```
**Styles**
```
instrumental, emotional nordic orchestral ending theme, end of an endless repeating day, dawn of a new world, music box intro, gentle piano and kantele, warm solo cello, rising strings, hardanger fiddle, wordless choir, triumphant horns, bittersweet then hopeful and overwhelming, final key change, peaceful fade out, video game ending credits, not a loop, 76 bpm, D major
```
**Exclude Styles**
```
vocals, singing, lyrics, rap, edm, dubstep, trap, lo-fi, autotune, modern pop drums, electric guitar
```
**아래 바**: Weirdness **25%** · Style Influence **70%** · Vocal Gender 없음 · Lyrics Mode Manual · Song Title `bgm_ending_newworld`
- **선택**: 오딘 곡처럼 **타이틀 화면 BGM을 오마주**하고 싶으시면, 타이틀 BGM 파일을 Suno 에 올려 **Cover**(또는 Audio Influence 약 30%)로 만드시면 됩니다. 그러면 처음(타이틀) → 오딘 → 엔딩이 같은 선율로 이어집니다. 안 써도 괜찮습니다.

---

## 3. 받은 뒤 넣는 곳 (참고)
- `media/bgm/` 에 같은 형식(96k · 0.3초 페이드 인 · 2초 페이드 아웃, B53 은 페이드 아웃만)으로 다듬어 넣고, 아스가르드 9맵을 만들 때 맵마다 연결합니다.
- 받은 곡은 이 문서에서 지웁니다.
