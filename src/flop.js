// How a fish behaves on dry land. No graphics in here, so it can be tested.
// Real ones mostly LIE there gasping. Then they tense up into a slow U, snap flat, hop a bit, wobble, and lie there again.
export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const G = 9.8;

export class Flopper {
  constructor({ size = .5, seed = 1, hop = .4, boss = false } = {}) {
    this.size = size; this.r = rng(seed); this.hop = hop; this.boss = boss;
    this.slow = boss ? 1.35 : 1;            // heavy things take longer to do everything
    this.tired = 0; this.phase = 'rest'; this.t = 0; this.dur = 1; this.left = 0; this.from = 0; this.to = 0;
    this.bend = 0; this.wave = 0; this.waveT = 0; this.mouth = 0; this.gill = 0; this.swell = 0; this.tilt = 0; this.y = 0; this.vy = 0; this.vx = 0; this.side = this.r() < .5 ? -1 : 1;
    this.breath = this.r() * 2; this.events = []; this.held = false; this.dazed = 0; this.clock = 0; this.go('rest', .9 + this.r());
  }
  go(phase, dur) { this.phase = phase; this.t = 0; this.dur = dur; this.from = this.bend; }
  get resting() { return this.phase === 'rest' && this.y === 0; }
  hit(power = 1) { this.dazed = Math.max(this.dazed, 1.4 * power); this.from = this.bend; this.amp = clamp(.9 * power, .5, 1.3); this.go('wobble', .9 * this.slow); }
  startBurst() { this.left = 1 + Math.floor(this.r() * (this.tired > .6 ? 1.3 : 2.6)); this.curl(); }
  curl() { this.to = (.75 + this.r() * .55) * (1 - this.tired * .3); this.go('curl', (.42 + this.r() * .4 + this.tired * .25) * this.slow); }
  breathe(dt) {
    // slow gulp: mouth drops open, hangs there, shuts. gills lag behind.
    const rate = (this.phase === 'rest' ? .52 : .7) / (this.boss ? 1.3 : 1) * (1 + .25 * this.tired); const was = this.breath; this.breath += dt * rate;
    const p = this.breath % 1, open = p < .28 ? smooth(p / .28) : p < .5 ? 1 : p < .8 ? 1 - smooth((p - .5) / .3) : 0, q = (this.breath - .22 + 10) % 1;
    const big = .7 + .3 * Math.sin(Math.floor(this.breath) * 2.4);
    this.mouth += ((.12 + .88 * open * big) - this.mouth) * Math.min(1, dt * 14); this.gill = q < .3 ? smooth(q / .3) : q < .7 ? 1 - smooth((q - .3) / .4) : 0; this.swell = open * .05;
    if (Math.floor(was) !== Math.floor(this.breath)) this.events.push('gasp');
  }
  update(dt) {
    dt = Math.min(dt, .05); this.clock += dt; this.t += dt; this.vx = 0; this.breathe(dt); this.dazed = Math.max(0, this.dazed - dt);
    if (!this.held) this.tired = Math.min(1, this.tired + dt / 45);
    const k = clamp(this.t / this.dur, 0, 1); this.waveT += dt * (this.held ? 9 : 5);
    let wantWave = .012;
    switch (this.phase) {
      case 'rest': {                                    // limp, just breathing, tail trembling now and then
        this.bend += ((.07 + .05 * Math.sin(this.breath * 6.28)) - this.bend) * Math.min(1, dt * 3); wantWave = Math.sin(this.clock * 1.7 + this.side) > .72 ? .07 : .012; this.tilt += (0 - this.tilt) * Math.min(1, dt * 3);
        if (k >= 1 && !this.dazed) { if (this.held) this.go('squirm', .5 + this.r() * .6); else if (this.r() < .3) { this.to = (.4 + this.r() * .3); this.go('twitch', .3 * this.slow); } else this.startBurst(); } break; }
      case 'squirm': this.bend = this.from * (1 - k) + Math.sin(k * Math.PI * 3) * .55 * Math.sin(k * Math.PI); wantWave = .10; if (k >= 1) this.go('rest', .5 + this.r() * .9); break;
      case 'twitch':                                    // one small jerk: tail lifts and slaps down, going nowhere
        this.bend = this.from + (this.to - this.from) * Math.sin(Math.PI * Math.pow(k, .6)); if (k >= 1) { this.events.push('slap'); this.amp = .22; this.go('wobble', .45 * this.slow); } break;
      case 'curl': {                                    // head and tail strain up off the floor, shaking with effort
        this.bend = this.from + (this.to - this.from) * smooth(k) + Math.sin(this.clock * 46) * .022 * k; wantWave = .02; if (k >= 1) this.go('snap', .10 * this.slow); break; }
      case 'snap':
        this.bend = this.from + (-.5 - this.from) * k * k; if (k >= 1) { const h = this.hop * (1 - .45 * this.tired) * (.7 + this.r() * .6); this.vy = Math.sqrt(2 * G * h * (this.boss ? .55 : .5)); this.air = 2 * this.vy / G; this.speed = h * (this.boss ? 2.2 : 1.9) / this.air; this.spin = (this.r() - .5) * .9; this.events.push('hop'); this.go('air', this.air); } break;
      case 'air':
        this.vy -= G * dt; this.y = Math.max(0, this.y + this.vy * dt); this.vx = this.speed; this.tilt = Math.sin(k * Math.PI) * this.spin; this.bend += ((.35 * Math.sin(k * 9)) - this.bend) * Math.min(1, dt * 12); wantWave = .05;
        if (this.y <= 0 && this.vy < 0) { this.y = 0; this.vy = 0; this.amp = .5; this.events.push('land'); this.left--; this.go('wobble', (.55 + this.r() * .3) * this.slow); } break;
      case 'wobble':                                    // flab settling
        this.bend = this.amp * Math.exp(-k * 3.6) * Math.cos(k * 15) + .07 * k; wantWave = .03 * (1 - k); if (this.y > 0) { this.vy -= G * dt; this.y = Math.max(0, this.y + this.vy * dt); }
        if (k >= 1) { if (this.left > 0 && !this.dazed) this.curl(); else { this.left = 0; this.go('rest', (1.1 + this.r() * 1.5 + this.tired * 1.6) * (this.boss ? 1.25 : 1)); } } break;
    }
    this.wave += (wantWave - this.wave) * Math.min(1, dt * 8); return this;
  }
  drain() { const e = this.events; this.events = []; return e; }
}

// Same maths as the shader: bends everything behind headX round a curve. `total` is the full angle from head to tail.
export function bendPoint(x, z, headX, tailX, total, out = {}) {
  const L = headX - tailX, c = Math.abs(total) < 1e-3 ? 1e-3 / L : total / L, s = Math.max(0, headX - x), th = c * s;
  if (x >= headX) { out.x = x; out.z = z; return out; }
  out.x = headX - Math.sin(th) / c + z * Math.sin(th); out.z = (1 - Math.cos(th)) / c + z * Math.cos(th); return out;
}
// Lying on its side: how far to raise it so the lowest bit of the curve touches the floor
export function floorLift(headX, tailX, noseX, total, thick) {
  const b = -total / 2, p = {}; let lo = 1e9;
  for (let i = 0; i <= 8; i++) { const x = noseX + (tailX - noseX) * i / 8, w = thick * Math.sin(Math.PI * Math.min(1, .25 + i / 11)); bendPoint(x, 0, headX, tailX, total, p); const h = -Math.sin(b) * p.x + Math.cos(b) * p.z; lo = Math.min(lo, h - w); }
  return -lo;
}
