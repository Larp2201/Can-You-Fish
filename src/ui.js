import * as THREE from 'three';
const FONT = 'Roboto, "Noto Sans", Arial, Helvetica, sans-serif';
export class Panel {
  constructor(w, h, px = 512) { this.w = w; this.h = h; this.c = document.createElement('canvas'); this.c.width = px; this.c.height = Math.round(px * h / w); this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, fog: false, depthTest: true })); this.mesh.renderOrder = 8; this.mesh.visible = false; this.btn = []; this.hover = -1; }
  clear(bg = '#efe3c6', edge = '#3b2414') { const { g, c } = this; g.clearRect(0, 0, c.width, c.height); this.btn = []; if (bg) { g.fillStyle = edge; this.rr(2, 2, c.width - 4, c.height - 4, 22); g.fill(); g.fillStyle = bg; this.rr(10, 10, c.width - 20, c.height - 20, 16); g.fill(); g.fillStyle = 'rgba(90,50,15,.10)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse((i * 137 + 60) % c.width, (i * 89 + 40) % c.height, 34 + i * 9, 24 + i * 5, i, 0, 7); g.fill(); } } }
  rr(x, y, w, h, r) { const g = this.g; g.beginPath(); g.roundRect(x, y, w, h, r); }
  text(t, x, y, size = 28, col = '#2a190d', align = 'left', max = this.c.width - x - 24, lh = 1.22) { const g = this.g; g.font = `bold ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'top'; for (const para of String(t).split('\n')) { let l = ''; for (const w of para.split(' ')) { if (g.measureText(l + w).width > max && l) { g.fillText(l.trim(), x, y); y += size * lh; l = ''; } l += w + ' '; } g.fillText(l.trim(), x, y); y += size * lh; } return y; }
  button(label, sub, x, y, w, h, fn, { col = '#c9572b', off = false } = {}) { const i = this.btn.length, g = this.g, hot = this.hover === i && !off; g.fillStyle = '#3b2414'; this.rr(x, y + 4, w, h, 12); g.fill(); g.fillStyle = off ? '#a3937a' : hot ? '#f08a3c' : col; this.rr(x, y + (hot ? 3 : 0), w, h, 12); g.fill(); const o = hot ? 3 : 0; this.text(label, x + 14, y + o + (sub ? 6 : h / 2 - 13), sub ? 27 : 28, '#ffffff', 'left', w - 20); if (sub) this.text(sub, x + 14, y + o + 41, 21, off ? '#e8dcc4' : '#fff0d8', 'left', w - 20, 1.05); this.btn.push({ t: label, x, y, w, h, fn, off }); }
  done() { this.tex.needsUpdate = true; }
  at(uv) { const x = uv.x * this.c.width, y = (1 - uv.y) * this.c.height; return this.btn.findIndex(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); }
}
// Subtitles that type themselves while the character goes mimimimi
export class Talk {
  constructor(G) { this.G = G; this.p = new Panel(1.36, .48, 1024); this.p.mesh.material.depthTest = false; this.p.mesh.renderOrder = 26; G.scene.add(this.p.mesh); this.q = []; this.cur = null; this.t = 0; }
  say(who, name, lines, at, done) { this.q = lines.slice(); this.who = who; this.name = name; this.at = at; this.done = done; this.next(); }
  next() { const l = this.q.shift(); if (!l) { this.cur = null; this.p.mesh.visible = false; const d = this.done; this.done = null; d?.(); return; } this.cur = l; this.n = 0; this.t = 0; this.shown = -1; this.idle = 0; this.p.mesh.visible = true; }
  press() { if (!this.cur) return false; if (this.n < this.cur.length) this.n = this.cur.length; else this.next(); return true; }
  get busy() { return !!this.cur; } get speaking() { return this.cur && this.n < this.cur.length; }
  update(dt) {
    if (!this.cur) return; this.t += dt; const was = Math.floor(this.n); if (this.n < this.cur.length) { this.n = Math.min(this.cur.length, this.n + dt * 30); const n = Math.floor(this.n); if (Math.floor(was / 3) !== Math.floor(n / 3) && /[a-z0-9]/i.test(this.cur[n - 1] || '')) this.G.sound.play('blip_' + this.who, this.at || null, { vol: .8, vary: .13, ref: 4 }); } else { this.idle += dt; if (this.idle > 6 + this.cur.length * .03) return this.next(); }
    const n = Math.floor(this.n); if (n !== this.shown) { this.shown = n; const p = this.p; p.clear('rgba(18,11,8,.93)', '#e9d9b0'); if (this.name) p.text(this.name, 40, 28, 38, '#ffb347'); p.text(this.cur.slice(0, n), 40, this.name ? 82 : 50, 47, '#ffffff'); if (n >= this.cur.length) p.text(this.G.vr ? 'trigger ▸' : 'click ▸', 984, 312, 28, '#c9a86a', 'right'); p.done(); }
    const m = this.p.mesh, h = this.G.head; if (this.at) { const d = new THREE.Vector3().subVectors(h, this.at).setY(0).normalize(); m.position.copy(this.at).addScaledVector(d, .55); m.position.y = this.who === 'bigpig' ? this.at.y + .52 : Math.min(this.at.y - .46, h.y - .24); if (!this.G.vr) m.position.copy(this.G.front(1.5)).y += this.who === 'bigpig' ? .78 : -.16; } else { m.position.copy(this.G.front(1.5)); } m.lookAt(h);
  }
}
