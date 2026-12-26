import { Particles, Lights, P, Rng, fit, TAU, band, sparkle, WHITE } from "../../core/index.js";
export const meta = { name: "Coin fall", desc: "A handful of fat coins streaks down, slams the floor in a ring of light and bounces out spinning.", tags: ["coins", "rain", "impact", "one-shot"], size: [170, 200], origin: [85, 165], duration: 1.1, loop: false, fps: 24, bg: "ground", options: { palette: ["#40280a", "#7a4c0c", "#c08018", "#f0b830", "#ffe27a", "#fff8d0"], seed: 5, count: 15 } };
export function create(o) {
  const C = fit(o.palette, 6), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 40, sparks: [C[5], C[4], C[3], C[2]] }), L = new Lights(), HIT = 0.22, S = []; let t = 0, hit = false;
  for (let i = 0; i < o.count; i++) { const b = R.range(0, TAU), q = Math.sqrt(R.range(0, 1)) * 34; S.push({ x: Math.cos(b) * q, y: Math.sin(b) * q * 0.45, d: R.range(0, 0.1), vx: Math.cos(b) * R.range(20, 62), vy: Math.sin(b) * 12, vz: R.range(90, 175), r: R.range(5, 7.5), w: R.range(8, 16), f: R.range(0, TAU) }); }
  const coin = (p, x, y, r, a, al) => { const w = Math.max(1.4, Math.abs(Math.cos(a)) * r); p.shade(x - r - 3, y - r, x + r + 1, y + r, (X, Y, out) => { const u = (X - x) / w, v = (Y - y) / r, d = Math.hypot(u, v); if (d > 1) { if (Math.hypot((X - x + 2) / w, v) > 1) return; out.c = C[1]; out.a = al; return; } out.a = al; out.c = d > 0.84 ? C[1] : Math.abs(u) + Math.abs(v) < 0.4 ? C[5] : u + v < -0.2 ? C[4] : C[3]; }); };
  return {
    update(dt) { t += dt; if (!hit && t >= HIT) { hit = true; L.add(0, -6, 62, C[3], 0.8, 0.35); for (let i = 0; i < 22; i++) { const b = R.range(-3, -0.14), v = R.range(80, 260); ps.spawn(P.SPARK, R.range(-20, 20), -2, Math.cos(b) * v, Math.sin(b) * v, R.range(0.15, 0.4)); } } ps.update(dt); L.update(dt); },
    draw(p) { const h = t - HIT; if (h > 0 && h < 0.4) { const q = h / 0.4; band(p, 0, 0, 14 + 52 * (1 - (1 - q) ** 3), 0.45, 6 * (1 - q) + 1, 1.2 - q, [C[1], C[2], C[4], C[5]]); }
      for (const s of S) { const a = t - HIT - s.d; if (a < 0) { const d = -a * 760; if (d > 170) continue; p.line(s.x, s.y - d - 8, s.x, s.y - d - 50, (u) => C[u < 0.4 ? 5 : 3], (u) => 0.95 - u); coin(p, s.x, s.y - d, s.r, s.f + t * s.w, 1); }
        else { const z = s.vz * a - 260 * a * a, k = a / 0.75; if (k > 1) continue; const g = z > 0 ? z : 0; coin(p, s.x + s.vx * Math.min(a, 0.42), s.y + s.vy * a - g - 3, s.r, s.f + (g ? t * s.w : 0.4), k > 0.65 ? (1 - k) / 0.35 : 1); if (a < 0.07) sparkle(p, s.x, s.y - 3, 9, WHITE, C[4], 0.5); } }
      ps.draw(p); L.draw(p); } };
}
