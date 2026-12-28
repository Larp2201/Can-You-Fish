// A proper hand. Grip = index, ring + pinky. Trigger = middle. A or X = thumb. Do with that what you will.
import * as THREE from 'three';
import { load, parts, marks } from './assets.js';
const V = THREE.Vector3, F = ['index', 'middle', 'ring', 'pinky', 'thumb'];
export class Hand {
  constructor(left) { this.left = left; this.root = new THREE.Group(); this.curl = [0, 0, 0, 0, 0]; this.want = [0, 0, 0, 0, 0]; this.tip = new THREE.Object3D(); this.palm = new THREE.Object3D(); this.palm.position.set(0, -.03, -.05); this.root.add(this.palm); this.build(); }
  async build() {
    await load('hand'); const J = marks('hand'), ps = parts('hand'), sx = this.left ? -1 : 1; const joints = F.map(f => [0, 1, 2, 3].map(i => J[`j_${f}_${i}`].p.clone().multiply(new V(sx, 1, 1)))), bones = [new THREE.Bone()], bi = {};
    joints.forEach((q, f) => { let par = bones[0], pp = new V(); for (let i = 0; i < 3; i++) { const b = new THREE.Bone(); b.position.subVectors(q[i], pp); par.add(b); par = b; pp = q[i]; bi[f * 3 + i] = bones.length; bones.push(b); } if (F[f] === 'middle') { this.tip.position.subVectors(q[3], q[2]); par.add(this.tip); } }); this.bones = bones; this.bi = bi;
    bones[0].updateMatrixWorld(true); // must come first, or every finger is stretched by its own offset
    const skel = new THREE.Skeleton(bones), a = new V(), b = new V(), ab = new V(); this.root.add(bones[0]);
    for (const p of ps) {
      const g = p.geometry.clone(); g.applyMatrix4(p.matrix); if (this.left) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
      const P = g.attributes.position, si = new Uint16Array(P.count * 4), sw = new Float32Array(P.count * 4);
      for (let v = 0; v < P.count; v++) { a.fromBufferAttribute(P, v); let bd = 1e9, bf = 0, bs = 0, bt = 0; for (let f = 0; f < 5; f++) for (let s = 0; s < 3; s++) { const q = joints[f]; ab.subVectors(q[s + 1], q[s]); const t = Math.max(0, Math.min(1, b.subVectors(a, q[s]).dot(ab) / ab.lengthSq())), d = b.copy(q[s]).addScaledVector(ab, t).distanceTo(a); if (d < bd) { bd = d; bf = f; bs = s; bt = t; } }
        // palm stays put; fingers ease from one bone into the next around each joint so they bend, not snap
        const on = bd < (bf === 4 ? .0162 : .0126) && !(bs === 0 && bt <= 0), me = bi[bf * 3 + bs], up = bs ? me - 1 : 0, dn = bs < 2 ? me + 1 : me, E = .24; let wu = 0, wd = 0; if (bt < E) wu = .5 * (1 - bt / E); else if (bt > 1 - E && bs < 2) wd = .5 * (bt - 1 + E) / E;
        si.set(on ? [me, up, dn, 0] : [0, 0, 0, 0], v * 4); sw.set(on ? [1 - wu - wd, wu, wd, 0] : [1, 0, 0, 0], v * 4); }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const m = new THREE.SkinnedMesh(g, p.material); m.frustumCulled = false; this.root.add(m); m.bind(skel, new THREE.Matrix4()); }
    this.ready = true;
  }
  // grip, trigger, thumb: 0..1
  pose(grip, trig, thumb, holding) { this.want = holding ? [holding === 'gun' ? .55 : 1, .95, 1, 1, .8] : [grip, trig, grip, grip, thumb]; }
  get pointing() { return this.curl[1] < .35 && this.curl[0] > .6; } // only the middle one is up
  update(dt) { const k = Math.min(1, dt * 16); for (let f = 0; f < 5; f++) this.curl[f] += (this.want[f] - this.curl[f]) * k; if (!this.ready) return; for (let f = 0; f < 5; f++) for (let i = 0; i < 3; i++) { const b = this.bones[this.bi[f * 3 + i]], c = this.curl[f] + .06; if (f === 4) b.rotation.set(-c * [.35, .5, .7][i], (this.left ? 1 : -1) * c * [.75, .55, .55][i], 0); else b.rotation.x = -c * [1.42, 1.72, 1.0][i]; } }
}
