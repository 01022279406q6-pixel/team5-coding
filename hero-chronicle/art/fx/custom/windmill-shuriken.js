import { fit, TAU, WHITE, clamp } from "../../core/index.js";
export const meta = { name: "Windmill shuriken", desc: "A four-bladed throwing star spinning flat out, its hooked blades lit along the leading edge, ripped air wheeling off the tips.", tags: ["projectile", "shuriken", "ninja", "loop"], size: [84, 72], origin: [42, 36], duration: 0.4, loop: true, fps: 30, bg: "sky",
  options: { palette: ["#0c0e14", "#1c2230", "#2e3648", "#4a5468", "#7e8aa0", "#b4c0d4", "#e4ecf8", "#ffffff"], wind: ["#1c3a6a", "#4a8ad0", "#b0e0ff"], size: 22, seed: 3 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 8), W = fit(o.wind, 3), R = o.size, th = (TAU / 2) * (t / meta.duration), Q = TAU / 4, hub = R * 0.27, E = Math.ceil(R + 9);
  p.shade(-E, -E, E, E, (x, y, out) => {
    const r = Math.hypot(x, y); if (r > R + 8) return;
    const sw = r / R, a = Math.atan2(y, x) - th + sw * 0.55, q = (((a / Q) % 1) + 1) % 1;   // blades sweep back as they go out
    if (r < hub) { if (r < hub * 0.42) return; out.c = r > hub - 1.3 ? C[1] : y < 0 ? C[5] : C[3]; out.a = 1; return; }
    const lim = clamp((r - hub) / (R - hub)), w = 0.52 * Math.pow(1 - lim, 0.75);   // blade width falls to a point
    if (r <= R && q < w) { const px = q * Q * r, back = (w - q) * Q * r; out.c = px < 1.4 ? WHITE : back < 1.2 ? C[1] : px < (w * Q * r) * 0.45 ? C[5] : C[3]; out.a = 1; return; }
    // air torn off behind every tip
    if (r > R * 0.8) { const lag = 1 - q; if (Math.abs(r - R * 1.02 - 2 * lag) < 0.9 && lag < 0.62) { out.c = lag < 0.2 ? W[2] : lag < 0.4 ? W[1] : W[0]; out.a = 1.1 - lag * 1.6; } }
  });
  p.glow(0, 0, R * 1.3, W[1], 0.28);
}
