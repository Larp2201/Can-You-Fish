// Real recordings only (see audio/CREDITS.md). 3D positioned, pitch wobbled so nothing repeats exactly.
const SETS = { slap: 3, flop: 3, goosh: 3, gasp: 5, pant: 4, sputter: 4, plop: 5, splash: 6, squelch: 6, bubble: 3, roar: 6, ow: 5, scream: 2, die: 3, burp: 2, cough: 3, mumble: 6, coo: 2, huh: 0, boing: 4, fanfare: 2, thud: 3, clank: 2, coins: 4, click: 2, reel: 2, snap: 0, swish: 3, whistleup: 0, whistledown: 3, whistledrunk: 0, thunder: 0, door: 0, gull: 0, celloC2: 0, celloG2: 0, celloD3: 0, celloA3: 0, bowC2: 0, bowG2: 0, bowD3: 0, bowA3: 0, loop_waves: 0, loop_fire: 0, loop_water: 0, loop_motor: 0 };
for (const w of ['fumes', 'deborah', 'gary', 'pam', 'keith', 'bigpig', 'brian', 'krunken', 'narrator']) SETS['blip_' + w] = 3;
export class Sound {
  constructor() { this.b = {}; this.loops = {}; this.tune = null; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.out = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = .85; this.out.connect(this.master).connect(c.destination); this.musicG = c.createGain(); this.musicG.gain.value = .3; this.musicG.connect(this.out);
    this.loading = Promise.all(Object.entries(SETS).flatMap(([k, n]) => (n ? Array.from({ length: n }, (_, i) => k + (i + 1)) : [k]).map(async f => { try { this.b[f] = await c.decodeAudioData(await (await fetch(`audio/${f}.mp3`)).arrayBuffer()); } catch (e) { console.warn('sound', f, e); } })));
    this.loading.then(() => this.music());
  }
  listener(m) { const l = this.ctx?.listener; if (!l) return; const e = m.elements; if (l.positionX) { l.positionX.value = e[12]; l.positionY.value = e[13]; l.positionZ.value = e[14]; l.forwardX.value = -e[8]; l.forwardY.value = -e[9]; l.forwardZ.value = -e[10]; l.upX.value = e[4]; l.upY.value = e[5]; l.upZ.value = e[6]; } else { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } }
  play(name, pos, { vol = 1, rate = 1, vary = .1, ref = 2.5 } = {}) {
    if (!this.ctx) return; const n = SETS[name], buf = this.b[n ? name + (1 + Math.floor(Math.random() * n)) : name]; if (!buf) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate * (1 + (Math.random() - .5) * 2 * vary); g.gain.value = vol; s.connect(g);
    if (pos) { const p = this.pan(pos, ref); g.connect(p).connect(this.out); } else g.connect(this.out); s.start(); return s;
  }
  pan(pos, ref) { const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.3; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); return p; }
  loop(name, pos, vol, rate = 1, ref = 4) {
    if (!this.ctx) return; let l = this.loops[name]; if (!l) { if (!this.b[name] || vol <= 0) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.b[name]; s.loop = true; s.loopStart = .1; s.loopEnd = s.buffer.duration - .1; g.gain.value = 0; s.connect(g); let p = null; if (pos) { p = this.pan(pos, ref); g.connect(p).connect(this.out); } else g.connect(this.out); s.start(); l = this.loops[name] = { s, g, p }; }
    l.g.gain.setTargetAtTime(vol, this.ctx.currentTime, .15); l.s.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, .1); if (l.p && pos && l.p.positionX) { l.p.positionX.value = pos.x; l.p.positionY.value = pos.y; l.p.positionZ.value = pos.z; }
  }
  // a cello, plucked by someone who has had one lesson
  music() {
    const S = { C: ['celloC2', 0], D: ['celloC2', 2], Eb: ['celloC2', 3], F: ['celloC2', 5], G: ['celloG2', 0], Ab: ['celloG2', 1], Bb: ['celloG2', 3], c: ['celloG2', 5], d: ['celloD3', 0], eb: ['celloD3', 1], f: ['celloD3', 3], g: ['celloD3', 5], a: ['celloA3', 0], bb: ['celloA3', 1] };
    const calm = 'C . G . eb . G c | F . c . Ab . . . | G . d . f d Bb . | C . G Eb C . . .'.split(/[ |]+/), boss = 'C C eb C F# C Eb D | C C eb g f eb d Bb | Ab Ab c Ab G G Bb G | C . C Eb . C G .'.replace('F#', 'F').split(/[ |]+/); let i = 0, next = this.ctx.currentTime + .5; this.mode = 'calm';
    setInterval(() => { if (this.ctx.state !== 'running') { next = this.ctx.currentTime + .3; return; } while (next < this.ctx.currentTime + .5) { const b = this.mode === 'boss', T = b ? boss : calm, n = S[T[i % T.length]], st = b ? .2 : .42; if (n && (b || Math.floor(i / 32) % 3 !== 2)) this.note(n, next + Math.random() * .035, b ? .95 : .7); if (b && i % 8 === 0) this.note(['bowC2', T === boss && i % 32 > 15 ? -4 : 0], next, .8); i++; next += st; } }, 200);
  }
  note([k, semi], t, v) { const b = this.b[k]; if (!b) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = 2 ** ((semi + (Math.random() - .5) * .45) / 12); g.gain.value = v; s.connect(g).connect(this.musicG); s.start(t); }
}
