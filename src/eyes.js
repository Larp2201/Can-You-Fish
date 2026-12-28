// Every eyeball in the game: big, round, white, tiny pupil, and it is looking at YOU. One draw call for the lot.
import * as THREE from 'three';
const MAX = 260;
function eyeball(rings, seg = 16) { // rings: [angle from pupil, colour]
  const p = [], c = [], n = [], ix = []; rings.forEach(([a, col], j) => { for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, x = Math.sin(a) * Math.cos(t), y = Math.sin(a) * Math.sin(t), z = Math.cos(a); p.push(x, y, z); n.push(x, y, z); const vein = a > 1.2 && a < 2 && (i * 7 + j * 3) % 5 === 0 ? .14 : 0; c.push(col[0], col[1] - vein, col[2] - vein); } if (j) for (let i = 0; i < seg; i++) { const a0 = (j - 1) * (seg + 1) + i, b0 = j * (seg + 1) + i; ix.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
const K = [.005, .005, .006], Wh = [.93, .92, .88], O = [.86, .30, .04], O2 = [.55, .14, .02];
const G = { white: eyeball([[0, K], [.2, K], [.215, Wh], [.6, Wh], [1, Wh], [1.35, [.9, .85, .8]], [1.8, [.8, .6, .56]], [2.4, [.7, .45, .42]], [3.14, [.6, .4, .4]]]), orange: eyeball([[0, K], [.36, K], [.38, O2], [.5, O], [.72, O], [.78, K], [.86, [.35, .3, .28]], [1.4, [.3, .27, .26]], [2.2, [.3, .3, .3]], [3.14, [.3, .3, .3]]]), dark: eyeball([[0, K], [.62, K], [.64, [.16, .07, .02]], [.9, [.2, .09, .03]], [1, [.05, .05, .05]], [3.14, [.1, .1, .1]]]) };
const V = THREE.Vector3, _p = new V(), _f = new V(), _t = new V(), _s = new V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _ax = new V(), Z = new V(0, 0, 1), _pq = new THREE.Quaternion();
export class Eyes {
  constructor(scene) {
    this.mesh = {}; this.list = []; this.t = 0;
    for (const k in G) { const m = new THREE.InstancedMesh(G[k], new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xbbbbbb }), MAX); m.frustumCulled = false; m.count = 0; scene.add(m); this.mesh[k] = m; }
    const lid = new THREE.SphereGeometry(1.07, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2); this.lids = new THREE.InstancedMesh(lid, new THREE.MeshPhongMaterial({ shininess: 10 }), 64); this.lids.setColorAt(0, new THREE.Color()); this.lids.frustumCulled = false; this.lids.count = 0; scene.add(this.lids);
  }
  // node: parent object. pos: local. forward: local direction the face points. max: how far the eye can swivel
  add(node, pos, r, { kind = 'white', forward = Z, max = 1.15, lid = 0xb08068, group = 0, far = 60 } = {}) {
    const e = { node, pos: new V().copy(pos), r, kind, forward: new V().copy(forward), max, lid: new THREE.Color(lid), group: group || Math.random() * 99, far, on: true }; this.list.push(e); return e;
  }
  // two eyes from a model's eye_R / eye_L markers
  pair(n, prefix, opts) { const g = Math.random() * 99; return ['R', 'L'].map(s => { const o = n[`${prefix}_${s}`]; if (!o) return null; return this.add(o.parent, o.position, o.scale.x, { ...opts, group: g }); }).filter(Boolean); }
  remove(es) { const s = new Set(es); this.list = this.list.filter(e => !s.has(e)); }
  update(dt, target) {
    this.t += dt; const count = { white: 0, orange: 0, dark: 0 }; let lids = 0;
    for (const e of this.list) {
      if (!e.on) continue; let o = e.node, vis = true; while (o) { if (!o.visible) { vis = false; break; } o = o.parent; } if (!vis) continue;
      const M = e.node.matrixWorld; _p.copy(e.pos).applyMatrix4(M); const d = _p.distanceTo(target); if (d > e.far) continue;
      const i = count[e.kind]; if (i >= MAX) continue; count[e.kind]++;
      _f.copy(e.forward).transformDirection(M); _t.subVectors(e.look || target, _p).normalize(); const ang = _f.angleTo(_t);
      if (ang > e.max) { _ax.crossVectors(_f, _t); if (_ax.lengthSq() < 1e-6) _ax.set(0, 1, 0); _t.copy(_f).applyAxisAngle(_ax.normalize(), e.max); }
      _q.setFromUnitVectors(Z, _t); const s = _s.setFromMatrixScale(M).x * e.r; _m.compose(_p, _q, _s.set(s, s, s)); this.mesh[e.kind].setMatrixAt(i, _m);
      const b = (this.t + e.group) % (3.1 + e.group % 2.7); if (b < .13 && lids < 64 && d < 25) { this.lids.setColorAt(lids, e.lid); this.lids.setMatrixAt(lids++, _m); }
    }
    for (const k in count) { this.mesh[k].count = count[k]; this.mesh[k].instanceMatrix.needsUpdate = true; }
    this.lids.count = lids; if (lids) { this.lids.instanceMatrix.needsUpdate = true; this.lids.instanceColor.needsUpdate = true; }
  }
}
