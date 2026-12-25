import { fit, TAU, cycle, WHITE } from "../../core/index.js";
export const meta = { name: "Grenade shot", desc: "A launched grenade tumbling end over end, its fuse spitting, a thread of smoke behind.", tags: ["projectile", "grenade", "loop"], size: [80, 36], origin: [62, 18], duration: 0.6, loop: true, fps: 30, bg: "sky", options: { palette: ["#141a10", "#2a3a1e", "#48602e", "#6e8c42", "#a8c468"], seed: 2 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 5), a = (TAU * t) / meta.duration, c = Math.cos(a), s = Math.sin(a);
  cycle(t, 0.6, 9, o.seed, 0.6, (age, life, r) => { const k = age / life; p.disc(-6 - k * 44, r.range(-2, 2) - k * 4, 2 + k * 4, k < 0.3 ? 0xffa8a8b0 : 0xff706c78, 0.5 * (1 - k)); });
  p.shade(-9, -9, 9, 9, (x, y, out) => { const u = x * c + y * s, v = -x * s + y * c, d = Math.hypot(u / 7, v / 5.2); if (d > 1) return; out.c = d > 0.82 ? C[0] : Math.abs(u % 4) < 0.7 || Math.abs(v) < 0.6 ? C[1] : y < -1 ? C[4] : C[3]; if (u > 4.6) out.c = 0xff3a3aff; out.a = 1; });
  const fx = -c * 8, fy = -s * 8; p.circle(fx, fy, 1.6, WHITE); cycle(t, 0.3, 6, 7, 0.15, (age, life, r) => { const b = r.range(0, TAU), q = 2 + (age / life) * 6; p.px(fx + Math.cos(b) * q, fy + Math.sin(b) * q, 0xff4ac8ff); }); p.glow(fx, fy, 14, 0xff3aa0ff, 0.6);
}
