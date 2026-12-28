import * as THREE from 'three';
import { PEOPLE, TALK, KRUNKEN, ISLANDS } from './data.js';
import { talkSet } from './rules.js';
import { load, spawn } from './assets.js';
import { ground, fromBoat, islandAt } from './terrain.js';
const V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
export class Person {
  constructor(G, id, isl, lx, lz, face = 0) { this.G = G; this.id = id; this.isl = isl; const s = ISLANDS[isl]; this.home = new V(s.x + lx, 0, s.z + lz); this.pos = this.home.clone(); this.pos.y = ground(this.pos.x, this.pos.z) || 1; this.yaw = this.face = face; this.t = Math.random() * 9; this.headYaw = 0; this.look = 0; load(id).then(() => this.build()); }
  build() { const m = spawn(this.id); this.m = m; this.root = m.root; this.root.rotation.order = 'YXZ'; this.G.scene.add(this.root); this.head = m.n.head; this.headY = this.head.position.y; this.eyes = this.G.eyes.pair(m.n, 'eye', { max: 1.25, kind: this.id === 'bigpig' ? 'dark' : 'white', lid: { pam: 0x7a5440, gary: 0x9a6650, brian: 0xa07a5c, bigpig: 0x3a4048 }[this.id] || 0xc09078 }); if (this.id === 'bigpig') { this.eyes.forEach((e, i) => e.forward.set(i ? .85 : -.85, .1, .5).normalize()); } this.built?.(); }
  mouthPos(o = new V()) { return o.set(this.pos.x, this.pos.y + (this.headY || 1.3) + .02, this.pos.z); }
  // slapped: twangs like a ruler on the edge of a desk. feet stay put, the head goes everywhere
  slap(dx, dz, power = 1) { if (this.busy) return; const l = Math.hypot(dx, dz) || 1, c = Math.cos(this.yaw), s = Math.sin(this.yaw); dx /= l; dz /= l; this.wob = { t: 0, n: 0, a: power, z: -(dx * c - dz * s), x: dx * s + dz * c }; }
  twang(dt) {
    const w = this.wob, r = this.root.rotation; r.x = r.z = 0; if (!w) return; w.t += dt; const env = w.a * Math.exp(-w.t * .75), ph = w.t * (23 + w.t * 1.6), a = Math.sin(ph) * env, b = Math.sin(ph - .7) * env; r.x = w.x * a * .62; r.z = w.z * a * .62; this.head.rotation.x += w.x * b * .85; this.head.rotation.z += w.z * b * .85;
    const n = Math.floor(ph / Math.PI); if (n !== w.n) { w.n = n; this.G.sound.play('thud', this.mouthPos(), { vol: .9 * env, rate: 2 + w.t * .25, vary: .02 }); } if (env < .015) this.wob = null;
  }
  get dist() { const h = this.G.head; return Math.hypot(h.x - this.pos.x, h.z - this.pos.z); }
  lines() { return TALK[this.id][this.set = talkSet(this.G.state, this.id)]; }
  talk() { this.G.talk.say(this.id, PEOPLE[this.id], this.lines(), this.mouthPos(), () => this.G.act({ type: 'talk', who: this.id })); this.G.speaker = this; }
  update(dt) {
    if (!this.m) return; this.t += dt; const far = this.dist; this.root.visible = far < 85 && this.G.open(this.isl); if (!this.root.visible) return; const h = this.G.head, want = Math.atan2(h.x - this.pos.x, h.z - this.pos.z), near = far < 14;
    if (!this.running) { this.pos.y = ground(this.home.x, this.home.z); if (this.busy) this.yaw += cl(wrap(want + 1.25 - this.yaw), -1, 1) * Math.min(1, dt * 3) * (this.lockYaw ? 0 : 1); else if (near && this.id !== 'deborah') this.yaw += cl(wrap(want - this.yaw), -1, 1) * Math.min(1, dt * .9); this.headYaw += (cl(wrap((near ? want : this.face) - this.yaw), -1, 1) - this.headYaw) * Math.min(1, dt * 5); }
    const sp = this.G.talk.speaking && this.G.speaker === this; this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; const b = Math.sin(this.t * 1.6); this.head.rotation.y = this.headYaw; this.head.rotation.z = Math.sin(this.t * .7) * .05 + (sp ? Math.sin(this.t * 23) * .035 : 0); this.head.rotation.x = -cl((h.y - this.pos.y - this.headY) / Math.max(1, far) * .6, -.35, .35) + (sp ? Math.sin(this.t * 19) * .05 : 0); this.head.position.y = this.headY + b * .007 + (sp ? Math.abs(Math.sin(this.t * 15)) * .018 : 0); this.root.scale.set(1 + b * .006, 1 - b * .004, 1 + b * .008);
    this.twang(dt);
    if (this.id === 'fumes' && Math.random() < dt * .05 && far < 12 && !this.G.talk.busy) this.G.sound.play('cough', this.mouthPos()); this.extra?.(dt);
  }
}
// ---------- pigeons: plain ones in the sky; whatever that is when they land next to you ----------
export class Pigeon {
  constructor(G, i) { this.G = G; this.i = i; this.pos = new V(Math.random() * 40 - 20, 16 + i, Math.random() * 40 - 20); this.vel = new V(4, 0, 0); this.mode = 'fly'; this.t = 0; this.next = 4 + i * 7 + Math.random() * 8; this.flap = Math.random() * 9; this.yaw = 0; this.root = new THREE.Group(); G.scene.add(this.root); this.a = Math.random() * 6; Promise.all([load('pigeon'), load('pigeonhat')]).then(() => { this.n = spawn('pigeon'); this.c = spawn('pigeonhat'); this.root.add(this.n.root, this.c.root); this.root.scale.setScalar(1.25); G.eyes.pair(this.n.n, 'eye', { kind: 'orange', max: .5 }).forEach((e, k) => { e.forward.set(.4, .1, (k ? -1 : 1) * .9).normalize(); e.far = 12; }); G.eyes.pair(this.c.n, 'eye', { kind: 'orange', max: 1.3, lid: 0x505860 }).forEach((e, k) => { e.forward.set(.75, .1, (k ? -1 : 1) * .65).normalize(); e.far = 30; }); this.c.n.arm.scale.setScalar(.001); this.curse(false); }); }
  curse(on) { this.cursed = on; if (this.n) { this.n.root.visible = !on; this.c.root.visible = on; } }
  steer(to, dt, sp, turn = 2.2) { const d = new V().subVectors(to, this.pos), l = d.length(); d.multiplyScalar(sp / Math.max(.01, l)); this.vel.lerp(d, Math.min(1, dt * turn)); this.pos.addScaledVector(this.vel, dt); if (Math.hypot(this.vel.x, this.vel.z) > .3) { const y = Math.atan2(-this.vel.z, this.vel.x); this.yaw += wrap(y - this.yaw) * Math.min(1, dt * 5); } return l; }
  update(dt) {
    if (!this.n) return; const G = this.G, h = G.head; this.t += dt; let flapping = 1, ground_ = false, pitch = 0;
    if (this.mode === 'fly') { this.a += dt * .28; const R = 11 + this.i * 4; if (this.pos.distanceTo(h) > 110) this.pos.set(h.x + 60, 20, h.z + 60); this.steer(new V(h.x + Math.cos(this.a + this.i) * R, 11 + this.i * 1.7 + Math.sin(this.a * 3), h.z + Math.sin(this.a + this.i) * R), dt, 7, 1.5); flapping = Math.sin(this.t * .9 + this.i) > .3 ? .15 : 1; this.next -= dt;
      if (this.next < 0 && !G.boss && G.pigeonsDown() < 2) { for (let k = 0; k < 8; k++) { const a = Math.random() * 6.28, r = 1.6 + Math.random() * 1.7, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (ground(x, z) > .15) { this.spot = new V(x, ground(x, z), z); this.mode = 'land'; this.t = 0; break; } } this.next = 9 + Math.random() * 12; } }
    else if (this.mode === 'land') { const l = this.steer(this.spot, dt, Math.max(1.2, Math.min(7, this.pos.distanceTo(this.spot) * 1.5)), 4); pitch = .3; if (l < .16 || this.t > 14) { this.pos.copy(this.spot); this.mode = 'stand'; this.t = 0; this.stay = 14 + Math.random() * 14; this.curse(true); G.sound.play('coo', this.pos, { vol: .9 }); G.sound.play('boing', this.pos, { vol: .4 }); G.fx.burst(new V(this.pos.x, this.pos.y + .3, this.pos.z), [.4, .42, .45], 9, 1.2, .05); } }
    else if (this.mode === 'stand') { ground_ = true; flapping = 0; const want = Math.atan2(-(h.z - this.pos.z), h.x - this.pos.x); this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 3); if (Math.random() < dt * .12) G.sound.play('coo', this.pos, { vol: .6 }); const near = Math.hypot(h.x - this.pos.x, h.z - this.pos.z) < .75; if (this.t > this.stay || near || G.boss || ground(this.pos.x, this.pos.z) < 0) this.leave(); }
    else if (this.mode === 'pig') { flapping = this.script(dt); }
    this.flap += dt * 21 * Math.max(.25, flapping); const w = flapping ? Math.sin(this.flap) * .85 * Math.min(1, flapping + .2) : 0, m = this.cursed ? this.c : this.n;
    for (const [n, s] of [['wing_L', 1], ['wing_R', -1]]) { const q = m.n[n]; if (ground_) q.rotation.set(s * .95, s * -1.32, 0); else q.rotation.set(s * w, 0, 0); }
    this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, pitch + (ground_ ? Math.sin(this.t * 2.2) * .04 : 0), 'YXZ'); if (ground_) this.root.position.y += Math.max(0, Math.sin(this.t * 5)) * .012;
  }
  leave() { this.mode = 'fly'; this.t = 0; this.next = 14 + Math.random() * 14; this.vel.set(Math.cos(this.yaw), 4, -Math.sin(this.yaw)); this.curse(false); this.G.sound.play('swish', this.pos, { vol: .5 }); }
  // the fist bump. flies over, STOPS flapping, does not fall, grows an arm.
  bump(pig) { this.pig = pig; this.mode = 'pig'; this.t = 0; this.stage = 0; const d = new V(Math.sin(pig.yaw), 0, Math.cos(pig.yaw)); if (this.pos.distanceTo(pig.pos) > 14) this.pos.copy(pig.pos).addScaledVector(d, 6).add(new V(3, 5, 0)); this.curse(false); }
  script(dt) { // numbers measured off the two models, so the knuckles really do meet
    const p = this.pig, c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (x, y, z) => new V(p.pos.x + x * c + z * s, p.pos.y + y, p.pos.z - x * s + z * c), arm = this.c.n.arm, want = p.yaw + Math.PI / 2, near = .722, spot = back => at(.10, .81, near + back);
    if (this.stage === 0) { const to = spot(.3), l = this.steer(to, dt, Math.max(.6, Math.min(6, this.pos.distanceTo(to) * 2)), 5); if (l < .09 || this.t > 5) { this.stage = 1; this.t = 0; p.lockYaw = true; this.curse(true); this.G.sound.play('coo', this.pos); } return 1; }
    this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 10); const go = (b, k = 9) => this.pos.lerp(spot(b), Math.min(1, dt * k));
    if (this.stage === 1) { go(.3); if (this.t > .9) { this.stage = 2; this.t = 0; this.G.sound.play('whistleup', this.pos, { vol: .7 }); } return 0; }   // wings: off. gravity: also off.
    if (this.stage === 2) { const k = cl(this.t / .7, 0, 1); go(.3 + .1 * k); arm.scale.setScalar(Math.max(.001, k * (1 + .35 * Math.sin(k * 9) * (1 - k)))); p.bump = ease(cl((this.t - .35) / .5, 0, 1)); p.punch = -.09 * cl((this.t - .7) / .3, 0, 1); if (this.t > 1.15) { this.stage = 3; this.t = 0; this.from = this.pos.clone(); arm.scale.setScalar(1); } return 0; }
    if (this.stage === 3) { const k = cl(this.t / .13, 0, 1); this.pos.lerpVectors(this.from, spot(0), k * k); this.yaw = want; p.bump = 1; p.punch = -.09 * (1 - k * k); if (k >= 1) { this.stage = 4; this.t = 0; const f = at(.163, 1.0, .425); this.hit = f; this.G.sound.play('slap', f, { vol: 1.4 }); this.G.sound.play('thud', f, { vol: 1 }); this.G.fx.burst(f, [1, .85, .3], 22, 2.2, .05); this.G.buzz(.6, 90); p.say(); } return 0; }   // BUMP
    if (this.stage === 4) { this.pos.copy(spot(0)); this.yaw = want; p.bump = 1; p.punch = 0; if (this.t > 1.1) { this.stage = 5; this.t = 0; } return 0; }                    // knuckles stay together for a manly second
    const k = cl(1 - this.t / .5, 0, 1); go(.35, 5); arm.scale.setScalar(Math.max(.001, k)); p.bump = k; if (k <= 0) { p.bump = 0; p.busy = p.lockYaw = false; this.leave(); } return 0;
  }
}
export class BigPig extends Person {
  built() { this.arm = this.m.n.arm; this.tip = this.m.n.frytip; this.bump = 0; }
  talk() { if (this.busy) return; const q = this.G.pigeons.reduce((a, b) => a.pos.distanceTo(this.pos) < b.pos.distanceTo(this.pos) ? a : b); this.busy = true; this.G.speaker = this; q.bump(this); }
  say() { const G = this.G, l = TALK.bigpig.any[0], rest = G.state.met.bigpig ? TALK.bigpig.again : TALK.bigpig.any.slice(1); G.speaker = this; G.talk.say('bigpig', 'BIG PIGE', [l, ...rest], this.mouthPos(), () => G.act({ type: 'talk', who: 'bigpig' })); }
  extra(dt) { this.arm.rotation.x = -this.bump * .62; this.arm.position.z = this.punch || 0; if (this.dist < 30) { this.sm = (this.sm || 0) - dt; if (this.sm < 0) { this.sm = .13; const p = this.tip.getWorldPosition(new V()); this.G.fx.add(p.x, p.y, p.z, .04, .22, .03, 2.2, .035, .62, .60, .56, .5, .09); } } }
}
// ---------- Brian. big hat. one ear. ----------
export class Brian extends Person {
  built() { const n = this.m.n; this.hat = n.hat; this.smile = n.smile; this.ear = n.earhole; this.hatHome = this.hat.position.clone(); this.smileHome = this.smile.position.clone(); this.st = 'hat'; load('brain'); }
  lines() { return TALK.brian[this.st === 'hat' ? 'any' : 'nohat']; }
  hatPos() { return this.hat.getWorldPosition(new V()); }
  takeHat(hand) { if (this.st !== 'hat') return false; this.st = 'bare'; this.hand = hand; this.G.scene.attach(this.hat); this.hatOff = hand ? hand.worldToLocal(this.hat.position.clone()).clampLength(0, .5) : null; this.hatV = new V(1.2, 2.6, .6); this.G.sound.play('plop', this.pos, { vol: 1.3 }); this.G.sound.play('huh', this.mouthPos(), { vol: 1 }); this.G.speaker = this; this.G.talk.say('brian', 'BRIAN', TALK.brian.nohat, this.mouthPos()); return true; }
  dropHat() { this.hand = null; this.hatV = new V(0, .5, 0); }
  poke() { // finger, meet ear
    if (this.st !== 'bare') return false; this.st = 'poked'; this.t2 = 0; const G = this.G, p = this.ear.getWorldPosition(new V()); G.sound.play('squelch', p, { vol: 1.5 }); G.sound.play('goosh', p, { vol: 1 }); G.sound.play('boing', p, { vol: 1 }); G.fx.burst(p, [.8, .7, .3], 12, 1, .03); G.talk.q = []; G.talk.cur = null; G.talk.p.mesh.visible = false; G.buzz(1, 200); return true;
  }
  extra(dt) {
    const G = this.G; if (this.st !== 'hat') { if (this.hand) { this.hat.position.copy(this.hand.localToWorld(this.hatOff.clone())); this.hat.quaternion.copy(this.hand.getWorldQuaternion(new THREE.Quaternion())); } else if (this.hatV) { this.hatV.y -= 9 * dt; this.hat.position.addScaledVector(this.hatV, dt); this.hat.rotation.y += dt * 2; const g = Math.max(0, ground(this.hat.position.x, this.hat.position.z)) + .5; if (this.hat.position.y < g) { this.hat.position.y = g; this.hat.rotation.set(0, this.hat.rotation.y, 0); this.hatV = null; G.sound.play('flop', this.hat.position); } } }
    if (this.st === 'poked') {
      this.t2 += dt; const k = cl(this.t2 / .16, 0, 1); this.smile.rotation.z = Math.PI * k * (1 + .12 * Math.sin(this.t2 * 40) * Math.exp(-this.t2 * 5)); this.smile.position.y = this.smileHome.y; this.root.rotation.z = Math.sin(this.t2 * 60) * .03;   // the smile: flipped
      if (this.t2 > .9 && !this.screamed) { this.screamed = true; G.sound.play('scream', this.mouthPos(), { vol: 1.3, rate: 1.15 }); }
      if (this.t2 > 1.05) { this.st = 'run'; this.running = true; this.t2 = 0; const h = G.head, s = ISLANDS[1]; this.dir = Math.atan2(this.pos.x - h.x, this.pos.z - h.z); let best = this.dir, bd = -1; for (let i = 0; i < 16; i++) { const a = this.dir + (i % 2 ? 1 : -1) * i * .2; let d = 0; while (d < 14 && ground(this.pos.x + Math.sin(a) * d, this.pos.z + Math.cos(a) * d) > .2) d += .7; if (d > bd + 1) { bd = d; best = a; } } this.dir = best; } }
    else if (this.st === 'run') {
      this.t2 += dt; this.yaw += wrap(this.dir - this.yaw) * Math.min(1, dt * 12); const nx = this.pos.x + Math.sin(this.dir) * dt * 4.6, nz = this.pos.z + Math.cos(this.dir) * dt * 4.6; if (ground(nx, nz) > .1) { this.pos.x = nx; this.pos.z = nz; this.pos.y = ground(nx, nz) + Math.abs(Math.sin(this.t2 * 17)) * .11; } else this.dir += dt * 6; this.root.rotation.z = Math.sin(this.t2 * 17) * .24; this.headYaw = 0; this.head.rotation.x = -.25;
      if (this.t2 > .55 && !this.brain) { G.brain = this.brain = new Brain(G, this.ear.getWorldPosition(new V()), this.dir); G.sound.play('plop', this.pos, { vol: 1.5 }); } if (Math.random() < dt * 3) G.sound.play('ow', this.pos, { rate: 1.3, vol: .6 });
      if (this.t2 > 7) { this.st = 'gone'; this.t2 = 0; this.root.position.y = -50; } }
    else if (this.st === 'gone') { this.root.position.y = -50; this.t2 += dt; if (this.t2 > 40 && this.dist > 5) { this.head.attach(this.hat); this.hat.position.copy(this.hatHome); this.hat.rotation.set(0, 0, 0); this.hat.scale.setScalar(1); this.smile.rotation.z = 0; this.pos.copy(this.home); this.pos.y = ground(this.pos.x, this.pos.z); this.running = false; this.screamed = false; this.brain = null; this.hatV = null; this.st = 'hat'; } }
  }
}
export class Brain {
  constructor(G, p, dir) { this.G = G; this.m = spawn('brain').root; this.m.position.copy(p); G.scene.add(this.m); this.v = new V(-Math.sin(dir) * 1.1, 2.4, -Math.cos(dir) * 1.1); this.sq = 0; this.sv = 0; this.live = true; }
  get pos() { return this.m.position; }
  take() { this.live = false; this.G.scene.remove(this.m); this.G.brain = null; this.G.sound.play('goosh', this.pos, { vol: 1.2 }); this.G.act({ type: 'brain' }); }
  update(dt) { this.v.y -= 9.8 * dt; const p = this.m.position; p.addScaledVector(this.v, dt); const g = Math.max(0, ground(p.x, p.z)) + .09; if (p.y < g) { if (this.v.y < -1) { this.G.sound.play('squelch', p, { vol: 1 }); this.sv += 7; } p.y = g; this.v.y *= -.38; this.v.x *= .6; this.v.z *= .6; } this.sv += (-this.sq * 260 - this.sv * 8) * dt; this.sq += this.sv * dt; const s = cl(this.sq, -.35, .35); this.m.scale.set(1.5 * (1 + s * .5), 1.5 * (1 - s), 1.5 * (1 + s * .5)); }
}
// ---------- the Krunken ----------
export class Krunken {
  constructor(G) { this.G = G; this.mode = 'off'; this.shots = []; this.done = true; load('krunken').then(() => { const m = this.m = spawn('krunken'); G.scene.add(m.root); m.root.visible = false; G.eyes.pair(m.n, 'eye', { forward: new V(1, 0, 0), lid: 0x5a2a78 }); const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#111'; g.font = 'bold 44px Arial, Roboto, sans-serif'; g.save(); g.rotate(-.03); g.fillText('KRUNKEN', 14, 50); g.restore(); const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .46), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); s.position.set(.05, 0, 0); s.rotation.set(0, Math.PI / 2, 0); m.n.sign.add(s); }); this.ball = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.28, 0), new THREE.MeshLambertMaterial({ color: 0x8a55b0 }), 6); this.ball.frustumCulled = false; this.ball.count = 0; G.scene.add(this.ball); }
  spawn() { if (!this.m) return; this.mode = 'up'; this.t = 0; this.fired = 0; this.next = 2.6; this.m.root.visible = true; this.G.sound.play('thunder', null, { vol: .5 }); this.G.sound.play('bubble', null); this.hits = 0; this.n = 0; }
  get pos() { return this.m.root.position; } get up() { return this.mode === 'fight'; }
  hurt() { if (this.mode !== 'fight') return; this.hits++; this.G.sound.play('ow', this.pos, { vol: 1.6, rate: .8, ref: 8 }); if (this.hits === 1) this.say(KRUNKEN.ow[0]); if (this.hits >= 5) this.bye(); }
  say(l) { this.G.speaker = null; this.G.talk.say('krunken', 'THE KRUNKEN', [l], null); }
  bye() { this.mode = 'bye'; this.t = 0; this.say(KRUNKEN.bye[0]); }
  update(dt) {
    if (this.mode === 'off') return; const G = this.G, b = G.boat, r = this.m.root; this.t += dt; const side = fromBoat(b, 8.5 + Math.sin(this.t * .4) * 2, -8.5), k = Math.min(1, dt * 2.2);   // keeps pace with the boat, just about
    if (this.mode === 'up' && this.t < .1) r.position.set(side.x, -4.5, side.z); r.position.x += (side.x - r.position.x) * k; r.position.z += (side.z - r.position.z) * k; const y = this.mode === 'up' ? -4.5 + 4 * ease(cl(this.t / 2, 0, 1)) : this.mode === 'bye' ? -.5 - 4.5 * ease(cl((this.t - 2) / 2, 0, 1)) : -.5; r.position.y = y + Math.sin(this.t * 1.8) * .18; r.rotation.y = Math.atan2(-(b.z - r.position.z), b.x - r.position.x); r.rotation.z = Math.sin(this.t * 1.3) * .06;
    if (this.mode === 'up' && this.t > 2.2) { this.mode = 'fight'; this.t = 0; G.sound.play('roar', this.pos, { rate: 1.5, ref: 8 }); this.say(KRUNKEN.hello[0]); this.next = 3.4; }
    if (this.mode === 'fight') { this.next -= dt; this.m.n.arm.rotation.z = this.next < .8 ? -(1 - this.next / .8) * -.9 : Math.max(-1.3, -(3 - this.next) * 0) + (this.next > 2.1 ? -1.2 * (this.next - 2.1) / .6 : 0); if (this.next <= 0) { this.next = 2.7; this.fire(); } if (this.fired >= 9 && this.next < 1.2) this.bye(); }
    if (this.mode === 'bye' && this.t > 4.2) { this.mode = 'off'; r.visible = false; }
    let n = 0; for (const s of this.shots) { s.t += dt; const q = s.t / s.T; const aim = fromBoat(b, s.u, s.v); s.p.set(s.a.x + (aim.x - s.a.x) * q, s.a.y * (1 - q) + 4 * 3.2 * q * (1 - q), s.a.z + (aim.z - s.a.z) * q); if (q >= 1 && !s.d) { s.d = true; G.fx.splash(aim.x, aim.z, 2.4); G.sound.play('splash', s.p, { vol: 1.2, ref: 5 }); G.sound.play('whistledown', s.p, { vol: .4 }); this.missed = (this.missed || 0) + 1; if (this.fired % 2 === 0 && this.mode === 'fight') this.say(KRUNKEN.miss[this.n++ % KRUNKEN.miss.length]); } if (!s.d) { this.ball.setMatrixAt(n++, new THREE.Matrix4().makeTranslation(s.p.x, s.p.y, s.p.z)); } } this.shots = this.shots.filter(s => !s.d); this.ball.count = n; this.ball.instanceMatrix.needsUpdate = true;
  }
  // aims carefully at somewhere that is not you. Landing spots are ALWAYS at least 1.6 m clear of the boat.
  fire() { this.fired++; const a = Math.random() * 6.28, u = Math.cos(a) * (4.6 + Math.random() * 2.4), v = Math.sin(a) * (2.9 + Math.random() * 2.6); this.shots.push({ t: 0, T: 1.5, u, v, a: this.pos.clone().setY(3), p: new V() }); this.G.sound.play('plop', this.pos, { rate: .6, vol: 1.4, ref: 8 }); }
}
