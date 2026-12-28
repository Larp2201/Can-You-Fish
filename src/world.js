import * as THREE from 'three';
import { ISLANDS } from './data.js';
import { local, noise, DOCKS, FLATS, OPEN, SHOPS, spawnPoint, K } from './terrain.js';
import { tables } from './shop.js';
import { load, spawn, parts, marks, MAT, U } from './assets.js';
import { rng } from './flop.js';
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const PAL = [ // low, mid, high, odd bits
  [C(.70, .58, .40), C(.80, .69, .48), C(.44, .46, .24), C(.52, .42, .30)], [C(.40, .30, .24), C(.52, .33, .21), C(.40, .38, .36), C(.62, .28, .14)],
  [C(.22, .20, .13), C(.29, .28, .15), C(.30, .36, .16), C(.17, .15, .10)], [C(.62, .74, .80), C(.86, .91, .94), C(.94, .96, .98), C(.70, .78, .76)], [C(.26, .22, .21), C(.34, .27, .24), C(.44, .30, .23), C(.62, .28, .12)] ];
const V = THREE.Vector3;
export const waveAt = (x, z, t) => .045 * Math.sin(x * .35 + t * 1.1) + .035 * Math.sin(z * .47 - t * .9 + x * .12);

// where people and big things stand, island by island: [x, z, keep this far away]
const PEOPLE_AT = [[[3.2, -2.2, 2.4], [10.2, -8.6, 2.8], [-13, -10, 4.5], [5.1, .4, 2]], [[0, 6, 2.4], [9.5, -5, 3.6], [-9, -5, 4.5], [10, -14, 3.5]], [[4, 3, 2.4], [-9, -8, 2.6], [5.5, 5, 2]], [[2, 5, 2.4], [-7, -7, 3.6], [3.5, 7, 2]], [[0, 0, 5.5]]].map(l => l.map(([x, z, d]) => [x * K, z * K, d * .9]));
export class World {
  constructor(scene, eyes) { this.scene = scene; this.eyes = eyes; this.islands = []; this.fires = []; this.spin = []; }
  sky() {
    const s = this.scene; s.fog = new THREE.Fog(0xc98a5c, 45, 260); s.background = new THREE.Color(0xc98a5c);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: U.time }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform float t; float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);} float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 d=normalize(p); float y=max(0.,d.y); vec3 c=mix(vec3(.58,.25,.105),vec3(.30,.16,.13),smoothstep(0.,.35,y)); c=mix(c,vec3(.10,.10,.13),smoothstep(.25,.95,y)); vec2 q=d.xz/(y+.16)*1.4+t*.006; float k=n(q)*.6+n(q*2.3)*.3+n(q*5.)*.12; c=mix(c,vec3(.34,.17,.11)+.25*vec3(.9,.5,.3)*(1.-y),smoothstep(.48,.72,k)*smoothstep(.02,.18,y)*.75);
      float s=dot(d,normalize(vec3(-.55,.30,-.78))); c+=vec3(1.,.62,.25)*(smoothstep(.9945,.9955,s)*.9+pow(max(0.,s),24.)*.28); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n') })); dome.renderOrder = -10; dome.frustumCulled = false; this.dome = dome; s.add(dome);
    s.add(new THREE.HemisphereLight(0xffe0c4, 0x5a5048, 2.0)); const sun = new THREE.DirectionalLight(0xffd2a0, 2.3); sun.position.set(-.55, .75, -.55); s.add(sun); const fill = new THREE.DirectionalLight(0xaab8d0, .7); fill.position.set(.6, .4, .8); s.add(fill);
  }
  water() {
    const g = new THREE.PlaneGeometry(520, 520, 110, 110).rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * 260 * Math.pow(Math.abs(v) / 260, 1.7); p.setX(i, f(p.getX(i))); p.setZ(i, f(p.getZ(i))); }
    const u = this.seaU = { t: U.time, isl: { value: ISLANDS.map(i => new V(i.x, i.z, .001)) }, fc: { value: new THREE.Color(0xc98a5c) } };
    this.sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: `uniform float t; varying vec3 w; varying float f; void main(){ vec4 q=modelMatrix*vec4(position,1.); q.y+=.045*sin(q.x*.35+t*1.1)+.035*sin(q.z*.47-t*.9+q.x*.12); w=q.xyz; vec4 m=viewMatrix*q; f=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float t; uniform vec3 isl[5]; uniform vec3 fc; varying vec3 w; varying float f; float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);} float n(vec2 q){vec2 i=floor(q),g=fract(q);g=g*g*(3.-2.*g);return mix(mix(h(i),h(i+vec2(1,0)),g.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),g.x),g.y);}
      void main(){ vec2 a=w.xz*.9+vec2(t*.25,t*.17), b=w.xz*2.3-vec2(t*.3,-t*.2); float n1=n(a), n2=n(b); vec3 N=normalize(vec3((n1-.5)*.55+(n2-.5)*.3,1.,(n(a+7.)-.5)*.55+(n(b+3.)-.5)*.3)); vec3 E=normalize(cameraPosition-w); float fr=pow(1.-max(0.,dot(N,E)),3.);
      float sh=0.; for(int i=0;i<5;i++){ float d=distance(w.xz,isl[i].xy)/isl[i].z; sh=max(sh,1.-smoothstep(.85,1.45,d)); } vec3 c=mix(vec3(.020,.062,.062),vec3(.075,.135,.095),sh); c=mix(c,vec3(.46,.23,.12),fr*.72); vec3 L=normalize(vec3(-.55,.30,-.78)); c+=vec3(1.,.6,.3)*pow(max(0.,dot(reflect(-L,N),E)),60.)*.9; c+=.05*smoothstep(.62,.8,n1*n2*1.9);
      float k=smoothstep(45.,260.,f); gl_FragColor=vec4(mix(c,fc,k),1.);\n#include <colorspace_fragment>\n }` })); this.sea.frustumCulled = false; this.scene.add(this.sea);
  }
  ground(i) {
    const s = ISLANDS[i], N = 72, S = s.r * 3.1, g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), P = PAL[i], c = new THREE.Color();
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), h = local(i, x, z); p.setY(k, h); const n = noise(x * .5 + 9, z * .5), m = noise(x * 1.7, z * 1.7 + 4); c.copy(P[0]).lerp(P[1], Math.min(1, Math.max(0, h * 1.6 + (n - .5)))).lerp(P[2], Math.min(1, Math.max(0, (h - 1.1) * .9 + (n - .5) * 1.6))); if (n > .66) c.lerp(P[3], Math.min(1, (n - .66) * 6)); c.multiplyScalar(.78 + .34 * m); if (h < .1) c.multiplyScalar(Math.max(.35, .75 + h * .5)); col.set([c.r, c.g, c.b], k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g.toNonIndexed(), MAT.prop); m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); return m;
  }
  // stamp lots of one model; each gets eyes, and a mouth
  scatter(G, name, spots, eyePre = 'eye_p', faces = 99) {
    if (!spots.length) return; spots.forEach(q => G.used.push(q)); const M = spots.map(([x, z, s, a]) => new THREE.Matrix4().compose(new V(x, local(G.i, x, z) - .05, z), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), a), new V(s, s, s)));
    for (const p of parts(name)) { const I = new THREE.InstancedMesh(p.geometry, p.material, M.length); M.forEach((m, k) => I.setMatrixAt(k, m.clone().multiply(p.matrix))); I.computeBoundingSphere(); G.add(I); }
    const k = marks(name); spots.forEach(([x, z, s, a], j) => { const o = new THREE.Object3D(); o.applyMatrix4(M[j]); G.add(o); if (k.grin_p && j < faces) this.face(G, o, k, 'grin_p', eyePre); });
  }
  face(G, node, k, grin, eyePre) {
    const g = Math.random() * 99; for (const s of ['R', 'L']) { const e = k[`${eyePre}_${s}`]; if (e) this.eyes.add(node, e.p, e.s, { forward: new V(1, 0, 0), max: 1.3, group: g, lid: 0x6a5a48 }); }
    if (grin && k[grin] && k[grin].s > .01) G.grins.push({ node, p: k[grin].p, s: k[grin].s });
  }
  async island(i) {
    const s = ISLANDS[i], G = new THREE.Group(); G.i = i; G.grins = []; G.used = []; G.position.set(s.x, 0, s.z); G.add(this.ground(i)); this.scene.add(G); this.islands[i] = G; const r = rng(40 + i), F = FLATS[i];
    const pick = (n, lo, hi, smin, smax, clear = 1.2) => { const o = []; let t = 0; while (o.length < n && t++ < 900) { const a = r() * 6.283, d = Math.sqrt(r()) * s.r * 1.05, x = Math.cos(a) * d, z = Math.sin(a) * d, h = local(i, x, z); if (h < lo || h > hi || F.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] * .95 + clear) || o.some(q => Math.hypot(x - q[0], z - q[1]) < 3.2)) continue; const q = SHOPS[i]; if (tables(i).some(t => Math.hypot(x + s.x - t.x, z + s.z - t.z) < 2.2) || Math.hypot(x - q.lx - Math.sin(q.yaw) * 2.8, z - q.lz - Math.cos(q.yaw) * 2.8) < 4.3) continue; const D = DOCKS[i]; if (Math.hypot(x + s.x - D.x, z + s.z - D.z) < 6) continue; o.push([x, z, smin + r() * (smax - smin), r() * 6.283]); } return o; };
    const TB = tables(i).map(t => [t.x - s.x, t.z - s.z]), names = [['palm', 'rock', 'crate', 'lighthouse', 'plane', 'shop', 'dock', 'grin'], ['wreck', 'crate', 'rock', 'dock', 'grin'], ['deadtree', 'outhouse', 'rock', 'dock', 'grin'], ['ice', 'bigfridge', 'crate', 'dock', 'grin'], ['toilet', 'rock', 'deadtree', 'dock', 'grin']][i]; await Promise.all([...names, 'shop'].map(load));
    const put = (name, x, y, z, a, sc = 1, rx = 0, rz = 0) => { const m = spawn(name); m.root.position.set(x, y, z); m.root.rotation.set(rx, a, rz, 'YXZ'); m.root.scale.setScalar(sc); G.add(m.root); return m; };
    const D = DOCKS[i]; put('dock', D.x - s.x, 0, D.z - s.z, -D.a);
    const Q = SHOPS[i]; put('shop', Q.lx, local(i, Q.lx, Q.lz) - .02, Q.lz, Q.yaw);
    if (i === 0) {
      const lh = put('lighthouse', -13 * K, 1.35, -10 * K, -.55); this.face(G, lh.root, marks('lighthouse'), null, 'eye_light'); lh.root.updateMatrix();
      const pl = put('plane', -13 * K + 2.6, 10.1, -10 * K - 1.3, 2.75, 1.15, 0, -.32); const k = marks('plane'); this.face(G, pl.root, k, 'grin_plane', 'eye_plane'); for (const f of ['fire1', 'fire2', 'fire3']) this.fires.push({ node: pl.root, p: k[f].p, s: 1.1 }); this.fires.push({ node: lh.root, p: marks('lighthouse').hole.p, s: 1.6 });
      this.scatter(G, 'palm', pick(12, .5, 3, .85, 1.35)); this.scatter(G, 'rock', pick(7, -.3, 2, .4, 1.3, 0)); this.scatter(G, 'crate', [[1.6 * K, 11.4 * K, 1, .4], [-7.6 * K, 11.2 * K, 1.2, 1.1], [9.5 * K, 2.6 * K, .9, 2.6]]);
    }
    if (i === 1) { const w = put('wreck', -9 * K, 1.6, -5 * K, .4); this.face(G, w.root, marks('wreck'), 'grin_x', 'eye_x'); const w2 = put('wreck', 10 * K, .9, -14 * K, 2.4, .7, .9); this.face(G, w2.root, marks('wreck'), 'grin_x', 'eye_x'); this.scatter(G, 'crate', pick(6, .4, 3, .9, 2.2)); this.scatter(G, 'rock', pick(6, -.3, 3, .4, 1, 0)); }
    if (i === 2) { const o = put('outhouse', -9 * K, .75, -8 * K, .9); this.face(G, o.root, marks('outhouse'), 'grin_x', 'eye_x'); this.scatter(G, 'deadtree', pick(11, .1, 3, .7, 1.4, .5)); this.scatter(G, 'rock', pick(6, -.4, 2, .3, .9, 0)); }
    if (i === 3) { const b = put('bigfridge', -7 * K, 1.3, -7 * K, -.8); this.face(G, b.root, marks('bigfridge'), 'grin_x', 'eye_x'); this.scatter(G, 'ice', pick(8, .2, 3, .5, 1.5)); this.scatter(G, 'crate', pick(4, .4, 3, .8, 1.2)); }
    if (i === 4) { const t = put('toilet', 0, 6.05, 0, -.35, 1.1); this.face(G, t.root, marks('toilet'), 'grin_x', 'eye_x'); this.fires.push({ node: t.root, p: marks('toilet').steam.p, s: 1.8, steam: 1 }); this.scatter(G, 'rock', pick(10, -.4, 5, .5, 1.6, 0)); this.scatter(G, 'deadtree', pick(10, .4, 5.5, .6, 1)); }
    // clutter: fills the gaps, keeps off people, doors, docks and wherever you wake up
    const C = [
      [['bush', 9, .7, 1.4, 4], ['grass', 34, .7, 1.5], ['boxes', 8, .8, 1.2, 4], ['suitcase', 7, .8, 1.15, 4], ['barrel', 4, .85, 1.1, 2], ['deckchair', 3, 1, 1.1], ['parasol', 3, .95, 1.15], ['bones', 4, .7, 1.2], ['sign', 1, 1, 1]],
      [['barrel', 13, .8, 1.3, 6], ['boxes', 6, .9, 1.4, 4], ['tyres', 9, .8, 1.4], ['grass', 18, .5, 1.1], ['bones', 4, .8, 1.3], ['sign', 1, 1, 1]],
      [['reeds', 30, .8, 1.5], ['mushroom', 13, .7, 1.7, 6], ['bush', 8, .7, 1.3, 4], ['grass', 16, .7, 1.2], ['boxes', 2, .8, 1, 2], ['tyres', 3, .8, 1.1], ['sign', 1, 1, 1]],
      [['ice', 9, .22, .5, 3], ['peas', 15, .8, 1.6], ['barrel', 5, .8, 1.1, 3], ['boxes', 5, .9, 1.3, 3], ['bones', 6, .8, 1.5], ['sign', 1, 1, 1]],
      [['looroll', 18, 1.1, 2.4], ['barrel', 6, .8, 1.2, 3], ['grass', 20, .6, 1.2], ['bush', 8, .7, 1.2, 3], ['boxes', 8, .9, 1.3, 4], ['bones', 5, .8, 1.4], ['sign', 1, 1, 1]]][i], sp = spawnPoint(i);
    const keep = [...PEOPLE_AT[i], ...TB.map(t => [...t, 1.5]), [sp.x - s.x, sp.z - s.z, 2.6], [Q.lx, Q.lz, 2.6], [Q.lx + Math.sin(Q.yaw) * 2.8, Q.lz + Math.cos(Q.yaw) * 2.8, 4.1], [D.x - s.x, D.z - s.z, 5]]; await Promise.all([...C.map(c => c[0]), 'campfire'].map(load));
    const free = (n, lo, hi, gap) => { const o = []; let t = 0; while (o.length < n && t++ < 1500) { const a = r() * 6.283, d = Math.sqrt(r()) * s.r, x = Math.cos(a) * d, z = Math.sin(a) * d, h = local(i, x, z); if (h < .22 || Math.abs(local(i, x + .5, z) - h) > .6 || Math.abs(local(i, x, z + .5) - h) > .6 || keep.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]) || G.used.concat(o).some(q => Math.hypot(x - q[0], z - q[1]) < gap)) continue; o.push([x, z, lo + r() * (hi - lo), r() * 6.283]); } return o; };
    const camp = free(1, 1, 1, 3.2); if (camp[0]) { const [x, z] = camp[0], m = put('campfire', x, local(i, x, z) - .03, z, r() * 6.283); G.used.push(camp[0]); if (i !== 3) this.fires.push({ node: m.root, p: marks('campfire').fire.p, s: .42 }); } // the one on Freezer Burn has gone out
    for (const [name, n, lo, hi, faces = 99] of C) this.scatter(G, name, free(Math.ceil(n * .8), lo, hi, name === 'grass' || name === 'reeds' || name === 'peas' ? 1 : 1.7), 'eye_p', faces);
    // mouths for everything
    G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), GP = parts('grin'); for (const p of GP) { const I = new THREE.InstancedMesh(p.geometry, p.material, G.grins.length); G.grins.forEach((g, k) => I.setMatrixAt(k, inv.clone().multiply(g.node.matrixWorld).multiply(new THREE.Matrix4().compose(g.p, new THREE.Quaternion(), new V(g.s, g.s, g.s))).multiply(p.matrix))); I.computeBoundingSphere(); G.add(I); }
    G.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  }
  update(dt, head) { this.sea.position.set(Math.round(head.x / 4) * 4, 0, Math.round(head.z / 4) * 4); this.dome.position.copy(head); this.islands.forEach((G, i) => { this.seaU.isl.value[i].z = OPEN[i] ? ISLANDS[i].r : .001; if (G) G.visible = OPEN[i] && Math.hypot(head.x - G.position.x, head.z - G.position.z) < 262; }); }
}
// every splash, spark, puff and smell
export class Particles {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 })); const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.sz = new Float32Array(n); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1));
    this.h = { value: 900 }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: this.h }, vertexShader: 'attribute vec4 color; attribute float size; varying vec4 c; uniform float h; void main(){ c=color; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(400.,size*h*projectionMatrix[1][1]*.5/max(.1,-m.z)); }', fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(c.rgb,c.a*(1.-d*d));\n#include <colorspace_fragment>\n }' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  }
  add(x, y, z, vx, vy, vz, life, size, r, g, b, a = .8, grow = 0, grav = 0) { const q = this.p[this.i = (this.i + 1) % this.n]; Object.assign(q, { x, y, z, vx, vy, vz, life, max: life, size, r, g, b, a, grow, grav }); }
  splash(x, z, k = 1) { for (let i = 0; i < 16 * k; i++) { const a = Math.random() * 6.28, s = Math.random() * 1.3 * k; this.add(x, .05, z, Math.cos(a) * s, 1.4 + Math.random() * 2.4 * Math.sqrt(k), Math.sin(a) * s, .9, .05 + Math.random() * .08 * k, .45, .5, .45, .75, .05, 9); } }
  burst(p, col, n = 10, sp = 1.6, size = .05) { for (let i = 0; i < n; i++) this.add(p.x, p.y, p.z, (Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp, .5 + Math.random() * .4, size, ...col, .85, 0, 6); }
  flame(p, s, steam) { if (steam) return this.add(p.x + (Math.random() - .5) * s, p.y, p.z + (Math.random() - .5) * s, 0, .7, 0, 3.4, .9 * s, .32, .30, .26, .16, .5); this.add(p.x + (Math.random() - .5) * .7 * s, p.y, p.z + (Math.random() - .5) * .7 * s, .1, 1.6 + Math.random(), 0, .75, .75 * s, 1, .26 + Math.random() * .25, .03, .75, -.6); if (Math.random() < .3) this.add(p.x, p.y + 1.1, p.z, .5, 1.5, .2, 4.5, .9 * s, .035, .03, .03, .4, .55); }
  update(dt) { for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.life > 0) { q.life -= dt; q.vy -= q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.size = Math.max(.001, q.size + q.grow * dt); this.pos.set([q.x, q.y, q.z], i * 3); this.col.set([q.r, q.g, q.b, q.a * Math.max(0, q.life / q.max)], i * 4); this.sz[i] = q.size; } else this.sz[i] = 0; } for (const k of ['position', 'color', 'size']) this.g.attributes[k].needsUpdate = true; }
}
