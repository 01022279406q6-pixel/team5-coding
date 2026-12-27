#!/usr/bin/env bash
# v0.86~ 사운드 요청서 J3-1 · J3-2: cut_j3_sound.sh <원본 폴더> → media/sfx/sfx_j3_*.mp3 (앞쪽 빈 소리 자르고 최대 -3dB 로 크기 맞춤) · 있으면 media/bgm/bgm_trial_past.mp3 (96k)
set -eu; cd "$(dirname "$0")/.."
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
for o in "$1"/sfx_j3_*.mp3; do f="$t/$(basename "$o" .mp3).wav"; ffmpeg -v error -y -i "$o" -af "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.01" "$f"
  p=$(ffmpeg -hide_banner -i "$f" -af volumedetect -f null - 2>&1 | grep -oE "max_volume: [-0-9.]+" | cut -d' ' -f2); d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  g=$(python3 -c "print(min(14, max(-3, -3 - ($p))))"); ffmpeg -v error -y -i "$f" -af "volume=${g}dB,afade=t=out:st=$(python3 -c "print($d-.08)"):d=0.08" -b:a 128k "media/sfx/$(basename "$o")"
done
f="$1/bgm_trial_past.mp3"; [ -f "$f" ] || exit 0; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
ffmpeg -v error -y -i "$f" -af "afade=t=in:d=0.3,afade=t=out:st=$(python3 -c "print($d-2)"):d=2" -b:a 96k media/bgm/bgm_trial_past.mp3
