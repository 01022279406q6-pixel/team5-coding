import { Particles, Lights, P, Rng, fit, clamp, ease, sparkle, WHITE, TAU } from "../../core/index.js";
import { fistSd, fistLine } from "./_shapes.js";
export const meta = { name: "Fist flurry", desc: "A wall of punches: fists of light burst out one over another in front of the fighter, each on a streak, each ending in a crack of a star.", tags: ["melee", "fist", "flurry", "one-shot"], size: [180, 112], origin: [44, 84], duration: 1, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1f0b10", "#4a1118", "#8c1d1c", "#cc3a1a", "#f2701f", "#ffae35", "#ffe27a", "#fff8d6"], hits: 9, span: 0.6, size: 1.35, reach: 66, seed: 4 } };
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 0, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights();
  const F = []; for (let i = 0; i < o.hits; i++) { const last = i === o.hits - 1; F.push({ t: (i / o.hits) * o.span, y: last ? -26 : -26 + (i % 2 ? 1 : -1) * R.range(3, 20), x: o.reach * (last ? 1.12 : R.range(0.66, 1)), s: o.size * (last ? 1.75 : R.range(0.8, 1.15)), hit: false }); }
  let t = 0;
  return {
    update(dt) { t += dt; for (const f of F) if (!f.hit && t > f.t + 0.05) { f.hit = true; lights.add(f.x, f.y, 34 * f.s, C[4], 0.5, 0.18); for (let i = 0; i < 6; i++) { const a = R.range(-1.2, 1.2), v = R.range(90, 260); ps.spawn(P.SPARK, f.x + 6, f.y, Math.cos(a) * v, Math.sin(a) * v, R.range(0.12, 0.3)); } } ps.update(dt); lights.update(dt); },
    draw(p) {
      for (const f of F) { const a = t - f.t; if (a < 0 || a > 0.26) continue;
        const go = ease.outCubic(clamp(a / 0.055)), x0 = 12 + (f.x - 12) * go, k = clamp((a - 0.09) / 0.15), S = f.s;
        for (let j = -2; j <= 2; j++) { const y = f.y + j * 2.4 * S, L = (26 + 14 * ((j + 3) % 3)) * S * (1 - k); if (L > 2) p.line(x0 - 4, y, Math.max(8, x0 - L), y, (u) => C[u < 0.3 ? 6 : u < 0.65 ? 5 : 4], (u) => (1 - k) * (1.2 - u)); }
        const s = S * (1 - 0.75 * k * k), E = 14 * s;   // 사라질 때는 흐려지는 대신 줄어듦
        if (k < 1) p.shade(x0 - E, f.y - E, x0 + E, f.y + E, (x, y, out) => { const lx = x - x0, ly = y - f.y, d = fistSd(lx, ly, s); if (d > 1) return; out.a = 1; const lit = fistSd(lx + 1.6, ly + 2, s); out.c = d > 0 ? C[1] : a < 0.035 ? WHITE : fistLine(lx, ly, s) ? C[3] : lit > -0.4 ? C[7] : ly > 2.4 * s ? C[4] : ly > -1 * s ? C[5] : C[6]; });
        if (a > 0.045 && a < 0.17) { const q = (a - 0.045) / 0.125, cx = f.x + 8 * S; sparkle(p, cx, f.y, 13 * S * (1 - q * 0.6), WHITE, C[5], 0.4); const r = (5 + 13 * q) * S; for (let b = -1.25; b <= 1.25; b += 1 / r) p.dot(cx - 4 * S + Math.cos(b) * r * 0.55, f.y + Math.sin(b) * r, C[q < 0.5 ? 7 : 5], 1.3 * (1 - q)); }
      }
      ps.draw(p); lights.draw(p);
    },
  };
}
