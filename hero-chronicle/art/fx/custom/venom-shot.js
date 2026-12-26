import { fit, TAU, cycle, WHITE } from "../../core/index.js";
export const meta = { name: "Venom shot", desc: "A wobbling gob of venom flying right, dripping and trailing bubbles.", tags: ["projectile", "poison", "loop"], size: [84, 44], origin: [60, 22], duration: 0.6, loop: true, fps: 20, bg: "sky", options: { palette: ["#0a140a", "#16300e", "#2c5812", "#549018", "#8ccc28", "#c4f050", "#f0ffb0"], seed: 2 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 7), a = (TAU * t) / meta.duration;
  cycle(t, 0.6, 12, o.seed, 0.6, (age, life, r) => { const k = age / life, x = -6 - k * 46, y = r.range(-6, 6) + k * k * 9, q = (1 - k) * r.range(2, 5.5); p.circle(x, y, q + 0.8, C[2]); p.circle(x, y, q, C[4]); if (q > 2) p.px(x - 1, y - 1, C[6]); });
  p.shade(-20, -13, 15, 13, (x, y, out) => { const n = Math.atan2(y, x), tail = x < 0 ? 1 + x * -0.045 : 1, r = 9.5 + Math.sin(n * 3 + a) * 1.1 + Math.sin(n * 2 - a * 2) * 0.8, d = Math.hypot(x < 0 ? x * 0.62 : x, y * tail) / r; if (d > 1) return; out.a = 1; out.c = d > 0.85 ? C[1] : d > 0.62 ? C[3] : x + y * 1.4 < -3 ? C[5] : C[4]; });
  p.circle(2, -3, 2, C[6]); p.px(1, -4, WHITE); p.circle(-4, 3, 1.4, C[2]); p.circle(5, 3, 1, C[2]); p.glow(0, 0, 18, C[4], 0.5);
}
