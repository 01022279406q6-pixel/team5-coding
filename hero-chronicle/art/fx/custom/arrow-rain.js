import { Particles, Bits, Lights, P, B, Rng, fit, clamp, band, crystal, sparkle, TAU, WHITE } from "../../core/index.js";
export const meta = { name: "Arrow rain", desc: "A sheaf of shafts comes down over an area: white streaks, a puff and a flick of sparks at each foot, the shafts left quivering in the floor.", tags: ["rain", "arrow", "ice", "aoe", "one-shot"], size: [252, 200], origin: [126, 142], duration: 1.1, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], kind: "arrow", count: 14, radius: 58, span: 0.26, seed: 6 } };
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ice = o.kind === "ice", ps = new Particles({ rng: R, ground: () => 60, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights();
  const A = []; for (let i = 0; i < o.count; i++) { const a = i * 2.4 + R.range(-0.4, 0.4), r = o.radius * Math.sqrt((i + 0.5) / o.count); A.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.5, t: 0.09 + R.range(0, o.span), l: R.range(15, 20), w: R.range(3.5, 5.5), h: R.range(17, 28), lean: R.range(-4, 4), hit: false }); }
  A.sort((a, b) => a.y - b.y); const DX = -0.28; let t = 0;
  return {
    update(dt) { t += dt; for (const f of A) if (!f.hit && t >= f.t) { f.hit = true; lights.add(f.x, f.y - 4, ice ? 30 : 20, C[4], 0.45, 0.22);
        for (let i = 0; i < (ice ? 7 : 4); i++) { const b = R.range(-2.8, -0.3), v = R.range(50, 190); ps.spawn(P.SPARK, f.x, f.y - 2, Math.cos(b) * v, Math.sin(b) * v, R.range(0.12, 0.3)); }
        for (let i = 0; i < 2; i++) ps.spawn(ice ? P.VAPOUR : P.DUST, f.x + R.range(-4, 4), f.y - 2, R.range(-22, 22), R.range(-14, -4), R.range(0.3, 0.5), ice ? C[5] : 0xff789ab8, 0.8); } ps.update(dt); lights.update(dt); },
    draw(p) {
      for (const f of A) { const a = t - f.t;
        if (a < 0) { const d = -a * 1250; if (d > 90 + f.y + 0) continue; const x = f.x - DX * d, y = f.y - d;   // coming down on a long streak
          p.line(x, y, x - DX * 46, y - 46, (u) => C[u < 0.3 ? 7 : u < 0.6 ? 5 : 4], (u) => 1.1 - u); p.line(x + 1, y, x + 1 - DX * 22, y - 22, C[6]); if (ice) { p.line(x - 1, y - 2, x - 1 - DX * 18, y - 20, C[4]); p.tri(x - 2.5, y - 14, x + 3.5, y - 14, x, y, C[6]); } continue; }
        const k = clamp((a - 0.42) / 0.3); if (k >= 1) continue;
        if (a < 0.2) { const q = a / 0.2; band(p, f.x, f.y, 3 + 13 * q, 0.45, 2, 1.1 - q, [C[3], C[4], C[6]]); }
        if (ice) { crystal(p, f.x, f.y + 1, f.h * (1 - k), f.w, f.lean, C, { a: 1 - k, white: a < 0.05 ? 1 : 0 }); crystal(p, f.x + 5, f.y + 2, f.h * 0.5 * (1 - k), f.w * 0.7, f.lean + 4, C, { a: 1 - k }); }
        else { const q = Math.sin(a * 70) * 2.2 * Math.exp(-a * 11), L = f.l, tx = f.x - DX * L + q, ty = f.y - L, al = 1.2 - k * 1.2; p.line(f.x, f.y, tx, ty, (u) => (u > 0.7 ? C[7] : C[a < 0.06 ? 7 : 3]), al); p.line(f.x + 1, f.y, tx + 1, ty, (u) => (u > 0.7 ? C[5] : C[1]), al); for (let j = 0; j < 3; j++) { p.dot(tx - 1.5, ty + j * 2, C[6], al); p.dot(tx + 2.5, ty + j * 2, C[4], al); } }
        if (a < 0.08) sparkle(p, f.x, f.y - 3, 7 * (1 - a / 0.08), WHITE, C[5], 0.4); }
      ps.draw(p); lights.draw(p);
    },
  };
}
