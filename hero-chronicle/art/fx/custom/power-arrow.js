import { fit, sparkle, TAU, WHITE } from "../../core/index.js";
import * as arrow from "../projectiles/arrow.js";
export const meta = { name: "Power arrow", desc: "An arrow wound in two ribbons of light, a shock cone standing on its head.", tags: ["projectile", "arrow", "loop"], size: [128, 44], origin: [104, 22], duration: 0.6, loop: true, fps: 30, bg: "sky",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], turns: 2, seed: 3 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 8), w = (TAU * t) / meta.duration;
  // two ribbons winding back along the shaft; the far half of each turn is dark and thin
  for (let s = 0; s < 2; s++) for (let x = 4; x > -92; x--) {
    const u = (4 - x) / 96, a = x * 0.19 + w * o.turns + s * Math.PI, y = Math.sin(a) * (2 + 9 * Math.pow(u, 0.6)), near = Math.cos(a) > 0;
    const k = (1 - u) * 1.35;
    p.dot(x, y, near ? C[u < 0.25 ? 7 : u < 0.55 ? 6 : 5] : C[3], k); if (near && u < 0.6) p.dot(x, y + 1, C[4], k);
    if (near && x % 7 === 0) p.light(x, y, C[4], 0.5 * (1 - u));
  }
  arrow.draw(p, t, { ...arrow.meta.options, palette: [C[2], C[4], C[6], C[7]], steel: [C[2], C[4], C[6], C[7]], seed: o.seed });
  // the shock cone
  for (let i = 0; i < 3; i++) { const q = 3 - i * 6, h = 4 + i * 4 + Math.sin(w * 2 + i) * 0.6; for (let y = -h; y <= h; y += 1) { const x = q + 5 - (y * y) / (6 + i * 5); if (Math.abs(y) > 1.5) p.dot(x, y, C[7 - i], (1 - i * 0.3) * (1 - Math.abs(y) / (h + 2))); } }
  sparkle(p, 2, 0, 5 + 2 * Math.sin(w * 2), WHITE, C[5], 0.4); p.glow(-6, 0, 26, C[4], 0.4);
}
