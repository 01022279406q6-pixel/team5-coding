import { fit, TAU, cycle, WHITE, sparkle } from "../../core/index.js";
export const meta = { name: "Coin shot", desc: "A thick gold coin flicked through the air, turning on its edge, with glints falling behind.", tags: ["projectile", "coin", "loop"], size: [76, 34], origin: [58, 17], duration: 0.5, loop: true, fps: 24, bg: "sky", options: { palette: ["#40280a", "#7a4c0c", "#c08018", "#f0b830", "#ffe27a", "#fff8d0"], seed: 2 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 6), a = (TAU * t) / meta.duration, w = Math.max(1.6, Math.abs(Math.cos(a)) * 8), face = Math.cos(a) > 0;
  for (const y of [-4, 0, 4]) p.line(-10, y * 0.8, -40 + Math.abs(y) * 2, y * 0.8, (u) => C[u < 0.3 ? 4 : u < 0.6 ? 3 : 2], (u) => 0.95 - u);
  cycle(t, 0.5, 7, o.seed, 0.5, (age, life, r) => { const k = age / life; sparkle(p, -8 - k * 36, r.range(-6, 6) + k * 3, 3 * (1 - k), C[5], C[4], 0.3); });
  p.shade(-11, -9, 11, 9, (x, y, out) => { const u = x / w, v = y / 8, d = Math.hypot(u, v), e = Math.hypot((x + 2.2) / w, v); if (d > 1 && e > 1) return; out.a = 1; if (d > 1) { out.c = Math.round(y) % 2 ? C[1] : C[2]; return; } const star = Math.abs(u) + Math.abs(v) < 0.42; out.c = d > 0.86 ? C[1] : d > 0.7 ? C[4] : star && face ? C[5] : u + v < -0.3 ? C[4] : C[3]; });
  p.glow(0, 0, 14, C[3], 0.4); if (Math.abs(Math.cos(a)) > 0.93) sparkle(p, -2, -3, 6, WHITE, C[4], 0.5);
}
