// Shape of the five islands. Pure maths (also used for walking, so what you see is what you stand on).
import { ISLANDS } from './data.js';
const fr = v => v - Math.floor(v), h2 = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), sm = t => t * t * (3 - 2 * t), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function noise(x, y) { const X = Math.floor(x), Y = Math.floor(y), a = sm(x - X), b = sm(y - Y); return (h2(X, Y) * (1 - a) + h2(X + 1, Y) * a) * (1 - b) + (h2(X, Y + 1) * (1 - a) + h2(X + 1, Y + 1) * a) * b; }
const fbm = (x, y) => noise(x, y) * .6 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3) * .15;
// flat spots: [x, z, radius, height] in island coordinates
export const K = .74; // how much the islands were shrunk. the shapes below are drawn full size, then squashed inwards
const PLAN = [
  [[4, 0, 7, .9], [-13, -10, 7, 1.5], [-3, 12, 6, 1.0], [10, -9, 4.5, .9]],
  [[0, 6, 6, 1.1], [-9, -5, 5, 1.7], [10, -6, 5, 1.1], [-6, 14, 5, 1.0]],
  [[5, 4, 6, .7], [-9, -8, 5, .8], [-8, 11, 4, .6]],
  [[3, 6, 6, 1.0], [-7, -7, 7, 1.4], [12, -5, 5, .95]],
  [[0, 0, 8, 6.2], [20, 8, 5, 1.0], [19, -4, 5, 1.0]],
];
export const FLATS = PLAN.map(f => f.map(([x, z, r, h]) => [x * K, z * K, r * K, h]));
export const DOCKS = ISLANDS.map((s, i) => { const a = [0.15, 2.4, 1.9, .75, -.35][i]; let d = s.r * .4; while (local(i, Math.cos(a) * d, Math.sin(a) * d) > .12 && d < s.r * 1.6) d += .2; return { island: i, a, x: s.x + Math.cos(a) * (d + 2.3), z: s.z + Math.sin(a) * (d + 2.3), c: Math.cos(a), s: Math.sin(a) }; });
export function local(i, x, z) {
  x /= K; z /= K; const R = ISLANDS[i].r / K, a = Math.atan2(z, x), d = Math.hypot(x, z), q = d / (R * (1 + .10 * Math.sin(3 * a + i * 2) + .06 * Math.sin(7 * a + i)));
  let h = 2.3 * (1 - q * q); const n = fbm(x * .16 + i * 31, z * .16);
  if (i === 0) { h -= 3.2 * Math.exp(-((x - 14) ** 2 + (z - 27) ** 2) / 90); h += q < 1 ? (n - .5) * 1.1 : 0; }
  if (i === 1) { if (h > .5) { const w = noise(Math.floor(x / 5.5) * 3.1, Math.floor(z / 3.2) * 1.7); h = .8 + (q < .75 ? Math.floor(w * 3) * .55 : 0); } }
  if (i === 2) { h = h * .42 + (n - .48) * 2.6 * cl(1.3 - q); }
  if (i === 3) { h = h > .15 ? .7 + (n > .62 && q < .8 ? (n - .62) * 9 : 0) + .1 * n : h * 1.6; }
  if (i === 4) { h = h + 6.4 * Math.exp(-((d / 14) ** 4)) + (q < 1 ? (n - .5) * 1.4 : 0); }
  for (const [fx, fz, r, fh] of PLAN[i]) { const k = sm(cl(1.6 - Math.hypot(x - fx, z - fz) / r * 1.1)); h += (fh - h) * k; }
  return Math.max(h, -5);
}
export const OPEN = [true, false, false, false, false]; // locked islands are not there at all: nothing to see, nothing to hit
export function height(x, z) { for (let i = 0; i < ISLANDS.length; i++) { if (!OPEN[i]) continue; const s = ISLANDS[i], dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < (s.r * 1.75) ** 2) return local(i, dx, dz); } return -5; }
export function onDock(x, z, pad = 0) { for (const d of DOCKS) { if (!OPEN[d.island]) continue; const dx = x - d.x, dz = z - d.z, u = dx * d.c + dz * d.s, v = -dx * d.s + dz * d.c; if (Math.abs(u) < 3.55 + pad && Math.abs(v) < 1.0 + pad) return d; } return null; }
export const DOCK_H = .65;
export const ground = (x, z) => Math.max(height(x, z), onDock(x, z) ? DOCK_H : -9);
export function islandAt(x, z, k = 1.7) { let b = -1, bd = 1e9; ISLANDS.forEach((s, i) => { if (!OPEN[i]) return; const d = Math.hypot(x - s.x, z - s.z); if (d < s.r * k && d < bd) { b = i; bd = d; } }); return b; }
// nearest direction to the sea from a point
export function toSea(x, z) { let best = 0, bd = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let d = .5; d < 40; d += .7) if (height(x + c * d, z + s * d) < -.12) { if (d < bd) { bd = d; best = a; } break; } } return { a: best, d: bd }; }
// ---- where a player is allowed to be ----
export const WADE = -.75;
export const BOAT = { x0: -1.75, x1: 2.05, w: .78, floor: .135 };
export const toBoat = (b, x, z) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return { u: dx * c - dz * s, v: dx * s + dz * c }; };
export const fromBoat = (b, u, v) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return { x: b.x + u * c + v * s, z: b.z - u * s + v * c }; };
export const inBoat = (b, x, z, pad = 0) => { const q = toBoat(b, x, z); return q.u > BOAT.x0 - pad && q.u < BOAT.x1 + pad && Math.abs(q.v) < BOAT.w + pad; };
// 'boat' | 'land' | 'sea' (you can swim, badly, for five seconds)
export const STEP = .1; // the boat wins over anything wetter than this
export const footing = (b, x, z, pad = 0) => { const g = ground(x, z); return g < STEP && b && inBoat(b, x, z, pad) ? 'boat' : g > WADE ? 'land' : 'sea'; };
export const spawnPoint = i => { const f = [[7, 3], [2, 9], [7, 7], [5, 9], [20, 8]][i], s = ISLANDS[i]; return { x: s.x + f[0] * K, z: s.z + f[1] * K }; };
export const SHOPS = [[-3, 13.2], [-6, 14.5], [-8, 11.5], [12.5, -5.5], [19.5, -4.5]].map(([x, z], i) => [x * K, z * K]).map(([x, z], i) => ({ x: ISLANDS[i].x + x, z: ISLANDS[i].z + z, lx: x, lz: z, yaw: [Math.PI, 2.6, 2.2, -.9, -1.0][i] }));
