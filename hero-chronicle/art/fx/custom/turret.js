// v0.79 메카닉 설치물: 드베르그 개틀링 터렛 · 로켓 터렛 · 방벽 발생기 (놋쇠 몸통 + 세 다리). 발 가운데가 기준점, 오른쪽을 봄
import { fit, TAU, WHITE } from "../../core/index.js";
export const meta = { name: "Dwarven turret", desc: "A brass turret on three splayed legs: barrels, twin rockets or a glowing rune core; it hums, a rune lamp blinks, steam leaks from the back.", tags: ["turret", "machine", "loop"], size: [96, 84], origin: [44, 72], duration: 1.2, loop: true, fps: 20, bg: "dungeon",
  options: { palette: ["#1c1208", "#40280e", "#6e4818", "#a87428", "#d9a441", "#f2cc70", "#fff0bc", "#ffffff"], lamp: "#5ce0ff", kind: "gun" } };
const LEGS = ["....##sws##.....", "...#mmmmmmm#....", "..#lwllmmmdd#...", "..#ml#####md#...", ".#ml#.#s#.#md#..", ".#ml#.#s#.#md#..", "#ml#..#s#..#md#.", "#ml#..#s#..#md#.", "#lmm#.#s#.#mmd#.", "#ddd#.###.#ddd#.", ".###.......###.."];
const TOP = {
  gun: ["......######............", "....##lwwwll##..........", "...#lwwllllmmm##########", "..#lwllkkllmmm#wwwwwwww#", "..#wllkKKkmmmm##########", "###lllkKKkmmmd#ssssssss#", "#s#llmmkkmmmmd##########", "#s#mmmmmmmmmdd#SSSSSSSS#", "###dmmmmmmmdd###########", "...##ddddddd##..........", ".....#######............"],
  rocket: ["..################......", ".#lwwwwwwwwwwwwwl#rr#...", ".#wllllllllllllm##rrw##.", ".#lmmmmmmmmmmmmd##rrrw#.", ".#lmkkmmmmmmmmdd#rr##...", ".#mkKKk#########........", ".#lkKKkwwwwwwwwl#rr#....", ".#wmkkllllllllmd##rrw##.", ".#lmmmmmmmmmmmmd##rrrw#.", ".#mddddddddddddd#rr##...", "..################......"],
  gen: ["......####......", "....##kKKk##....", "...#kKWWWKkk#...", "..#kKWWWWWKkk#..", "..#kKWWWWKKkk#..", "...#kKKKKkkk#...", "#s#.#kkkkkk#.#s#", "#sw#.######.#sw#", ".#sw#lwwlm#sw#..", "..#s#wllmd#s#...", "...##lmmdd##...."],
};
export function draw(p, t, o) {
  const C = fit(o.palette, 8), w = (TAU * t) / meta.duration, on = Math.sin(w * 2) > -0.2, top = TOP[o.kind];
  const K = { "#": C[0], d: C[2], m: C[3], l: C[4], w: C[6], s: 0xffc4b09a, S: 0xff5e483a, r: 0xff2e48d0, k: on ? 0xffa86a1c : 0xff5a3a1a, K: on ? o.lamp : C[2], W: WHITE };
  for (let r = 0; r < LEGS.length; r++) if (LEGS[r].length !== 16) throw new Error("legs " + r);
  p.shadow?.(0, 0, 24);
  p.sprite(LEGS, K, -16, -20, { scale: 2 });
  const bob = Math.round(Math.sin(w)), W = top[0].length; p.sprite(top, K, o.kind === "gen" ? -16 : -20, -20 - top.length * 2 + 2 + bob, { scale: 2 });
  p.glow(o.kind === "gen" ? 0 : -4, -32 + bob, o.kind === "gen" ? 22 : 10, o.lamp, on ? 0.45 : 0.15);
  for (let i = 0; i < 3; i++) { const q = (t / meta.duration + i / 3) % 1, x = -22 - q * 8 + Math.sin(q * 7 + i) * 2, y = -34 - q * 26; p.disc?.(x, y, 1.5 + q * 4, 0xffd8d4d0, 0.35 * (1 - q)); }
}
