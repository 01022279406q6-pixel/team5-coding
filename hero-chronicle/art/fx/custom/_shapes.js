// 직접 만든 이펙트들이 같이 쓰는 모양 (거리 함수) — 손바닥 · 주먹
import { clamp } from "../../core/index.js";
export const cap = (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(px - dx * h, py - dy * h) - r; };
export const box = (x, y, hw, hh, r) => { const qx = Math.abs(x) - hw + r, qy = Math.abs(y) - hh + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
// 손가락을 위로 편 손바닥. 가운데 (0,0), s=1 이면 높이 약 34
export const palmSd = (x, y, s) => { x /= s; y /= s; return s * Math.min(box(x, y - 5, 8, 8, 4), cap(x, y, -6, 0, -8, -11, 2), cap(x, y, -2, -2, -2.6, -16, 2), cap(x, y, 2.2, -2, 2.8, -15, 2), cap(x, y, 6, 0, 7.6, -10, 1.9), cap(x, y, 6, 8, 12.5, 1.5, 2.1)); };
// 오른쪽으로 내지른 주먹 (팔목 · 손등 · 네 마디 · 접힌 엄지). s=1 이면 높이 약 14
export const fistSd = (x, y, s) => { x /= s; y /= s; return s * Math.min(box(x + 1.5, y, 4.6, 6, 3), box(x + 8, y + 0.4, 4, 3.2, 1.2), cap(x, y, 2.6, -4.6, 4.2, -4.3, 1.8), cap(x, y, 3, -1.6, 5.4, -1.5, 1.8), cap(x, y, 3, 1.5, 5.1, 1.6, 1.8), cap(x, y, 2.4, 4.4, 3.6, 4.3, 1.7)); };
// 마디 사이 골 · 엄지 선 (주먹 안쪽 그림자)
export const fistLine = (x, y, s) => { x /= s; y /= s; const thumb = Math.abs(cap(x, y, -2.6, 3.4, 1.4, 1.2, 1.7)) < 0.42 / Math.max(1, s * 0.75); const gap = x > 0.6 && [-3.05, 0, 3].some((g) => Math.abs(y - g) < 0.5 / Math.max(1, s * 0.7)); return thumb || (gap && cap(x, y, -2.6, 3.4, 1.4, 1.2, 1.7) > 0) || Math.abs(x + 4.6) < 0.4; };
// 도트 그림을 두 배로 부드럽게 키움 (Scale2x)
export const scale2x = (rows) => { const H = rows.length, W = rows[0].length, at = (x, y) => (rows[y] && rows[y][x]) || "."; const out = []; for (let y = 0; y < H; y++) { let a = "", b = ""; for (let x = 0; x < W; x++) { const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1); a += C === A && C !== D && A !== B ? A : P; a += A === B && A !== C && B !== D ? B : P; b += D === C && D !== B && C !== A ? C : P; b += B === D && B !== A && D !== C ? D : P; } out.push(a, b); } return out; };
