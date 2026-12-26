import { Particles, Lights, P, PF, Rng, fit, clamp, ease, band, sparkle, WHITE, TAU } from "../../core/index.js";
import { scale2x } from "./_shapes.js";
export const meta = { name: "Aura rise", desc: "A ring snaps shut on the floor, light streams up round the body and an emblem stamps itself in the air over the head.", tags: ["buff", "aura", "one-shot"], size: [112, 150], origin: [56, 122], duration: 1.5, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], glyph: "sword", seed: 3 } };
// 문양 15x15: # 테두리  d 어두움  m 중간  l 밝음  w 흰색
const G = {
  wing: ["............##.", "..........##w#.", ".........#wwl#.", "...#####wwwl#..", "..#wwwwwwwll#..", ".#wwwllwwwl##..", "#wwll##wwllwl#.", "#wl##wwwlllwl#.", "#l#wwwllllll#..", ".#wwlll#mml#...", "#wll##mmmm#....", "#l##mmm##......", ".#mmm##........", ".###...........", "..............."],
  scope: [".......#.......", "......#w#......", "...####w####...", "..#lll#w#lll#..", ".#ll##.#.##ll#.", ".#l#.......#l#.", ".##...#w#...##.", "#www##w#w##www#", ".##...#w#...##.", ".#l#.......#l#.", ".#ll##.#.##lm#.", "..#lll#w#lmm#..", "...####w####...", "......#w#......", ".......#......."],
  gear: ["......###......", "..##.#lwl#.##..", ".#lw##lwl##wl#.", ".#wlllwwllllm#.", "..#lwwwwwllm#..", "..#lww###llm#..", "##lww#...#llm##", "#wwww#...#llmm#", "##lwl#...#lmm##", "..#llw###lmm#..", "..#lllllmmmm#..", ".#mlllmmmmmmm#.", ".#mm##mmm##md#.", "..##.#mmd#.##..", "......###......"],
  guns: ["##...........##", "#w#.........#w#", ".#w#.......#w#.", ".#lw#.....#wl#.", "..#lw#...#wl#..", "...#lw#.#wl#...", "....#lw#wl#....", ".....#lwl#.....", "....#wl#lw#....", "...#ml#.#lm#...", "..#mmm#.#mmm#..", ".#mdm##.##mdm#.", "#mdd#.....#ddm#", "#dd#.......#dd#", ".##.........##."],
  sword:  ["......###......", ".....#lw#......", ".....#lw#......", ".....#lw#......", ".....#lw#......", ".....#lw#......", ".....#lw#......", ".....#lw#......", ".##..#lw#..##..", ".#m###lw###m#..", ".##mmmllmmm##..", "..####mm####...", ".....#dm#......", ".....#mm#......", "......##......."],
  horn:   ["...........###.", "..........#wl#.", ".........#wlm#.", "........#wlm#..", "..#....#wllm#..", ".#l#..#wllm#...", "#lm###wllm#....", "#mlwwwllm#...#.", ".#mlllmm#...#w#", "..#####....#w#.", ".........#..#..", "........#w#....", ".........#w#...", "..........#....", "..............."],
  shield: ["......###......", "...###lwl###...", ".##llllwllll##.", ".#lllmmwmmlll#.", ".#llmmmwmmmll#.", ".#llmmmwmmmll#.", ".#wwwwwwwwwww#.", ".#llmmmwmmmll#.", ".#lmmmmwmmmml#.", "..#mmmmwmmmm#..", "..#dmmmwmmmd#..", "...#dmmwmmd#...", "....#dmwmd#....", ".....#dwd#.....", "......###......"],
  bubble: [".....#####.....", "...##lllll##...", "..#lwwlmmmml#..", ".#lwwlmmmmmml#.", ".#lwlmmmwmmml#.", "#llllmmwlwmmll#", "#lmmmmwlmlwmml#", "#lmmmwlmmmlwml#", "#lmmmmwlmlwmml#", "#llmmmmwlwmmll#", ".#lmmmmmwmmwl#.", ".#lmmmmmmmwwl#.", "..#lmmmmmwwl#..", "...##lllll##...", ".....#####....."],
  fang:   ["..........###..", ".........#wl#..", "........#wlm#..", ".......#wlm#...", "......#wlm#....", ".....#wlm#.....", ".##.#wlm#......", ".#m##lm#...#...", "..#mm##...#l#..", "...#mm#..#lll#.", "..#d##m#.#lwl#.", ".#d#..##.#mlm#.", "#d#.......###..", "##.............", "..............."],
  eye:    ["...............", ".......#.......", "...#..#w#..#...", "..#w#..#..#w#..", "...#.#####.#...", "...##lwwwl##...", ".##lwwdddwwl##.", "#llwwd#w#dwwll#", ".##lwwd#dwwl##.", "...##lwwwl##...", ".....#####.....", "......#m#......", ".....#mlm#.....", "......#m#......", ".......#......."],
  swirl:  [".....#####.....", "...##wwwww##...", "..#wwwwwwmmm#..", ".#wwwwwwwwmmm#.", ".#wwwddwwwmmm#.", "#wwwwddwwwmmmm#", "#wwwwwwwwmmmmm#", "#wwwwwwwmmmmmm#", "#wwwwwmmmmmmmm#", "#wwwwmmmwwmmmm#", ".#wwwmmmwwmmm#.", ".#wwwmmmmmmmm#.", "..#wwwmmmmmm#..", "...##wmmmm##...", ".....#####....."],
  tower:  [".#############.", ".#wwllllllllm#.", ".#wmmmmlmmmmm#.", ".#lm##mlm##mm#.", ".#lm##mlm##mm#.", ".#lmmmmlmmmmm#.", ".#wwwwwwwwwww#.", ".#lmmmmlmmmmm#.", ".#lm##mlm##mm#.", ".#lm##mlm##md#.", ".#lmmmmlmmmdd#.", "..#mmmmlmmdd#..", "...#mmmlmdd#...", "....##mlm##....", "......###......"],
  wisp:   [".......#.......", "......#l#......", ".....#lw#......", "..#..#lwl#.....", ".#l#.#lwwl#....", "..#.#lwwwwl#...", "...#lwwwwwwl#..", "...#lw##w##l#..", "..#llw##w##l#..", "..#lwwwwwwwl#..", "..#llwwwwwll#..", "...#mllllll#...", "....#mmmm##.#..", ".....####..#l#.", "............#.."],
  pact:   [".....#####.....", "...##lllll##...", "..#ll##w##ll#..", ".#ll#.#w#.#ll#.", ".#l#..#w#..#l#.", "#ll#.#www#.#ll#", "#l###w#w#w###l#", "#lwwwwwwwwwwwl#", "#l###w#w#w###l#", "#ll#.#www#.#ll#", ".#l#..#w#..#l#.", ".#ll#.#w#.#ll#.", "..#ll##w##ll#..", "...##lllll##...", ".....#####....."],
  clover: ["...###...###...", "..#wll#.#wll#..", ".#wlllm#wlllm#.", ".#llllm#llllm#.", ".#lllmmlllmmm#.", "..#mmmlwlmmm#..", "...###wlw###...", "..#wllmwlwll#..", ".#wlllm#wlllm#.", ".#llllm#llllm#.", ".#llmm###llmm#.", "..#mm##m##mm#..", "...##.#m#.##...", ".......#m##....", "........##....."],
  moon:   [".....#####.....", "...##wwl##.....", "..#wwl##.......", ".#wwl#....#....", ".#wl#....#w#...", "#wwl#...#www#..", "#wll#....#w#...", "#wll#.....#....", "#wll#..........", "#wlll#.......#.", ".#llm#......#l#", ".#lllm##..##l#.", "..#llmmm##lm#..", "...##mmmmm##...", ".....#####....."],
  fist:   ["...............", "...##.##.##....", "..#ww#wl#wl##..", "..#wl#wl#wl#l#.", "..#wl#wl#wl#l#.", "..#ll#ll#ll#l#.", ".##ll#ll#ll#m#.", "#wl##########..", "#wllllllllmm#..", "#lllllllllmm#..", ".#llllllmmm#...", "..#llllmmm#....", "...#mmmmmm#....", "...#dddddd#....", "...########...."],
  lotus:  [".......#.......", "......#w#......", ".....#www#.....", "..#..#wlw#..#..", ".#w##wlllw##w#.", ".#wl#wlllw#lw#.", ".#wll#lll#llw#.", "#.#wll#l#llw#.#", "#w##wll#llw##w#", "#wll##lll##llw#", ".#wlll###lllw#.", "..#mlllllllm#..", "...##mmmmm##...", ".....#####.....", "..............."],
  runeblade: [".......#.......", "......#w#......", ".....#wlm#.....", ".....#wlm#.....", ".#...#w#m#...#.", "#l#..#wlm#..#l#", ".#l#.#w#m#.#l#.", "..#..#wlm#..#..", ".....#w#m#.....", "..#..#wlm#..#..", ".#l###wlm###l#.", ".#mllllllllmm#.", "..####dmd####..", ".....#dmd#.....", "......###......"],
  shades: ["......###......", ".....#lll#.....", "..##.#w#w#.##..", ".#dd##lll##dd#.", ".#w#d#lll#d#w#.", ".#ddd#####ddd#.", "..##lllllll##..", ".#dlllwwwllld#.", ".#d#lllwlll#d#.", ".#d#lllllll#d#.", "..#.#mm#mm#.#..", "....#mm#mm#....", "...#mm#.#mm#...", "...#dd#.#dd#...", "...###...###..."],
  skull: ["....#######....", "..##wwwwwww##..", ".#wwwwwwwwwwl#.", "#wwwwwwwwwwwll#", "#ww###www###ll#", "#w##d##w##d##l#", "#w##d##w##d##l#", "#ww###www###ll#", ".#wwww#d#wwwl#.", "..##wwwwwwl##..", "...#w#w#w#l#...", "...#w#w#w#l#...", "...#########...", "...............", "..............."],
  heart:  ["...............", "..###.....###..", ".#lww#...#mmm#.", "#lwwwl#.#mmmmd#", "#wwwwll#mmmmmd#", "#wwwlll#mmmmdd#", "#llllll#mmmmdd#", "#lllll#mmmmmdd#", ".#llll#mmmmdd#.", "..#lll#mmmdd#..", "...#lll#mdd#...", "....#ll#dd#....", ".....#l#d#.....", "......#d#......", ".......#......."],
  triad:  [".......#.......", "......#w#......", ".....#wwl#.....", ".....#wll#.....", ".....#lll#.....", "......###......", "...#...#...#...", "..#.#.#w#.#.#..", "....##www##....", "...#lw#w#lm#...", "..#wwl###lmm#..", ".#wwll#.#lmmd#.", ".#wlll#.#mmdd#.", "..#ll#...#dd#..", "...##.....##..."],
  plate:  ["...##.....##...", "..#ww##.##ll#..", ".#wwwwl#lllmm#.", ".#wwwwwlllmmm#.", ".#wwwwwlllmmm#.", "..#wwwwlllmm#..", "..#lwww#llmm#..", "..#lww#w#lmm#..", "..#lwww#llmd#..", "..#llwwlllmd#..", "..#####l#####..", "..#llwwlllmd#..", "..#llwwlllmd#..", "...##llllm##...", ".....#####....."],
  scroll: ["..##########...", ".#wwwwwwwwwl#..", "#wl#wwwwwww#l#.", "#ll#w#####w###.", ".###wwwwwww#...", "...#w####ww#...", "...#wwwwwww#...", "...#w#####w#...", "...#wwwwwww#...", "...#ww##www#...", "...#w#mm#ww#...", ".###w#mm#ww###.", "#lwwww##wwwwwl#", "#llwwwwwwwwwll#", ".#############."],
  mountain: [".......#.......", "......#w#......", ".....#www#.....", "....#wwwww#....", "....#wlwll#....", "...#lwllllm#...", "..#wllllllmm#..", "..#lllwlllmm#..", ".#wlllwllmmmm#.", ".#llllllmmmmm#.", "#wlllllmmmmmmd#", "#lllwllmmmdmmd#", "#llllmmmmmmmdd#", "#mmmmmmmdddddd#", "###############"],
  heartspear: [".......#.......", "......#w#......", ".....#www#.....", ".....#wlm#.....", "..##..#l#..##..", ".#ww#.#l#.#ww#.", "#wwww##l##wwwl#", "#wwwwww#wwwwll#", "#wwwwww#wwwlll#", ".#wwwww#wwlll#.", "..#wwww#wlll#..", "...#www#lll#...", "....#ww#ll#....", ".....##m##.....", "......###......"],
  scales: [".......#.......", "......#w#......", ".#####www#####.", "#wwwwwwlwwwwww#", ".#w###wlw###w#.", ".#w#.#wlw#.#w#.", "#w#w##wlw##w#w#", "#w#w##wlw##w#w#", "#wwww#wlw#wwww#", ".#ll##wlw##ll#.", "..##.#wlw#.##..", ".....#wlw#.....", "....##wlw##....", "...#wwwlwww#...", "...#########..."],
  infinity: ["...............", "...............", "..####...####..", ".#wwww#.#llll#.", "#ww##ww#ll##ll#", "#w#..#wwl#..#l#", "#w#...#w#...#l#", "#w#...#w#...#l#", "#w#..#lww#..#l#", "#ww##ll#ww##ll#", ".#wwll#.#wwll#.", "..####...####..", "...............", "...............", "..............."],
  leaf:   ["...........##..", ".......####w#..", ".....##lllww#..", "...##llllwwl#..", "..#lllllwwll#..", ".#llllllwlll#..", ".#llllwwllll#..", "#lllllwlllm#...", "#llllwllllm#...", "#lllwllllm#....", ".#lwlllmm#.....", ".#wlmmm##......", "#w####.........", "#m#............", ".#............."],
};
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 40, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights(), g = scale2x(G[o.glyph]), POP = 0.24;
  const S = []; for (let i = 0; i < 20; i++) { const a = R.range(0, TAU); S.push({ x: Math.cos(a) * R.range(15, 27), b: Math.sin(a), t: 0.1 + R.range(0, 0.45), v: R.range(95, 190), l: R.range(9, 24) }); }
  let t = 0, popped = false;
  const streaks = (p, back) => { for (const s of S) { if ((s.b < 0) !== back) continue; const a = t - s.t; if (a < 0 || a > 0.5) continue; const k = a / 0.5, y = s.b * 8 - a * s.v, L = s.l * Math.sin(Math.PI * Math.min(1, k + 0.15)); p.line(s.x, y, s.x, y + L, (u) => C[(u < 0.25 ? 7 : u < 0.6 ? 5 : 4) - (back ? 1 : 0)], (u) => (1.2 - u) * (1.3 - k * 1.2)); p.light(s.x, y, C[4], 0.6 * (1 - k)); } };
  const ring = (p, half) => {
    if (t < 0.12) band(p, 0, 0, 46 - 20 * ease.inQuad(t / 0.12), 0.45, 2, 0.9, [C[3], C[4], C[5], C[7]], half);
    const a = t - 0.12; if (a > 0 && a < 0.8) { const k = a / 0.8; band(p, 0, 0, 26 + 3 * k, 0.45, a < 0.06 ? 6 : 3 * (1 - k) + 1, 1.2 - 1.2 * k, [C[2], C[3], C[5], C[7]], half); const q = a / 0.4; if (q < 1) band(p, 0, 0, 26 + 22 * ease.outCubic(q), 0.45, 3 * (1 - q) + 1, 1 - q, [C[2], C[3], C[4], C[6]], half); }
  };
  return {
    update(dt) { t += dt; if (!popped && t >= POP) { popped = true; lights.add(0, -70, 46, C[4], 0.6, 0.35); lights.add(0, 0, 50, C[3], 0.4, 0.5); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + R.range(-0.2, 0.2), v = R.range(70, 170); ps.spawn(P.SPARK, Math.cos(a) * 9, -70 + Math.sin(a) * 9, Math.cos(a) * v, Math.sin(a) * v, R.range(0.15, 0.35)); } for (let i = 0; i < 7; i++) ps.spawn(P.STAR, R.range(-24, 24), R.range(-60, -8), 0, -R.range(10, 26), R.range(0.35, 0.7), C[6], R.range(1.5, 3), R.range(0, 0.4)); } ps.update(dt); lights.update(dt); },
    drawBack(p) { ring(p, (a) => Math.sin(a) < 0); streaks(p, true); },
    draw(p) {
      ring(p, (a) => Math.sin(a) >= 0); streaks(p, false);
      const a = t - POP; if (a >= 0) {
        const k = clamp((a - 0.72) / 0.45), y = -74 - 5 * (1 - Math.exp(-a * 5)) - k * 6, s = 1, hot = a < 0.07;
        if (k < 1) { const pal = hot ? { "#": C[5], d: WHITE, m: WHITE, l: WHITE, w: WHITE } : { "#": C[1], d: C[3], m: C[4], l: C[5], w: C[7] };
          p.sprite(g, pal, Math.round(-15 * s), Math.round(y - 15 * s), { scale: s, a: 1.25 - k * 1.25 });
          if (!hot) p.glow(0, y, 22, C[4], 0.35 * (1 - k)); const sh = (a - 0.12) / 0.2; if (sh > 0 && sh < 1) sparkle(p, -10 + sh * 20, y - 9 + sh * 8, 8 * Math.sin(sh * Math.PI), WHITE, C[6], 0.4); }
        const q = a / 0.22; if (q < 1) p.ring(0, y, 15 + 18 * ease.outCubic(q), 2.2 * (1 - q) + 0.6, C[6], 1.2 - q);
      }
      ps.draw(p); lights.draw(p);
    },
  };
}
