import { fit, clamp, TAU, WHITE, tileFbm, cycle } from "../../core/index.js";
export const meta = { name: "Blade wave", desc: "A crescent of force flying right, white along its edge, its back torn into licks that stream away.", tags: ["projectile", "wave", "slash", "loop"], size: [96, 80], origin: [64, 40], duration: 0.6, loop: true, fps: 30, bg: "sky",
  options: { palette: ["#0f0a18", "#2c1a4a", "#432468", "#6a34a8", "#9a54e0", "#cf9cff", "#f4e4ff", "#ffffff"], core: null, half: 26, thick: 11, licks: 26, seed: 4 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 8), H = o.half, T = o.thick, ph = t / meta.duration, D = o.core ? fit(o.core, 3) : null;
  p.shade(-60, -38, 26, 38, (x, y, out) => {
    const v = y / H; if (Math.abs(v) > 1) return;
    const front = 14 - v * v * 26, th = T * Math.pow(1 - v * v, 0.7), d = front - x; if (d < 0) return;
    if (d <= th) { const q = d / Math.max(th, 1); out.c = d < 1.6 ? WHITE : D ? (q < 0.3 ? C[5] : D[q < 0.6 ? 2 : q < 0.85 ? 1 : 0]) : C[q < 0.25 ? 6 : q < 0.5 ? 5 : q < 0.78 ? 4 : 3]; out.a = 1; return; }
    // licks streaming off its back
    const u = (d - th) / (o.licks * (1 - Math.abs(v) * 0.55)); if (u > 1) return;
    const n = tileFbm(x * 0.07 + ph * 3, y * 0.16 + 9, 3, 0, o.seed, 2);
    const k = n - u * 0.5 + 0.02; if (k < 0.12) return;
    out.c = C[k > 0.42 ? 5 : k > 0.32 ? 4 : k > 0.22 ? 3 : 2]; out.a = 1;
  });
  cycle(t, meta.duration, 9, o.seed, 0.4, (age, life, r) => { const k = age / life, y = r.range(-H * 0.8, H * 0.8), x = 6 - (y * y) / 26 - k * r.range(26, 50); p.px(x, y + Math.sin(k * 6) * 2, C[k < 0.4 ? 6 : 4]); p.light(x, y, C[4], 0.4 * (1 - k)); });
  p.glow(4, 0, 34, C[4], 0.35);
}
