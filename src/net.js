// Co-op. One person hosts, everybody connects to them. Nothing that arrives here is trusted.
const PRE = 'canyoufish-v1-', AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const num = v => Number.isFinite(v) && Math.abs(v) < 5000; export const nums = (a, n) => Array.isArray(a) && a.length <= n && a.every(num);
export const MAX = 3; // you and two mates
export const newCode = () => Array.from({ length: 4 }, () => AB[Math.floor(Math.random() * AB.length)]).join('');
export class Net {
  constructor(on) { this.on = on; this.conns = new Map(); this.pending = 0; this.role = 'solo'; this.code = ''; this.me = 'me'; }
  get online() { return this.role !== 'solo'; } get count() { return this.role === 'host' ? this.conns.size + 1 : this.peers || 1; }
  peer(id) { return new Promise((ok, no) => { if (!window.Peer) return no(Error('multiplayer library missing')); const p = new window.Peer(id, { debug: 0 }); const t = setTimeout(() => no(Error('could not reach the matchmaking server')), 12000); p.on('open', i => { clearTimeout(t); this.me = i; ok(p); }); p.on('error', e => { clearTimeout(t); no(e); this.on.error?.(e); }); p.on('disconnected', () => { try { if (!p.destroyed) p.reconnect(); } catch {} }); this.p = p; }); }
  async host() { for (let i = 0; i < 4; i++) { const code = newCode(); try { const p = await this.peer(PRE + code); this.role = 'host'; this.code = code; p.on('connection', c => { if (this.conns.size + this.pending >= MAX - 1) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; } this.pending++; const free = () => { if (!c.counted) { c.counted = true; this.pending--; } }; c.on('open', free); c.on('close', free); setTimeout(free, 15000); this.wire(c); }); return code; } catch (e) { if (e.type !== 'unavailable-id') throw e; } } throw Error('no free room codes'); }
  async join(code) { code = String(code).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (code.length !== 4) throw Error('codes are 4 letters'); const p = await this.peer(undefined); return new Promise((ok, no) => { const c = p.connect(PRE + code, { reliable: true }), t = setTimeout(() => no(Error('nobody is hosting ' + code)), 12000); c.on('open', () => setTimeout(() => { if (this.full) { this.full = false; clearTimeout(t); p.destroy(); return no(Error('That room is full. 3 people max.')); } clearTimeout(t); this.role = 'client'; this.code = code; ok(code); }, 500)); p.on('error', e => { clearTimeout(t); no(e.type === 'peer-unavailable' ? Error('nobody is hosting ' + code) : e); }); this.wire(c); }); }
  wire(c) { c.on('open', () => { this.conns.set(c.peer, c); this.on.join?.(c.peer); }); c.on('data', d => this.recv(c.peer, d)); const bye = () => { if (this.conns.delete(c.peer)) this.on.leave?.(c.peer); }; c.on('close', bye); c.on('error', bye); }
  recv(from, m) {
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'full') { this.full = true; return; } let src = from; if (this.role === 'client' && typeof m.f === 'string') src = m.f.slice(0, 80);
    if (this.role === 'host' && ['pose', 'cr', 'boat', 'dmg', 'hurt', 'slap', 'fx'].includes(m.t)) { const r = { ...m, f: from }; for (const [id, c] of this.conns) if (id !== from && c.open) c.send(r); }
    if (this.role === 'client' && m.t === 'n' && num(m.n)) this.peers = m.n; this.on.msg(src, m);
  }
  send(m) { for (const c of this.conns.values()) if (c.open) try { c.send(m); } catch {} }
  to(id, m) { const c = this.conns.get(id); if (c?.open) c.send(m); }
}
