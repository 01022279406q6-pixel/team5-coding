import { Particles, Lights, P, Rng, fit, clamp, ease, band, sparkle, smooth, WHITE, TAU } from "../../core/index.js";
import { fistSd, fistLine, palmSd } from "./_shapes.js";
export const meta = { name: "Arm slam", desc: "A giant spirit hand comes down out of the air on a trail of light and hits the floor: a white flash, a ring of dust, the hand thinning away.", tags: ["fist", "palm", "slam", "one-shot"], size: [150, 190], origin: [75, 158], duration: 0.95, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], shape: "fist", scale: 3.1, tilt: 0.18, seed: 3 } };
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 0, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights(), LAND = 0.12, S = o.scale, palm = o.shape === "palm"; let t = 0, hit = false;
  const RY = palm ? 21 * S * 0.5 : 9 * S;   // how far the middle of the hand stands above the floor when it has landed
  const sd = palm ? (x, y) => palmSd(x, -y + 2, S * 0.92) : (x, y) => fistSd(y, -x, S);   // the palm falls fingers down, the fist knuckles down
  return {
    update(dt) { t += dt; ps.update(dt); lights.update(dt); if (!hit && t >= LAND) { hit = true; lights.add(0, -16, 80, C[4], 0.6, 0.3); for (let i = 0; i < 20; i++) { const a = R.range(0, TAU), v = R.range(110, 260); ps.spawn(P.SPARK, Math.cos(a) * 14, -3 + Math.sin(a) * 5, Math.cos(a) * v, Math.sin(a) * v * 0.4 - R.range(30, 130), R.range(0.18, 0.42)); } for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ps.spawn(P.DUST, Math.cos(a) * 20, Math.sin(a) * 7, Math.cos(a) * 60, Math.sin(a) * 20 - 6, R.range(0.3, 0.55)); } } },
    draw(p) {
      const a = t - LAND, k = clamp(t / LAND), drop = a < 0 ? -(1 - k * k) * 105 : 0, fade = smooth(0.2, 0.62, a), cy = -RY + drop, tilt = o.tilt * (1 - k * 0.6);
      if (a >= 0 && a < 0.5) { const q = a / 0.5, r = 16 + 48 * ease.outCubic(q); for (const h of [(g) => Math.sin(g) < 0, (g) => Math.sin(g) >= 0]) band(p, 0, 0, r, 0.42, 6 * (1 - q) + 1.4, 1.3 - q * 1.3, [C[2], C[3], C[5], C[7]], h); }
      for (let i = -4; i <= 4; i++) { const L = (60 + 34 * ((i + 5) % 3)) * (a < 0 ? 1 : Math.max(0, 1 - a / 0.16)); if (L > 3) p.line(i * 3.6 * S * 0.32, cy - 12, i * 3.6 * S * 0.32 - tilt * L, cy - 12 - L, (u) => C[u < 0.3 ? 6 : u < 0.65 ? 5 : 4], (u) => (1 - u) * 1.1); }
      if (fade < 1) { const E = 26 * S * 0.75, al = 1 - fade, ca = Math.cos(tilt), sa = Math.sin(tilt), flash = a >= 0 && a < 0.045;
        p.shade(-E, cy - E, E, cy + E, (x, y, out) => { const lx = x * ca + (y - cy) * sa, ly = -x * sa + (y - cy) * ca, d = sd(lx, ly); if (d > 1) return; if (flash) { out.c = d > -1.6 ? C[5] : WHITE; out.a = 1; return; }
          const lit = sd(lx + 2.4, ly + 2.8); out.a = al * 1.25; if (d > -0.6) { out.c = C[1]; return; } if (d > -2) { out.c = C[6]; return; }
          if (!palm && fistLine(ly, -lx, S)) { out.c = C[2]; return; } if (palm) { const b = Math.hypot(lx, ly - 4 * S * 0.5); if (Math.abs(b - 5.4 * S * 0.8) < 0.9) { out.c = C[7]; return; } if (b < 2.4 * S * 0.7) { out.c = C[6]; return; } }
          out.c = lit > -2.4 ? C[5] : d < -4.5 * S * 0.6 ? C[3] : C[4]; });
        p.glow(0, cy, 44, C[4], 0.35 * al); }
      if (a >= 0 && a < 0.13) sparkle(p, 0, -6, 30 * (1 - a / 0.13), WHITE, C[5], 0.6);
      ps.draw(p); lights.draw(p);
    },
  };
}
