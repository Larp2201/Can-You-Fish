// Swing, wait, yank, reel. The bobber is a fishing float with regrets.
import * as THREE from 'three';
import { BAITS, BOSSES, ISLANDS, WATER_ANIMALS } from './data.js';
import { rollFish } from './rules.js';
import { ground, height, islandAt, onDock } from './terrain.js';
import { waveAt } from './world.js';
const V = THREE.Vector3, SEG = 14;
export class Fishing {
  constructor(G) { this.G = G; this.state = 'idle'; this.t = 0; this.bob = new THREE.Group(); const m = c => new THREE.MeshLambertMaterial({ color: c }); this.bob.add(new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), m(0xd8d2c0))); const top = new THREE.Mesh(new THREE.SphereGeometry(.057, 10, 5, 0, 6.3, 0, 1.45), m(0xc83a24)); this.bob.add(top); G.scene.add(this.bob); this.vel = new V(); this.lineG = new THREE.BufferGeometry(); this.lineP = new Float32Array((SEG + 1) * 3); this.lineG.setAttribute('position', new THREE.BufferAttribute(this.lineP, 3)); this.line = new THREE.Line(this.lineG, new THREE.LineBasicMaterial({ color: 0xe8e0cc })); this.line.frustumCulled = false; G.scene.add(this.line); this.tension = 0; this.shadow = new THREE.Mesh(new THREE.CircleGeometry(.5, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x05100f, transparent: true, opacity: .55, depthWrite: false })); this.shadow.visible = false; G.scene.add(this.shadow); }
  reset(msg) { this.state = 'idle'; this.t = 0; this.tension = 0; this.shadow.visible = false; this.wantBoss = null; if (msg) this.G.toast(msg); }
  cast(v) { this.state = 'fly'; this.t = 0; this.vel.copy(v); this.bob.position.copy(this.G.tip); this.G.sound.play('swish', this.G.tip); this.G.sound.play('whistleup', this.G.tip, { vol: .25, rate: 1.3 }); }
  hook() { // yank!
    if (this.state !== 'bite') { if (this.state === 'wait') { this.reset('Too early. It was only looking.'); } return; }
    if (this.wantBoss) { const b = this.wantBoss; this.G.act({ type: 'usebait', id: BOSSES[b].bait }); this.G.spawnBoss(b, this.bob.position.clone()); this.G.bait = 'worm'; this.reset(); return; }
    this.kind = rollFish(this.isl < 0 ? 0 : this.isl, Math.random()); this.def = WATER_ANIMALS[this.kind]; this.state = 'reel'; this.t = 0; this.run = 0; this.runT = 1.2; this.tension = .15; this.G.sound.play('splash', this.bob.position); this.G.sound.play('boing', this.bob.position, { vol: .4 }); this.G.buzz(1, 160); this.G.toast('GOT ONE! Reel it in. Stop reeling when it pulls!', 2.6); this.shadow.visible = true;
  }
  update(dt, inp) { // inp: {reel: metres wanted this frame, up: rod speed upward}
    const G = this.G, tip = G.tip, b = this.bob.position; this.t += dt; const on = G.tool === 'rod' && !G.swim;
    if (!on && this.state !== 'idle') this.reset(); this.bob.visible = this.line.visible = on; if (!on) return; const W = waveAt(b.x, b.z, G.time);
    switch (this.state) {
      case 'idle': { const want = tip.clone(); want.y -= .45; this.vel.addScaledVector(want.sub(b), dt * 60).multiplyScalar(Math.exp(-dt * 5)); b.addScaledVector(this.vel, dt); if (b.distanceTo(tip) > 1.2) { b.copy(tip); b.y -= .45; this.vel.set(0, 0, 0); } break; }
      case 'fly': { this.vel.y -= 9.8 * dt; b.addScaledVector(this.vel, dt); const g = ground(b.x, b.z); if (g > -.15 && b.y < g + .05) { G.sound.play('thud', b, { vol: .6 }); this.reset('That is land. The wet bit is the sea.'); } else if (b.y < W) { b.y = W; this.state = 'wait'; this.t = 0; this.isl = islandAt(b.x, b.z, 2.2); const bt = BAITS[G.bait]; this.wantBoss = null; let msg = null; if (bt?.boss) { const bo = BOSSES[bt.boss]; if (G.aboard) msg = 'He is too big for the boat. Fish from the land.'; else if (bo.island !== this.isl) msg = `${bo.name} does not live here.\nTry ${ISLANDS[bo.island].name}.`; else if (!(G.state.baits[G.bait] > 0)) { G.bait = 'worm'; } else if (G.boss) msg = 'One disaster at a time.'; else this.wantBoss = bt.boss; } if (msg) { this.reset(msg); break; } this.when = (this.wantBoss ? 3.5 : 1.8) + Math.random() * (this.wantBoss ? 2 : 3.6); this.nib = this.when * .45; G.fx.splash(b.x, b.z, .5); G.sound.play('plop', b); } break; }
      case 'wait': b.y = W + (Math.abs(this.t - this.nib) < .15 || Math.abs(this.t - this.nib - .5) < .1 ? -.05 : 0); if (Math.abs(this.t - this.nib) < dt) G.buzz(.2, 40); if (this.t > this.when) { this.state = 'bite'; this.t = 0; G.sound.play('splash', b, { vol: this.wantBoss ? 1.5 : .8 }); G.sound.play('bubble', b); G.fx.splash(b.x, b.z, this.wantBoss ? 2.5 : 1); G.buzz(1, 350); if (this.wantBoss) G.sound.play('roar', b, { rate: .6 }); } break;
      case 'bite': b.y = W - .16 + Math.sin(this.t * 34) * .05; this.shadow.visible = true; if (inp.up > 1.5) this.hook(); else if (this.t > (this.wantBoss ? 3 : 2.1)) this.reset('It ate the worm and left. Rude.'); break;
      case 'reel': {
        const d = new V(tip.x - b.x, 0, tip.z - b.z), L = d.length(); d.normalize(); this.runT -= dt; if (this.runT < 0) { this.run = this.run ? 0 : 1; this.runT = this.run ? .8 + Math.random() * 1.1 : 1.3 + Math.random() * 1.6; if (this.run) { G.sound.play('splash', b, { vol: .5 }); G.buzz(.7, 200); this.side = Math.random() < .5 ? -1 : 1; } }
        const pull = this.run ? this.def.pull * 2.1 : 0, tough = 1 + G.state.up.line * .45, rate = inp.reel / Math.max(dt, .001); let mv = inp.reel * (this.run ? .3 : 1) - pull * dt; const nx = b.x + d.x * mv + (this.run ? -d.z * this.side * dt * .9 : 0), nz = b.z + d.z * mv + (this.run ? d.x * this.side * dt * .9 : 0); if (height(nx, nz) < -.1 || mv > 0) { b.x = nx; b.z = nz; } b.y = W - .1 + Math.sin(this.t * 11) * .04 * (1 + this.run);
        this.tension += dt * ((this.run ? (rate > .3 ? 1.15 * this.def.pull + .35 : -.12) : rate > .3 ? .02 : -.45) / tough); this.tension = Math.max(0, this.tension); if (inp.reel > 0) { this.click = (this.click || 0) + inp.reel; if (this.click > .22) { this.click = 0; G.sound.play('reel', G.tip, { vol: .5, rate: 1 + this.tension * .6 }); G.buzz(.15 + this.tension * .5, 20); } }
        if (this.run && Math.random() < dt * 9) G.fx.splash(b.x, b.z, .35);
        if (this.tension >= 1) { G.sound.play('snap', tip); G.buzz(1, 300); this.reset('SNAP. The string was mostly hope.'); } else if (L > 32) this.reset('It has gone home.'); else if (L < 2.6 || height(b.x, b.z) > -.14) { const k = this.kind, p = b.clone(); this.reset(); G.landed(k, p); } break; }
    }
    this.shadow.position.set(b.x, W + .03, b.z); this.shadow.scale.setScalar(this.wantBoss ? 3.2 : 1);
    const taut = this.state === 'reel' ? 0 : this.state === 'idle' ? .02 : Math.min(1.2, tip.distanceTo(b) * .12); for (let i = 0; i <= SEG; i++) { const k = i / SEG; this.lineP[i * 3] = tip.x + (b.x - tip.x) * k; this.lineP[i * 3 + 1] = tip.y + (b.y - tip.y) * k - taut * 4 * k * (1 - k) * .5; this.lineP[i * 3 + 2] = tip.z + (b.z - tip.z) * k; } this.lineG.attributes.position.needsUpdate = true; this.line.material.color.setHSL(.1 - this.tension * .1, this.tension, .85 - this.tension * .3);
  }
}
