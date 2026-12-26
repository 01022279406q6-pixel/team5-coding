import { Particles, Lights, P, Rng, fit, clamp, ease, band, sparkle, smooth, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Dragon rise", desc: "A serpent dragon of light bursts from the floor and winds upward in a helix, horned head leading, spines along its back, sparks falling off it as its tail follows it out of sight.", tags: ["dragon", "rise", "one-shot"], size: [150, 250], origin: [75, 224], duration: 1.35, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1f0b10", "#4a1118", "#8c1d1c", "#cc3a1a", "#f2701f", "#ffae35", "#ffe27a", "#fff8d6"], turn: 1, radius: 40, height: 178, seed: 4 } };
const HEAD = ["..#.......#.....", "..##.....##.....", "...#w#..#w#.....", "...#lw##lw#.....", "..##lllllll##...", ".#llllllllllw##.", "#ll##lllll#dwww#", "#ll#w#lllllllll#", "#mlllllllm#####.", ".#mmmmmm#w#w#...", ".#lmmmm###......", "..##mmmllll##...", "....########...."];
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 0, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights(); let t = 0, em = 0, hit = false;
  const LEN = 0.78, at = (u) => { const a = u * TAU * 1.55 + (o.turn > 0 ? 0 : Math.PI), r = o.radius * (0.35 + 0.65 * Math.sin(Math.PI * clamp(u * 0.92 + 0.08))); return { x: Math.sin(a) * r, z: Math.cos(a), y: -u * o.height + Math.cos(a) * r * 0.24, a }; };
  const head = () => 1.9 * Math.pow(clamp(t / 1.22), 0.8);
  return {
    update(dt) { t += dt; ps.update(dt); lights.update(dt); if (!hit) { hit = true; lights.add(0, 0, 70, C[4], 0.6, 0.3); for (let i = 0; i < 22; i++) { const a = R.range(0, TAU), v = R.range(80, 220); ps.spawn(P.SPARK, Math.cos(a) * 14, -2 + Math.sin(a) * 5, Math.cos(a) * v, -R.range(60, 230), R.range(0.25, 0.55)); } }
      em += dt; while (em > 0.018) { em -= 0.018; const u = head() - R.range(0, LEN * 0.8); if (u > 0 && u < 1.05) { const q = at(u); ps.spawn(P.SPARK, q.x, q.y, R.range(-40, 40), R.range(-30, 50), R.range(0.18, 0.4)); } } },
    draw(p) {
      if (t < 0.5) { const q = t / 0.5; for (const h of [(g) => Math.sin(g) < 0, (g) => Math.sin(g) >= 0]) band(p, 0, 0, 14 + 46 * ease.outCubic(q), 0.4, 6 * (1 - q) + 1.4, 1.3 - q * 1.3, [C[2], C[3], C[5], C[7]], h); }
      const H = head(), seg = []; for (let i = 0; i <= 120; i++) { const u = H - (i / 120) * LEN; if (u < 0 || u > 1.06) continue; const q = at(u), k = i / 120, w = (k < 0.08 ? 6.5 + k * 40 : 9.7 * Math.pow(1 - (k - 0.08) / 0.92, 0.75)); seg.push({ x: q.x, y: q.y, z: q.z, w: Math.max(1, w), k, i }); }
      seg.sort((a, b) => a.z - b.z || b.i - a.i); const fadeTop = (y) => clamp((y + o.height * 1.04) / 26 + 0.25);
      for (const s of seg) { const near = s.z > -0.15, al = 1.3 * fadeTop(s.y); p.circle(s.x, s.y, s.w + 1.2, C[near ? 1 : 0], al); }
      for (const s of seg) { const near = s.z > -0.15, al = 1.3 * fadeTop(s.y); p.circle(s.x, s.y, s.w, C[near ? 3 : 2], al); p.circle(s.x - s.w * 0.22, s.y - s.w * 0.28, s.w * 0.66, C[near ? 4 : 3], al); if (near) { p.circle(s.x - s.w * 0.36, s.y - s.w * 0.42, s.w * 0.34, C[s.i % 6 < 3 ? 5 : 6], al); } if (near && s.i % 9 === 0 && s.w > 3) p.tri(s.x - 3, s.y - s.w + 1, s.x + 3, s.y - s.w + 1, s.x + (o.turn > 0 ? -3 : 3), s.y - s.w - 7, C[6], al); if (s.i % 10 === 0) p.light(s.x, s.y, C[4], 0.5); }
      if (H < 1.08) { const q = at(H), q2 = at(H + 0.02), left = q2.x < q.x, al = 1.4 * fadeTop(q.y); p.sprite(HEAD, { "#": C[1], w: C[7], l: C[5], m: C[4], d: WHITE }, Math.round(q.x - 16), Math.round(q.y - 17), { scale: 2, a: al, flip: left }); p.glow(q.x, q.y, 34, C[4], 0.45); }
      ps.draw(p); lights.draw(p);
    },
  };
}
