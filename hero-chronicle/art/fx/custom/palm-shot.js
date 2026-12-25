import { fit, TAU, WHITE, cycle, at } from "../../core/index.js";
import { palmSd } from "./_shapes.js";
export const meta = { name: "Palm shot", desc: "A great open palm of light driving right, ghosts of itself strung out behind, a pressure ring standing on it.", tags: ["projectile", "palm", "monk", "loop"], size: [112, 72], origin: [78, 38], duration: 0.6, loop: true, fps: 30, bg: "sky",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], size: 1.25, seed: 5 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 8), S = o.size, ph = t / meta.duration;
  for (let g = 3; g >= 1; g--) { const ox = -g * 12 - ph * 12 + 6, k = 1 - (g + ph) / 4.2, s = S * (1 - g * 0.05); if (k <= 0) continue; const E = 24 * s;
    p.shade(ox - E, -E, ox + E, E, (x, y, out) => { const d = palmSd(x - ox, y, s); if (Math.abs(d) < 0.75) { out.c = C[g === 1 ? 6 : g === 2 ? 5 : 3]; out.a = 1; } }); }
  const E = 26 * S;
  p.shade(-E, -E, E, E, (x, y, out) => { const d = palmSd(x, y, S); if (d > 1) return; if (d > -0.5) { out.c = d > 0.3 ? C[3] : WHITE; out.a = 1; return; }
    const lit = palmSd(x - 2, y - 2, S); out.c = d > -1.8 ? C[6] : lit > -1.5 ? C[4] : C[5]; out.a = 1;
    const b = Math.hypot(x, y - 6 * S); if (Math.abs(b - 5 * S) < 0.7) out.c = C[3]; else if (b < 2.2) out.c = WHITE; });   // the seal in the middle of the palm
  // the pressure ring, seen edge-on
  for (let i = 0; i < 2; i++) { const k = (ph + i / 2) % 1, r = 10 + 20 * k, x0 = 18 - k * 16; for (let a = 0; a < TAU; a += 1 / r) p.dot(x0 + Math.cos(a) * r * 0.26, Math.sin(a) * r, Math.cos(a) > 0 ? C[6] : C[4], 1.2 * (1 - k)); }
  cycle(t, meta.duration, 10, o.seed, 0.4, (age, life, r) => { const k = age / life, y = r.range(-20, 20), x = -6 - k * r.range(30, 60); p.line(x, y, x - 7 * (1 - k), y, at(C.slice(3), 1 - k)); });
  p.glow(0, 0, 40, C[4], 0.4);
}
