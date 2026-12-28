// Things that came out of the water. Fish FLOP (see flop.js). Crabs scuttle, octopuses drag themselves, clams snap. Nothing else flops.
import * as THREE from 'three';
import { WATER_ANIMALS, BOSSES } from './data.js';
import { Flopper, bendPoint, floorLift, rng } from './flop.js';
import { load, spawn, bentMats } from './assets.js';
import { ground, height, toSea } from './terrain.js';
const V = THREE.Vector3; let UID = 1;
const SIZE = { cod: .55, mackerel: .5, puffer: .42, eel: .95, catfish: .68, newt: .55, flounder: .55, angler: .5, hammerhead: .95, clam: .4, shrimp: .4, crab: .5, lobster: .6, octopus: .6, squid: .5, bigkevin: 2.6, moistsusan: 2.9, dentist: 2.7, grease: 3.6, clog: 2.3, crabraham: 2.6, trolley: 2.6, auntiekraken: 3.6 };
export class Creature {
  constructor(G, kind, { remote = false, id = UID++ } = {}) {
    this.G = G; this.kind = kind; this.id = id; this.remote = remote; this.def = WATER_ANIMALS[kind] || BOSSES[kind]; this.boss = !!BOSSES[kind]; this.body = this.def.body; this.size = SIZE[kind];
    this.pos = new V(); this.yaw = 0; this.y = 0; this.mode = 'arc'; this.t = 0; this.seed = Math.random() * 999 | 0; this.r = rng(this.seed + 1); this.alive = true; this.squish = 0; this.squishV = 0; this.pushV = new V();
    this.hp = this.maxhp = this.boss ? this.def.hp * 2 : 2 + Math.round(this.size * 3); this.dead = false; this.slaps = 0; this.root = new THREE.Group(); this.eyes = []; this.net = null; this.vis = { bend: 0, mouth: 0, tilt: 0, lift: 0 };
    G.scene.add(this.root); this.f = new Flopper({ size: this.size, seed: this.seed + 1, hop: this.boss ? 1.5 : .32 + this.size * .2, boss: this.boss }); this.legs = 0;
    load(kind).then(() => { if (this.alive) this.build(); });
  }
  build() {
    const m = spawn(this.kind); this.m = m; this.roll = new THREE.Group(); this.root.add(this.roll); this.roll.add(m.root); const fish = this.body === 'fish';
    if (fish) {
      this.headX = m.n.headx.position.x; this.tailX = m.n.tailx.position.x; this.noseX = this.headX + (this.headX - this.tailX) * .42; this.uni = { uBend: { value: new THREE.Vector4(this.headX, this.headX - this.tailX, 0, 0) }, uWave: { value: new THREE.Vector4(0, 0, 0, 0) } };
      const mats = bentMats(this.kind, this.uni); let z = 0; m.root.traverse(o => { if (o.isMesh) { let j = o, jaw = false; while (j) { if (j.name === 'jaw') jaw = true; j = j.parent; } if (!jaw) { o.geometry.computeBoundingBox(); z = Math.max(z, o.geometry.boundingBox.max.z * .62); o.material = mats[o.userData.mat] || o.material; o.frustumCulled = false; } } }); this.thick = z; this.mats = mats;
      if (m.n.lure) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); m.n.lure.add(l); }
    }
    this.jaw = m.n.jaw; this.eyes = this.G.eyes.pair(m.n, 'eye', { forward: this.body === 'fish' ? new V(.55, .25, 0) : new V(1, .1, 0), max: 1.5, lid: 0x5a5046, far: this.boss ? 90 : 40 });
    if (this.body === 'fish') this.eyes.forEach((e, i) => e.forward.set(.45, .15, (i ? -1 : 1) * .85).normalize()); // one eye each side of the head
    { const bar = this.bar = new THREE.Group(); const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .14), new THREE.MeshBasicMaterial({ color: 0x1a0f0c })); this.barF = new THREE.Mesh(new THREE.PlaneGeometry(1.62, .08).translate(.81, 0, .01), new THREE.MeshBasicMaterial({ color: 0xd8402a })); this.barF.position.x = -.81; bar.add(bg, this.barF); if (!this.boss) bar.scale.setScalar(.24); this.G.scene.add(bar); }
  }
  // leap out of the water in an arc
  launch(from, to) { this.from = from.clone(); this.to = to.clone(); this.pos.copy(from); this.mode = 'arc'; this.t = 0; const d = from.distanceTo(to); this.arcT = .75 + d * .045; this.arcH = 1.3 + d * .16 + (this.boss ? 2 : 0); this.yaw = Math.atan2(-(to.z - from.z), to.x - from.x); }
  sfx(n, o = {}) { this.G.sound.play(n, this.pos, { ...o, rate: (o.rate || 1) * (this.boss ? .55 : 1.1 - this.size * .15), vol: (o.vol || 1) * (this.boss ? 1.5 : .8), ref: this.boss ? 6 : 2 }); }
  slap(power, dir) { // returns true if it counts
    this.squishV += 9 * power; this.slaps++; this.f.hit(Math.min(1.6, .6 + power * .5)); this.sfx('slap'); this.sfx('squelch', { vol: .7 }); if (Math.random() < .35) this.sfx('boing', { vol: .5 }); if (dir && !this.boss) this.pushV.addScaledVector(dir, Math.min(2.2, power * 1.1)); this.G.fx.burst(this.center(), [.5, .55, .5], 8, 2, .04); return true;
  }
  center(out = new V()) { return out.copy(this.pos).setY(this.pos.y + this.y + Math.min(1.1, this.size * .28)); }
  // small ones: hit it until it stops. eyes roll up, it goes limp, then it can go in the bag
  whack(n, dir) { if (this.dead || !this.alive || this.mode === 'arc') return; this.slap(Math.min(1.3, .35 + n * .25), this.mode === 'held' ? null : dir); this.hp -= n; if (this.hp <= 0) { this.dead = true; this.hp = 0; this.sfx('die', { vol: 1.1 }); this.G.fx.burst(this.center(), [.75, .2, .2], 10, 1.6, .035); if (this.mode !== 'held') { this.mode = 'dead'; this.falling = this.y > .02; this.vfall = 1.4; } this.G.onFishDead?.(this); } }
  hurt(n) { if (!this.boss) return this.whack(n); if (!this.boss || !this.alive || this.mode === 'dying') return; if (this.mode === 'stuck') n *= 2; this.hp -= n; this.squishV += 5; this.f.events.push(); this.sfx('ow', { vol: .8 }); if (this.hp <= 0) { this.mode = 'dying'; this.t = 0; this.sfx('die', { vol: 1.4 }); this.G.onBossDown(this); } }
  hold(hand) { this.mode = 'held'; this.hand = hand; this.f.held = true; this.f.go('squirm', .5); this.y = 0; this.sfx('squelch'); }
  drop(vel) { this.mode = this.dead ? 'dead' : 'land'; this.f.held = false; this.pos.setFromMatrixPosition(this.root.matrixWorld); this.vfall = vel.y; this.pushV.set(vel.x, 0, vel.z); this.y = Math.max(0, this.pos.y - ground(this.pos.x, this.pos.z)); this.pos.y -= this.y; this.falling = true; this.f.go('rest', .5); }
  update(dt) {
    this.t += dt; if (this.remote) return this.puppet(dt);
    const f = this.f, G = this.G, fish = this.body === 'fish'; let speed = 0, target = null;
    if (this.mode === 'arc') {
      const k = Math.min(1, this.t / this.arcT); this.pos.lerpVectors(this.from, this.to, k); this.y = 4 * this.arcH * k * (1 - k); f.bend = Math.sin(this.t * 13) * .55; f.mouth = .9; f.waveT += dt * 12; f.wave = .06;
      if (k >= 1) { this.y = 0; this.pos.y = ground(this.pos.x, this.pos.z); this.mode = this.boss ? 'chase' : 'land'; this.t = 0; f.amp = .7; f.go('wobble', .8 * f.slow); this.sfx('flop', { vol: 1.3 }); this.sfx('squelch'); this.squishV += this.boss ? 5 : 7; G.fx.burst(this.pos, [.45, .4, .3], this.boss ? 26 : 9, this.boss ? 4 : 1.6, this.boss ? .16 : .05); if (this.boss) { this.sfx('roar', { vol: 1.3 }); G.shake?.(this.pos); } }
    } else if (this.dead) { const k = Math.min(1, dt * 5); f.bend += (.12 - f.bend) * k; f.mouth += (.75 - f.mouth) * k; f.wave = f.gill = f.swell = 0; f.tilt *= 1 - k;
      if (this.mode !== 'held') { if (this.falling) { this.vfall -= 9.8 * dt; this.y += this.vfall * dt; if (this.y <= 0) { this.y = 0; this.falling = false; this.sfx('flop'); this.squishV += 6; } } this.pos.x += this.pushV.x * dt; this.pos.z += this.pushV.z * dt; this.pushV.multiplyScalar(Math.exp(-dt * 6)); const g = Math.max(-.06, ground(this.pos.x, this.pos.z)); this.pos.y += (g - this.pos.y) * Math.min(1, dt * 14); } this.pose(dt, f.bend, f.mouth, 0, 0, f.tilt, 0, 0); for (const e of this.eyes) e.look = (e.look || new V()).set(this.pos.x, this.pos.y + 60, this.pos.z); return;
    } else if (this.mode === 'held') { f.update(dt); }
    else if (this.mode === 'dying') { f.update(dt); if (this.t > 2.2) { this.alive = false; G.fx.burst(this.center(), [.8, .7, .4], 30, 5, .15); } }
    else {
      if (this.boss) { target = G.nearestPlayer(this.pos); const d = target ? Math.hypot(target.x - this.pos.x, target.z - this.pos.z) : 99; if (target && (this.mode !== 'stuck')) this.face(Math.atan2(-(target.z - this.pos.z), target.x - this.pos.x), dt * 2.4);
        if (this.mode === 'chase' && this.t > 11) { this.mode = 'stuck'; this.t = 0; this.sfx('whistledown', { vol: .8 }); f.held = true; f.tired = 0; } else if (this.mode === 'stuck' && this.t > 6) { this.mode = 'chase'; this.t = 0; f.held = false; f.tired = 0; f.startBurst(); this.sfx('roar'); }
        if (d > 38) { this.alive = false; G.onBossLeft(this); } this.touch = Math.max(0, (this.touch || 0) - dt); if (this.mode === 'chase' && d < .75 + this.size * .33 && this.touch <= 0 && (!fish || f.phase === 'air' || f.phase === 'wobble')) { this.touch = 2.2; G.bite(this, target); }
      } else { if (!this.sea || this.t - this.seaT > 2) { this.sea = toSea(this.pos.x, this.pos.z); this.seaT = this.t; if (this.seaYaw === undefined || this.sea) this.seaYaw = -this.sea.a + (this.r() - .5) * .9; } if (f.phase === 'curl') this.face(this.seaYaw, dt * 1.6); }
      if (this.falling) { this.vfall -= 9.8 * dt; this.y += this.vfall * dt; if (this.y <= 0) { this.y = 0; this.falling = false; f.amp = .6; f.go('wobble', .7); this.sfx('flop'); this.squishV += 6; } } 
      f.update(dt); if (fish) { speed = f.vx; if (!this.falling) this.y = f.y; if (f.phase === 'rest' && this.boss && this.mode === 'chase' && f.t > .5) f.startBurst(); }
      else speed = this.crawl(dt);
      this.pos.x += Math.cos(this.yaw) * speed * dt + this.pushV.x * dt; this.pos.z += -Math.sin(this.yaw) * speed * dt + this.pushV.z * dt; this.pushV.multiplyScalar(Math.exp(-dt * 5)); const g = ground(this.pos.x, this.pos.z); this.pos.y += (g - this.pos.y) * Math.min(1, dt * 14);
      if (!this.boss && g < -.12 && this.y < .1) { this.alive = false; G.fx.splash(this.pos.x, this.pos.z, 1); this.sfx('splash'); this.sfx('whistledown', { vol: .5 }); G.toast('It got away. It seemed smug.'); } if (this.boss && g < -.5) this.pos.addScaledVector(new V(G.head.x - this.pos.x, 0, G.head.z - this.pos.z).normalize(), dt * 3);
    }
    for (const e of f.drain()) { const held = this.mode === 'held'; if (e === 'gasp') { this.sfx(this.r() < .75 ? 'gasp' : 'pant', { vol: held ? .5 : .42 }); if (this.r() < .22) this.sfx('sputter', { vol: .35 }); } else if (e === 'slap') this.sfx('flop', { vol: .6 }); else if (e === 'land') { this.sfx('flop', { vol: 1 }); if (this.r() < .5) this.sfx('goosh', { vol: .3 }); this.squishV += 2.5; G.fx.burst(this.pos, [.45, .4, .3], this.boss ? 14 : 4, this.boss ? 3 : 1, this.boss ? .13 : .035); } else if (e === 'hop' && this.boss) this.sfx('goosh', { vol: .8 }); }
    this.pose(dt, f.bend, f.mouth, f.gill, f.swell, f.tilt, f.wave, f.waveT);
  }
  crawl(dt) { // non-fish: legs/arms do the work, in bursts with pauses. no flopping.
    const cyc = this.boss ? 1 : (this.t % 3.4) / 3.4 < .55 ? 1 : 0, stuck = this.mode === 'stuck' || this.f.dazed > 0; const v = stuck ? 0 : cyc * (this.body === 'snap' ? .22 : this.body === 'crawl' ? .32 : .55) * (this.boss ? 4.6 : 1); this.legs += dt * (stuck ? 14 : v * 11 / Math.sqrt(this.size)); if (!this.boss) this.face(this.seaYaw || 0, dt * 2); this.moving = v; if (v && Math.random() < dt * 5) this.sfx(this.body === 'crawl' ? 'squelch' : 'reel', { vol: this.boss ? .5 : .25 }); return this.body === 'crawl' ? v * (.5 + .5 * Math.sin(this.legs * 1.5)) * 1.6 : v; }
  face(y, k) { let d = y - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, k); }
  pose(dt, bend, mouth, gill, swell, tilt, wave, waveT) {
    if (!this.m) return; this.vis.bend = bend; this.vis.mouth = mouth; this.vis.tilt = tilt; this.squishV += (-this.squish * 190 - this.squishV * 7) * dt; this.squish += this.squishV * dt; const s = Math.max(-.35, Math.min(.35, this.squish)); const root = this.root, roll = this.roll, held = this.mode === 'held' || this.net?.held;
    if (held && this.hand) { this.hand.matrixWorld.decompose(root.position, root.quaternion, root.scale); this.pos.copy(root.position); } else { root.position.set(this.pos.x, this.pos.y + this.y, this.pos.z); root.rotation.set(0, this.yaw, 0); }
    root.scale.set(1 + s * .5, 1 - s, 1 + s * .5);
    if (this.body === 'fish') {
      const u = this.uni; u.uBend.value.z = bend; u.uBend.value.w = swell * 2.2; u.uWave.value.x = wave; u.uWave.value.y = waveT * 2.2; const inner = this.m.root;
      if (this.mode === 'arc') { roll.rotation.set(0, 0, Math.cos(Math.min(1, this.t / this.arcT) * Math.PI) * .8); inner.rotation.y = 0; roll.position.y = 0; }
      else if (held) { roll.rotation.set(-Math.PI / 2, 0, 0); inner.rotation.y = -bend / 2; roll.position.y = .03; }
      else { // lying on its side, bending up off the floor at both ends
        const sd = this.f.side; roll.rotation.set(-Math.PI / 2 * sd + tilt * .5, 0, tilt * .25); inner.rotation.y = -bend * sd / 2; u.uBend.value.z = bend * sd; u.uWave.value.x = wave * sd; roll.position.y = floorLift(this.headX, this.tailX, this.noseX, bend, this.thick); }
      if (this.jaw) this.jaw.rotation.z = -.06 - mouth * .46; 
    } else {
      const L = this.legs, b = this.body; if (this.jaw) this.jaw.rotation.z = .05 + (mouth > .6 ? .7 : mouth * .35); const a = this.mode === 'arc' ? this.t * 5 : 0;
      roll.rotation.set(Math.sin(L) * (b === 'scuttle' ? .07 : .03), a, Math.sin(L * 1.5) * (b === 'crawl' ? .06 : .03)); roll.position.y = held ? 0 : Math.abs(Math.sin(L)) * .035 * this.size; const br = 1 + swell * 1.4; roll.scale.set(b === 'crawl' ? 1 + .10 * Math.sin(L * 1.5) : 1, br - (b === 'crawl' ? .08 * Math.sin(L * 1.5) : 0), 1); if (this.mode === 'stuck') roll.rotation.z += Math.sin(this.t * 17) * .05;
    }
    if (this.mode === 'dying') { const k = Math.min(1, this.t / 2.2); this.roll.rotation.z += k * .5; root.scale.multiplyScalar(1 - k * k * .85); }
    if (this.bar) { this.bar.position.set(this.pos.x, this.pos.y + this.y + (this.boss ? this.size * .5 + 1.1 : .42), this.pos.z); this.bar.lookAt(this.G.head); this.barF.scale.x = Math.max(.001, this.hp / this.maxhp); this.bar.visible = this.mode !== 'arc' && this.hp > 0 && (this.boss || this.hp < this.maxhp); }
  }
  // ---- multiplayer copies ----
  pack() { const r = v => Math.round(v * 100) / 100; return [this.id, this.kind, r(this.pos.x), r(this.pos.y), r(this.pos.z), r(this.y), r(this.yaw), r(this.vis.bend), r(this.vis.mouth), r(this.vis.tilt), r(this.hp), this.mode, this.f.side]; }
  unpack(a) { this.net = { x: a[2], y: a[3], z: a[4], h: a[5], yaw: a[6], bend: a[7], mouth: a[8], tilt: a[9], held: a[11] === 'held' }; this.hp = a[10]; this.dead = !this.boss && this.hp <= 0; this.f.side = a[12] < 0 ? -1 : 1; if (this.mode !== a[11]) { this.mode = a[11]; this.t = 0; } if (!this.seen) { this.pos.set(a[2], a[3], a[4]); this.yaw = a[6]; this.seen = true; } this.age = 0; }
  puppet(dt) { const n = this.net; if (!n) return; this.age += dt; const k = Math.min(1, dt * 11); this.pos.x += (n.x - this.pos.x) * k; this.pos.y += (n.y - this.pos.y) * k; this.pos.z += (n.z - this.pos.z) * k; this.y += (n.h - this.y) * k; this.face(n.yaw, k); const v = this.vis; if (this.arcT === undefined) this.arcT = 1.1; this.legs += dt * (this.mode === 'chase' ? 6 : 2); this.pose(dt, v.bend + (n.bend - v.bend) * k, v.mouth + (n.mouth - v.mouth) * k, 0, .02, v.tilt + (n.tilt - v.tilt) * k, .015, this.t * 5); if (this.age > 1.6) this.alive = false; }
  dispose() { this.G.scene.remove(this.root); if (this.bar) this.G.scene.remove(this.bar); this.G.eyes.remove(this.eyes); if (this.mats) for (const k in this.mats) this.mats[k].dispose(); this.alive = false; }
}
