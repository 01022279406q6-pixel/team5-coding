import { Particles, Lights, P, Rng, fit, clamp, band, sparkle, TAU, WHITE } from "../../core/index.js";
export const meta = { name: "Lance fall", desc: "One great lance drops on a long streak, cracks the floor with a ring of light, quivers upright and dissolves upward.", tags: ["spear", "rain", "sky", "impact", "one-shot"], size: [150, 210], origin: [70, 180], duration: 1.1, loop: false, fps: 24, bg: "ground",
  options: { palette: ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff", "#ffffff"], seed: 4 } };
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 40, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights(), HIT = 0.2, DX = -0.16, L = 92; let t = 0, hit = false;
  const lance = (p, x, y, q, al) => {   // tip at (x, y), shaft up
    const at = (d, s) => [x - DX * d + q * d / L + s, y - d];
    for (let d = 0; d < L; d++) { const w = d < 26 ? 1 + 5.2 * Math.sin(Math.min(1, d / 26) * Math.PI * 0.62) * (d > 21 ? 0.8 : 1) : d < 31 ? 5.5 - Math.abs(d - 28) : 1.7; if (al < 1 && d > L * al * 1.15) break;
      for (let s = -Math.round(w); s <= Math.round(w); s++) { const [a, b] = at(d, s), e = Math.abs(s) >= Math.round(w) - 0.1; p.px(a, b, d < 26 ? (e ? C[2] : s < 0 ? C[7] : s === 0 ? C[4] : C[5]) : d < 31 ? (e ? C[1] : C[6]) : (s < 0 ? C[5] : s === 0 ? C[4] : C[2])); } }
  };
  return {
    update(dt) { t += dt; if (!hit && t >= HIT) { hit = true; lights.add(0, -6, 60, C[4], 0.8, 0.35); for (let i = 0; i < 20; i++) { const b = R.range(-2.9, -0.25), v = R.range(70, 260); ps.spawn(P.SPARK, 0, -2, Math.cos(b) * v, Math.sin(b) * v, R.range(0.15, 0.4)); } for (let i = 0; i < 6; i++) ps.spawn(P.DUST, R.range(-10, 10), -2, R.range(-46, 46), R.range(-20, -5), R.range(0.35, 0.6), 0xff789ab8, 1); }
      if (t > 0.6 && t < 0.95) ps.spawn(P.STAR, R.range(-8, 8), R.range(-84, -10), 0, -R.range(20, 50), R.range(0.2, 0.35), C[6], R.range(1, 2.4), 0); ps.update(dt); lights.update(dt); },
    draw(p) { const a = t - HIT;
      if (a < 0) { const d = -a * 900; for (const s of [-3, 0, 3]) p.line(-DX * (d + 60) + s, -d - 60, -DX * (d + 170) + s, -d - 170, (u) => C[u < 0.3 ? 7 : u < 0.6 ? 5 : 4], (u) => 1.1 - u); lance(p, -DX * d, -d, 0, 1); }
      else { if (a < 0.34) { const q = a / 0.34; band(p, 0, 0, 8 + 44 * (1 - (1 - q) ** 3), 0.45, 5 * (1 - q) + 1, 1.2 - q, [C[2], C[3], C[5], C[7]]); }
        const k = clamp((a - 0.42) / 0.34); if (k < 1) lance(p, 0, 5, Math.sin(a * 60) * 7 * Math.exp(-a * 9), 1 - k); if (a < 0.1) sparkle(p, 0, -4, 22 * (1 - a / 0.1), WHITE, C[5], 0.6); }
      ps.draw(p); lights.draw(p); },
  };
}
