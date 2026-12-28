// Money, bag, quests. Pure state: the host runs it and everybody else gets a copy.
import { WATER_ANIMALS, BOSSES, BAITS, UPGRADES, QUESTS, TALK, MAIN, WEAPONS, MODS, STUFF, sells } from './data.js';
export const fresh = () => ({ caps: 0, bag: [], baits: { worm: 1 }, up: { line: 0, motor: 0, spud: 0 }, rewards: {}, weapons: {}, mods: {}, stuff: {}, beaten: {}, seen: {}, quest: 0, met: {}, done: false });
const good = n => Number.isInteger(n) && n > 0;
export function price(s, kind) { return Math.round(WATER_ANIMALS[kind].price * (s.rewards.tache ? 1.5 : 1)); }
export function act(s, a) {
  const ev = [];
  const progress = (type, val) => {
    const q = QUESTS[s.quest]; if (!q || s.done) return; const g = q.goal;
    if ((g.talk && type === 'talk' && val === g.talk) || (g.catch && type === 'catch') || (g.sell && type === 'sell') || (g.boss && s.beaten[g.boss])) {
      ev.push({ type: 'questdone', id: q.id, title: q.title }); s.quest++;
      const n = QUESTS[s.quest]; if (!n) { s.done = true; ev.push({ type: 'ending' }); return; }
      if (n.give) for (const [b, c] of Object.entries(n.give)) s.baits[b] = (s.baits[b] || 0) + c;
      ev.push({ type: 'quest', id: n.id, title: n.title, hint: n.hint }); if (n.goal.boss && s.beaten[n.goal.boss]) progress('boss');
    }
  };
  switch (a.type) {
    case 'talk': if (TALK[a.who]) { s.met[a.who] = 1; progress('talk', a.who); } break;
    case 'catch': if (WATER_ANIMALS[a.kind] && s.bag.length < 40) { const first = !s.seen[a.kind]; s.seen[a.kind] = (s.seen[a.kind] || 0) + 1; s.bag.push(a.kind); ev.push({ type: 'caught', kind: a.kind, first }); progress('catch'); } break;
    case 'sellall': if (s.bag.length) { const n = s.bag.length, sum = s.bag.reduce((t, k) => t + price(s, k), 0); s.bag = []; s.caps += sum; ev.push({ type: 'sold', n, sum }); progress('sell'); } break;
    case 'buybait': { const b = BAITS[a.id]; if (!b || !b.price) break; if (s.caps < b.price) { ev.push({ type: 'poor' }); break; } s.caps -= b.price; s.baits[a.id] = (s.baits[a.id] || 0) + 1; ev.push({ type: 'bought', name: b.name }); break; }
    case 'upgrade': { const u = UPGRADES[a.id]; if (!u) break; const l = s.up[a.id], p = u.prices[l]; if (!good(p)) break; if (s.caps < p) { ev.push({ type: 'poor' }); break; } s.caps -= p; s.up[a.id]++; ev.push({ type: 'bought', name: u.name }); break; }
    case 'buy': { const [set, own] = { weapon: [WEAPONS, 'weapons'], mod: [MODS, 'mods'], stuff: [STUFF, 'stuff'] }[a.set] || []; const it = set && Object.hasOwn(set, a.id) ? set[a.id] : null; if (!it || !sells(it, a.island) || a.island >= openIslands(s) || (s[own][a.id] && !it.use)) break; if (s.caps < it.price) { ev.push({ type: 'poor' }); break; } s.caps -= it.price; s[own][a.id] = (s[own][a.id] || 0) + 1; ev.push({ type: 'bought', name: it.name, set: a.set, id: a.id }); break; }
    case 'usebait': if (BAITS[a.id]?.boss && s.baits[a.id] > 0) { s.baits[a.id]--; ev.push({ type: 'used', id: a.id }); } break;
    case 'brain': s.baits.brain = (s.baits.brain || 0) + 1; ev.push({ type: 'brain' }); break;
    case 'refundbait': if (BAITS[a.id]?.boss) s.baits[a.id] = (s.baits[a.id] || 0) + 1; break;
    case 'boss': { const b = BOSSES[a.kind]; if (!b) break; const first = !s.beaten[a.kind]; s.beaten[a.kind] = (s.beaten[a.kind] || 0) + 1; const caps = first ? b.caps : Math.round(b.caps * .4); s.caps += caps; if (b.reward) s.rewards[b.reward] = 1; ev.push({ type: 'bossdown', kind: a.kind, first, caps, part: first ? b.part : null, reward: first ? b.reward : null }); progress('boss'); break; }
    case 'faint': { const lost = Math.floor(s.caps * .1); s.caps -= lost; ev.push({ type: 'fainted', lost, who: a.who }); break; }
  }
  return ev;
}
export const rollFish = (island, r) => { const k = Object.keys(WATER_ANIMALS).filter(k => WATER_ANIMALS[k].island === island); return r < .45 ? k[0] : r < .78 ? k[1] : k[2]; };
export const talkSet = (s, who) => { const q = QUESTS[s.quest]; const t = TALK[who]; if (who === 'bigpig' && s.met.bigpig) return 'again'; return !s.done && q && t[q.id] ? q.id : 'any'; };
export const revive = j => { const f = fresh(); try { const o = typeof j === 'string' ? JSON.parse(j) : j; for (const k in f) if (o && typeof o[k] === typeof f[k]) f[k] = o[k]; f.bag = f.bag.filter(k => WATER_ANIMALS[k]); f.quest = Math.max(0, Math.min(QUESTS.length, f.quest | 0)); } catch { return fresh(); } return f; };
// islands open one at a time: beat the boss, the next one appears
export const openIslands = s => { let n = 1; while (n < MAIN.length && s.beaten[MAIN[n - 1]]) n++; return n; };
