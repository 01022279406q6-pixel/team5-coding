import { Particles, Lights, P, Rng, fit, clamp, ease, band, sparkle, smooth, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Golden bell", desc: "A great bell of light drops over the monk and tolls: a white flash, ring after ring rolling out over the floor, the bell shivering and thinning away.", tags: ["bell", "monk", "aoe", "one-shot"], size: [236, 182], origin: [118, 124], duration: 1.3, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], radius: 100, seed: 2 } };
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R, ground: () => 0, sparks: [C[7], C[6], C[5], C[4]] }), lights = new Lights(), LAND = 0.1; let t = 0, hit = false;
  const H = 72, W = (v) => 29 * Math.pow(clamp(v / 0.3), 0.4) + 3 * v + (v > 0.9 ? (v - 0.9) * 30 : 0);   // half width from the crown (v = 0) to the lip
  const rings = (p, half) => { for (let i = 0; i < 3; i++) { const a = t - LAND - i * 0.15; if (a < 0 || a > 0.6) continue; const q = a / 0.6, r = 24 + (o.radius - 24) * ease.outCubic(q); band(p, 0, 0, r, 0.5, 7 * (1 - q) + 1.5, (1.25 - q * 1.25) * (1 - i * 0.18), [C[2], C[3], C[4], C[5], C[7]], half); } };
  return {
    update(dt) { t += dt; if (!hit && t >= LAND) { hit = true; lights.add(0, -30, 110, C[4], 0.7, 0.45); for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), v = R.range(120, 300); ps.spawn(P.SPARK, Math.cos(a) * 28, -4 + Math.sin(a) * 9, Math.cos(a) * v, Math.sin(a) * v * 0.45 - R.range(20, 90), R.range(0.2, 0.5)); } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ps.spawn(P.DUST, Math.cos(a) * 30, Math.sin(a) * 11, Math.cos(a) * 70, Math.sin(a) * 22, R.range(0.3, 0.6), 0xff88b0d0, 1); } } ps.update(dt); lights.update(dt); },
    drawBack(p) { rings(p, (g) => Math.sin(g) < 0); },
    draw(p) {
      const a = t - LAND, drop = a < 0 ? (1 - Math.pow(t / LAND, 2)) * -60 : 0, fade = smooth(0.35, 0.95, a), sh = a > 0 ? Math.sin(a * 85) * 2 * Math.exp(-a * 7) : 0, flash = a >= 0 && a < 0.05;
      if (fade < 1) p.shade(-46, -H - 4 + drop, 46, 6 + drop, (x, y, out) => {
        const v = (y - drop + H) / H; if (v < 0 || v > 1.02) return; const w = W(v), q = (x - sh * (1 - v)) / w; if (Math.abs(q) > 1) return;
        const e = (1 - Math.abs(q)) * w, al = 1 - fade;
        if (flash) { out.c = e < 3 ? C[6] : WHITE; out.a = 0.95; return; }
        if (e < 1.4 || v < 0.025) { out.c = q < 0 ? WHITE : C[5]; out.a = al * 1.2; return; }
        const bandAt = Math.abs(v - 0.3) < 0.018 || Math.abs(v - 0.7) < 0.018 || Math.abs(v - 0.88) < 0.015 || v > 0.985; if (bandAt) { out.c = q < 0.2 ? C[6] : C[4]; out.a = al * 1.1; return; }
        const stud = v > 0.36 && v < 0.64 && Math.abs(((q * 1.4 + 9) * 2) % 1 - 0.5) < 0.12 && Math.abs(((v * 18) % 2) - 1) < 0.4; if (stud) { out.c = C[6]; out.a = al; return; }
        p.blend(x, y, q < -0.55 ? C[5] : q < -0.25 ? C[6] : q < 0.4 ? C[4] : C[3], al * (q > -0.55 && q < -0.3 ? 0.6 : 0.4)); out.a = 0; });
      if (fade < 1) { p.ring(0, -H - 5 + drop, 5, 3, C[5], 1 - fade); }
      rings(p, (g) => Math.sin(g) >= 0);
      if (a >= 0 && a < 0.16) sparkle(p, -14, -52, 16 * (1 - a / 0.16), WHITE, C[5], 0.6);
      ps.draw(p); lights.draw(p);
    },
  };
}
