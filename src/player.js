import * as THREE from 'three';
import { Hand } from './hand.js';
import { ground, footing, inBoat, toBoat, fromBoat, BOAT, WADE, STEP } from './terrain.js';
const V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), UP = new V(0, 1, 0);
// On a Touch controller the grip is pitched 45 degrees off the pointing ray, so a hand glued to it droops. G.handTilt lifts it back (OTHER menu changes it).
const RX = new V(1, 0, 0);
export const TELE_MAX = 9, BREATH = 5;
const FIX = { R: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V(0, 0, 1), new V(1, 0, 0), new V(0, 1, 0))), L: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V(0, 0, -1), new V(-1, 0, 0), new V(0, 1, 0))) };
export class Player {
  constructor(G) {
    this.G = G; this.rig = new THREE.Group(); G.scene.add(this.rig); this.cam = G.camera; this.rig.add(this.cam); this.cam.position.set(0, 1.62, 0); this.yaw = 0; this.pitch = 0; this.keys = {}; this.mouse = [false, false]; this.edge = {}; this.y = 0; this.swimT = 0; this.turned = false; this.floor = 1;
    this.h = {}; for (const s of ['L', 'R']) { const g = new THREE.Group(), ray = new THREE.Group(), hand = new Hand(s === 'L'); hand.root.quaternion.copy(FIX[s]); g.add(hand.root); this.rig.add(g, ray); this.h[s] = { s, g, ray, hand, grip: 0, trig: 0, thumb: 0, down: {}, up: {}, was: {}, vel: new V(), last: new V(), src: null, held: null, axes: [0, 0] }; }
    for (const i of [0, 1]) { const c = G.renderer.xr.getController(i), k = G.renderer.xr.getControllerGrip(i); c.addEventListener('connected', e => { const s = e.data.handedness === 'left' ? 'L' : 'R'; this.h[s].src = e.data; this.h[s].cN = c; this.h[s].kN = k; }); c.addEventListener('disconnected', () => { for (const s of ['L', 'R']) if (this.h[s].cN === c) { this.h[s].src = null; this.h[s].cN = null; } }); this.rig.add(c, k); }
    const el = G.renderer.domElement; addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (!this.keys[e.code]) this.edge[e.code] = true; this.keys[e.code] = true; if (['Tab', 'Space'].includes(e.code)) e.preventDefault(); }); addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; this.mouse = [false, false]; });
    el.addEventListener('mousedown', e => { if (!G.playing) return; if (document.pointerLockElement !== el && !G.noLock) { el.requestPointerLock?.()?.catch?.(() => {}); if (!G.panelOpen) { /* first click only grabs the mouse */ this.skip = true; return; } } this.mouse[e.button === 2 ? 1 : 0] = true; if (e.button === 0) this.tap = true; }); addEventListener('mouseup', e => { this.mouse[e.button === 2 ? 1 : 0] = false; }); el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (document.pointerLockElement !== el || G.vr) return; this.yaw -= e.movementX * .0023; this.pitch = cl(this.pitch - e.movementY * .0023, -1.45, 1.45); }); addEventListener('wheel', e => { if (G.playing) this.edge.Wheel = Math.sign(e.deltaY); });
    // teleport arc
    this.arc = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(31 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffb040, fog: false })); this.arc.frustumCulled = false; this.ring = new THREE.Mesh(new THREE.RingGeometry(.24, .36, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb040, side: THREE.DoubleSide, fog: false })); G.scene.add(this.arc, this.ring); this.arc.visible = this.ring.visible = false;
  }
  tilt(deg) { if (deg === this.deg) return; this.deg = deg; const q = new THREE.Quaternion().setFromAxisAngle(RX, deg * Math.PI / 180); for (const s of ['L', 'R']) this.h[s].hand.root.quaternion.copy(q).multiply(FIX[s]); }
  get aboard() { return this.rig.parent === this.G.boat.group; }
  head(o = new V()) { return o.setFromMatrixPosition(this.cam.matrixWorld); }
  board(on) { if (on === this.aboard) return; (on ? this.G.boat.group : this.G.scene).attach(this.rig); if (on) this.G.hint('boat', 'Hold the tiller to drive (the black handle at the back).', 'Press E near the tiller to drive.'); }
  // put the player's HEAD over x,z
  place(x, z, yaw) { this.G.scene.attach(this.rig); if (yaw !== undefined) { if (this.G.vr) { const f = this.cam.getWorldDirection(new V()); this.rig.rotateY(yaw - Math.atan2(-f.x, -f.z)); } else { this.rig.rotation.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; } } this.rig.updateMatrixWorld(true); const h = this.head(); this.rig.position.x += x - h.x; this.rig.position.z += z - h.z; const f = footing(this.G.boat, x, z); this.rig.position.y = f === 'boat' ? BOAT.floor : f === 'land' ? ground(x, z) : -1; this.rig.updateMatrixWorld(true); this.board(f === 'boat'); this.swimT = 0; }
  read() {
    const G = this.G; this.tilt(G.vr ? G.handTilt : 0); this.h.L.vr = this.h.R.vr = G.vr; for (const s of ['L', 'R']) {
      const h = this.h[s]; let b; if (G.vr) { const gp = h.src?.gamepad; b = { trig: gp?.buttons[0]?.value || 0, grip: gp?.buttons[1]?.value || 0, stick: +!!gp?.buttons[3]?.pressed, thumb: +!!gp?.buttons[4]?.pressed, top: +!!gp?.buttons[5]?.pressed }; h.axes = gp ? [gp.axes[2] || 0, gp.axes[3] || 0] : [0, 0]; if (h.kN && h.src) { h.g.visible = true; h.g.position.copy(h.kN.position); h.g.quaternion.copy(h.kN.quaternion); h.ray.position.copy(h.kN.position); h.ray.quaternion.copy(h.cN.quaternion); } else h.g.visible = false; }
      else { const k = this.keys; b = s === 'R' ? { trig: +(this.mouse[0] || !!this.tap), grip: 0, stick: 0, thumb: 0, top: +!!k.KeyT } : { trig: 0, grip: +!!k.KeyF, stick: 0, thumb: 0, top: 0 }; h.g.visible = true; const sw = this.swing || 0, r = s === 'R', poke = !r ? (this.poke || 0) : 0; const cq = this.cam.quaternion, y = (r ? -.27 : -.30) + (r ? Math.sin(Math.min(1, sw) * Math.PI) * .12 : 0); h.g.position.set(r ? .27 : -.27 + poke * .22, y + poke * .22, -.46 - (r ? Math.sin(sw * Math.PI) * .25 : poke * .34)).applyQuaternion(cq).add(this.cam.position); h.g.quaternion.copy(cq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r ? .82 - Math.sin(sw * Math.PI) * 1.2 + (this.charge || 0) * .7 : poke > .1 ? 1.45 : .95, 0, 0))); h.ray.position.copy(h.g.position); h.ray.quaternion.copy(cq); if (r && sw) h.ray.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.sin(sw * Math.PI) * 1.1 + .6, .4 - sw * .8, 0))); }
      for (const n in b) { const on = b[n] > (n === 'trig' || n === 'grip' ? .55 : .5); h.down[n] = on && !h.was[n]; h.up[n] = !on && h.was[n]; h.was[n] = on; } Object.assign(h, { trig: b.trig, grip: b.grip, thumb: b.thumb });
    } this.tap = false; // a click shorter than a frame still counts
  }
  update(dt) {
    const G = this.G, L = this.h.L, R = this.h.R, k = this.keys, boat = G.boat; if (!G.vr) { this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.cam.position.set(0, 1.62, 0); }
    this.read(); if (this.swing) { this.swing += dt * 3.4; if (this.swing >= 1) this.swing = 0; } if (this.poke) { this.poke = this.pokeUp ? Math.min(1, this.poke + dt * 7) : Math.max(0, this.poke - dt * 3); if (this.poke >= 1) this.pokeUp = false; }
    let mx = G.vr ? L.axes[0] : (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), my = G.vr ? L.axes[1] : (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0); if (Math.hypot(mx, my) < .16 || G.frozen) mx = my = 0; this.move = [mx, my];
    this.rig.updateMatrixWorld(true); const h = this.head();
    // snap turn (VR)
    if (G.vr) { const t = R.axes[0]; if (Math.abs(t) > .65 && !this.turned) { this.turned = true; const p = this.rig.parent.worldToLocal(h.clone()), a = -Math.sign(t) * Math.PI / 4; this.rig.position.sub(p).applyAxisAngle(UP, a).add(p); this.rig.rotateY(a); this.rig.updateMatrixWorld(true); } else if (Math.abs(t) < .35) this.turned = false; }
    const f = this.cam.getWorldDirection(new V()).setY(0).normalize(), r = new V(-f.z, 0, f.x); if (boat.driving) mx = my = 0;
    const sp = (G.swimming ? .9 : 2.7) * dt, d = f.multiplyScalar(-my * sp).addScaledVector(r, mx * sp); if (d.lengthSq() > 1e-9) this.slide(h, d);
    this.rig.updateMatrixWorld(true); this.head(h);
    // what are we standing on?
    const ft = footing(boat, h.x, h.z, this.aboard ? .45 : .05); if (ft === 'boat' && !this.aboard) this.board(true); else if (ft !== 'boat' && this.aboard) this.board(false);
    this.foot = ft; const headUp = this.cam.position.y; let y; if (this.aboard) y = BOAT.floor; else if (ft === 'land') y = Math.max(ground(h.x, h.z), WADE); else y = .18 - headUp;
    const swimming = ft === 'sea'; if (swimming && !G.swimming) { G.fx.splash(h.x, h.z, 1.6); G.sound.play('splash', h); G.toast('You can swim for about five seconds. Go.', 2); } G.swimming = swimming; this.rig.position.y += (y - this.rig.position.y) * Math.min(1, dt * (this.aboard ? 14 : 10));
    if (swimming) { const was = Math.ceil(BREATH - this.swimT); this.swimT += dt; const now = Math.ceil(BREATH - this.swimT); if (now !== was && now > 0 && now < 5) { G.toast(String(now), .9); G.sound.play('bubble', h); } if (this.swimT > BREATH) { this.swimT = -99; G.drown(); } } else if (this.swimT > 0) this.swimT = Math.max(0, this.swimT - dt * 2); else if (this.swimT < 0) this.swimT = 0;
    // fell out of reality? no you did not
    const p = this.rig.position; if (![p.x, p.y, p.z].every(Number.isFinite) || h.y < -3 || h.y > 40 || Math.hypot(h.x, h.z) > 1300) G.rescue();
    this.teleport(dt);
    for (const q of [L, R]) { q.hand.update(dt); const lp = q.g.position; if (dt > 0) { const v = new V().subVectors(lp, q.last).divideScalar(dt); q.vel.lerp(v, .5); q.last.copy(lp); } q.wvel = q.vel.clone().applyQuaternion(this.rig.getWorldQuaternion(new THREE.Quaternion())); }
  }
  slide(h, d) {
    const b = this.G.boat, move = (x, z) => { const q = this.rig.parent.worldToLocal(new V(h.x + x, h.y, h.z + z)).sub(this.rig.parent.worldToLocal(h.clone())); this.rig.position.add(q); };
    if (this.aboard) { const q = toBoat(b, h.x + d.x, h.z + d.z); const inside = q.u > BOAT.x0 && q.u < BOAT.x1 && Math.abs(q.v) < BOAT.w; if (inside) { this.push = 0; return move(d.x, d.z); }
      const n = d.clone().normalize(); for (const s of [.4, .7, 1]) if (ground(h.x + n.x * s, h.z + n.z * s) > STEP) { move(n.x * s, n.z * s); return; }   // step off onto land or a dock
      this.push = (this.push || 0) + 1 / 72; if (this.push > 1.3 && Math.abs(b.v) < 1) { this.push = 0; move(n.x * 1.1, n.z * 1.1); return; }          // lean on the edge long enough and in you go
      const c = fromBoat(b, cl(q.u, BOAT.x0, BOAT.x1), cl(q.v, -BOAT.w, BOAT.w)); return move((c.x - h.x) * .5, (c.z - h.z) * .5); }
    const g0 = ground(h.x, h.z), g1 = ground(h.x + d.x, h.z + d.z); if (g1 - g0 > .75 && footing(b, h.x, h.z) === 'land') { if (ground(h.x + d.x, h.z) - g0 < .75) return move(d.x, 0); if (ground(h.x, h.z + d.z) - g0 < .75) return move(0, d.z); return; } move(d.x, d.z);
  }
  // hold (or click) the upper button, aim, let go. never further than TELE_MAX.
  teleport() {
    const G = this.G, a = this.h.L.was.top || this.h.L.up.top ? this.h.L : this.h.R, on = a.was.top || a.up.top; this.arc.visible = this.ring.visible = false; if (!on || G.frozen || G.panelOpen) return;
    const p = a.ray.getWorldPosition(new V()), v = new V(0, 0, -1).applyQuaternion(a.ray.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(8.6), o = p.clone(), arr = this.arc.geometry.attributes.position; let hit = null; const b = G.boat;
    for (let i = 0; i <= 30; i++) { arr.setXYZ(i, p.x, p.y, p.z); if (!hit) { const n = p.clone().addScaledVector(v, .055); v.y -= 9 * .055; const g = inBoat(b, n.x, n.z) ? BOAT.floor : Math.max(0, ground(n.x, n.z)); if (n.y <= g + .02) hit = new V(n.x, g, n.z); p.copy(hit || n); } }
    arr.needsUpdate = true; const h = this.head(), dist = hit ? Math.hypot(hit.x - h.x, hit.z - h.z) : 99, boatMoving = this.aboard && Math.abs(b.v) > 1.5, ok = hit && dist <= TELE_MAX && !boatMoving, col = ok ? 0xffb040 : 0xd03020; this.lastTele = { ok, dist, hit }; if (a.was.top) { this.arc.visible = true; this.arc.material.color.set(col); if (hit) { this.ring.visible = true; this.ring.position.copy(hit).y += .04; this.ring.material.color.set(col); } }
    if (a.up.top) { if (ok) { this.place(hit.x, hit.z); G.sound.play('plop', hit); G.buzz(.4, 50); if (b.driving) b.driving = false; } else { G.sound.play('huh', null, { vol: .7 }); G.toast(boatMoving ? 'Not at this speed.' : 'Too far. Your legs have limits.', 1.4); } }
  }
}
