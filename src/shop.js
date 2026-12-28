// Deborah's tables. Everything for sale is lying on them. Pick it up and you have bought it.
import * as THREE from 'three';
import { WEAPONS, MODS, STUFF, BAITS, BOSSES, UPGRADES, sells } from './data.js';
import { load, spawn } from './assets.js';
import { ground, SHOPS, OPEN } from './terrain.js';
import { Panel } from './ui.js';
const V = THREE.Vector3, TOP = .83, PER = 3, GAP = .42;
// table spots in front of the shop: sideways, forwards. they face the path up the middle
const SPOTS = [[2.55, 1.5], [-2.55, 1.5], [2.55, 3.05], [-2.55, 3.05], [2.55, 4.6]], HILL = [[2.55, 1.3], [-2.55, 1], [2.55, 2.8], [4.7, .8, 1], [6.2, .8, 1]]; // Mount Flush is too steep for a second row, so some face forwards
export const tableAt = (i, k) => { const q = SHOPS[i], s = Math.sin(q.yaw), c = Math.cos(q.yaw), [a, b, fwd] = (i === 4 ? HILL : SPOTS)[k]; return { x: q.x + a * c + b * s, z: q.z - a * s + b * c, yaw: q.yaw - (fwd ? 0 : Math.sign(a) * Math.PI / 2) }; };
export const tables = i => Array.from({ length: Math.ceil(stock(i).length / PER) }, (_, k) => tableAt(i, k));
export function stock(i) {
  const from = (set, tbl) => Object.entries(tbl).filter(([, it]) => sells(it, i)).map(([id, it]) => ({ set, id, it, model: set === 'weapon' ? 'w_' + id : id === 'rock' ? 'rock' : 'g_' + id }));
  const bait = Object.entries(BAITS).filter(([, b]) => b.price && BOSSES[b.boss].island === i).map(([id, it]) => ({ set: 'bait', id, it, model: 'g_' + id })), up = Object.entries(UPGRADES).filter(([id]) => id !== 'spud' || i > 0).map(([id, it]) => ({ set: 'up', id, it, model: 'g_' + id }));
  return [...from('weapon', WEAPONS), ...from('mod', MODS), ...bait, ...from('stuff', STUFF), ...up];
}
export function cost(s, g) { // null: you already have it
  if (g.set === 'up') return g.it.prices[s.up[g.id]] ?? null; if (g.set === 'bait' || g.it.use) return g.it.price; return s[{ weapon: 'weapons', mod: 'mods', stuff: 'stuff' }[g.set]][g.id] ? null : g.it.price;
}
export class Shelves {
  constructor(G) { this.G = G; this.isl = []; this.t = 0; this.taken = []; }
  async build(i) {
    if (this.isl[i]) return; const root = new THREE.Group(), all = stock(i), me = this.isl[i] = { root, items: [], boards: [], key: '' }; root.visible = false; this.G.scene.add(root); await Promise.all(['g_table', ...all.map(g => g.model)].map(load));
    for (let k = 0; k * PER < all.length; k++) {
      const T = tableAt(i, k), g = new THREE.Group(); g.position.set(T.x, ground(T.x, T.z), T.z); g.rotation.y = T.yaw; root.add(g); g.add(spawn('g_table').root); const row = all.slice(k * PER, k * PER + PER), b = new Panel(1.3, .34, 1024); b.mesh.position.set(0, .60, .285); b.mesh.rotation.x = -.18; b.mesh.visible = true; g.add(b.mesh); me.boards.push({ p: b, row });
      row.forEach((it, n) => { const m = spawn(it.model), h = new THREE.Group(); h.add(m.root); if (it.set === 'weapon') m.root.rotation.set(0, 0, Math.PI / 2); h.updateMatrixWorld(true); let B = new THREE.Box3().setFromObject(h); const z = B.getSize(new V()), sc = Math.min(1, it.set === 'weapon' ? .56 / Math.max(z.x, z.z) : it.id === 'rock' ? .24 / Math.max(z.x, z.y, z.z) : 1); m.root.scale.multiplyScalar(sc); h.updateMatrixWorld(true); B = new THREE.Box3().setFromObject(h); const c = B.getCenter(new V()); m.root.position.sub(new V(c.x, B.min.y, c.z)); h.position.set((n - (PER - 1) / 2) * GAP, TOP, -.01); h.rotation.y = it.set === 'weapon' ? .55 : 0; g.add(h); if (it.id === 'rock') this.G.eyes.pair(m.n, 'eye_p', { forward: new V(1, .2, 0), max: 2 }); me.items.push({ ...it, node: h, tall: (B.max.y - B.min.y) / 2, isl: i }); });
    }
    root.updateMatrixWorld(true);
  }
  at(it, o = new V()) { return it.node.getWorldPosition(o).add(new V(0, it.tall, 0)); }
  // vr: whatever the hand is touching. pc: whatever you are looking at.
  near(hand) {
    const G = this.G, f = G.camera.getWorldDirection(new V()); let best = null, bd = hand ? .24 : .16; for (const m of this.isl) if (m?.root.visible) for (const it of m.items) if (it.node.visible) { const p = this.at(it); let d; if (hand) d = p.distanceTo(hand); else { p.sub(G.head); if (p.length() > 2.7) continue; d = p.angleTo(f); } if (d < bd) { bd = d; best = it; } } return best;
  }
  label(it) { return `${it.it.name}: ${cost(this.G.state, it)} caps`; }
  take(it, hand) {
    const G = this.G, c = cost(G.state, it); if (c === null) return; if (G.state.caps < c) { G.toast(`${it.it.name} costs ${c} caps.\nYou have ${G.state.caps}. Put it down.`); G.sound.play('huh'); G.buzz(.3, 60, hand.s); return; }
    G.buzz(.9, 110, hand.s); if (it.set === 'weapon') G.wantTool = it.id; G.act(it.set === 'bait' ? { type: 'buybait', id: it.id } : it.set === 'up' ? { type: 'upgrade', id: it.id } : { type: 'buy', set: it.set, id: it.id, island: it.isl });
    if (it.set !== 'weapon') { const n = it.node.clone(true); n.position.set(0, -.04, -.04); n.rotation.set(0, 0, 0); hand.g.add(n); this.taken.push({ n, t: 0 }); } this.t = 0;
  }
  update(dt) {
    for (const q of this.taken) { q.t += dt; const k = Math.max(.001, 1 - Math.max(0, q.t - 1.1) * 3); q.n.scale.setScalar(k); if (k < .01) { q.n.removeFromParent(); q.dead = 1; } } this.taken = this.taken.filter(q => !q.dead);
    this.t -= dt; if (this.t > 0) return; this.t = .25; const G = this.G, s = G.state;
    this.isl.forEach((m, i) => { if (!m) return; m.root.visible = OPEN[i] && Math.hypot(G.head.x - SHOPS[i].x, G.head.z - SHOPS[i].z) < 32; if (!m.root.visible) return; const key = m.items.map(it => { const c = cost(s, it); it.node.visible = c !== null; return c === null ? 'x' : c + (c > s.caps ? '-' : '+'); }).join(); if (key === m.key) return; m.key = key;
      for (const { p, row } of m.boards) { p.clear('#efe3c6', '#3b2414'); row.forEach((it, n) => { const c = cost(s, it), x = 512 + (n - (PER - 1) / 2) * GAP / 1.3 * 1024; p.text(it.it.name, x, 28, 38, '#2a190d', 'center', 310, 1.05); p.text(c === null ? 'YOURS' : String(c), x, 166, 72, c === null ? '#6a6257' : c > s.caps ? '#a3261a' : '#1d6b2a', 'center', 310); }); p.done(); } });
  }
}
