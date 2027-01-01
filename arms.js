// Lockdown: what survivors find to defend themselves, and the spikes that hurt whoever steps on them. The host decides, the others ask; see crowd.js.
import * as M from './map.js';
import * as G from './game.js';

export const ARMS = {
  taser: { name: 'Taser', range: 8, about: 'Click: stun a hunter' },
  beartrap: { name: 'Bear trap', range: 0, about: 'Click: set it on the floor' },
  portal_gun: { name: 'Portal gun', range: 16, about: 'Click: teleport a hunter away' },
};
export const STUN = { taser: 4, beartrap: 6, portal_gun: 1.5, spikes: 3 }, TOUGH = 4, LIMP = 8, SPIKES = 16; // seconds; TOUGH: cannot be stunned again right after
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), uses = (g) => 2 + Math.floor(g.rand() * 5), pick = (g, l) => l[Math.floor(g.rand() * l.length)];
export const armed = (g, p) => g.arms.find((a) => a.by === p.seat);
const exits = (o, r) => M.EXITS.some((e) => gap(e, o) < r);

// A free place on the floor somewhere in town that `ok` likes
export function anywhere(g, ok = () => true, tries = 300) {
  for (let i = 0; i < tries; i++) { const o = { x: Math.floor(g.rand() * M.W) + 0.5, z: Math.floor(g.rand() * M.H) + 0.5 }; if (M.walkable(o.x, o.z) && M.roomAt(o.x, o.z) !== 'bay' && ok(o) && M.path(o.x, o.z, M.START.x, M.START.z)) return o; }
  return null;
}
// Never in a doorway, at a breaker, at an exit or where the round starts: there must be a way round
const pit = (g) => anywhere(g, (o) => !M.cell(Math.floor(o.x), Math.floor(o.z)).door && !exits(o, 7) && !g.boxes.some((b) => gap(b, o) < 2.5) && !M.STARTS.some((s) => gap(s, o) < 2.5) && !g.spikes.some((s) => gap(s, o) < 6)) || { ...M.STARTS[0] };
export function lay(g, spots) {
  const kinds = Object.keys(ARMS); g.arms = spots.slice(0, 6 + Math.ceil(g.crew.length * 0.6)).map(([x, z, y], i) => ({ kind: kinds[i % 3], x, z, y, uses: uses(g), by: -1 }));
  g.spikes = []; for (let i = 0; i < SPIKES; i++) g.spikes.push({ ...pit(g), turn: Math.round(g.rand() * 360), up: 0 }); g.set = [];
}
// Used up: another one of its kind turns up somewhere else
function renew(g, a) { const free = M.SPOTS.filter(([x, z]) => ![...g.arms, ...g.cells.filter((c) => !c.got)].some((o) => o.by === undefined || o.by < 0 ? gap(o, { x, z }) < 0.5 : false)), [x, z, y] = pick(g, free); Object.assign(a, { by: -1, x, z, y, uses: uses(g) }); }
// Caught, gone or swapped for another: it stays where its owner stood
export function letGo(g, p) { const a = armed(g, p); if (a) Object.assign(a, { by: -1, x: p.hide ? p.hide.outX : p.x, z: p.hide ? p.hide.outZ : p.z, y: 0 }); }

export function take(g, p, i) { const a = g.arms[i]; if (!a || a.by >= 0 || gap(a, p) > 3.2) return; letGo(g, p); a.by = p.seat; g.events.push({ type: 'arm', who: p.seat, i }); }
export function fire(g, p) {
  const a = armed(g, p); if (!a || p.hide || p.cool > 0) return; p.cool = 0.7; const how = ARMS[a.kind], dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw); a.uses--;
  if (a.kind === 'beartrap') { const o = { x: p.x + dx * 0.9, z: p.z + dz * 0.9 }; if (!M.sees(p.x, p.z, o.x, o.z)) Object.assign(o, { x: p.x, z: p.z }); M.collide(o, 0.3); g.set.push({ ...o, turn: Math.round(p.yaw * 57.3) }); if (g.set.length > 40) g.set.shift(); g.events.push({ type: 'set', who: p.seat, ...o }); }
  else {
    const ahead = (c) => (c.x - p.x) * dx + (c.z - p.z) * dz, hit = g.cats.filter((c) => { const f = ahead(c), side = Math.abs((c.x - p.x) * dz - (c.z - p.z) * dx); return c.mode !== 'pen' && f > 0 && f < how.range && side < 0.6 + f * 0.05 && M.sees(p.x, p.z, c.x, c.z); }).sort((a, b) => ahead(a) - ahead(b))[0];
    let far = 0; while (far < how.range && M.roomAt(p.x + dx * (far + 0.3), p.z + dz * (far + 0.3))) far += 0.3; const to = hit || { x: p.x + dx * far, z: p.z + dz * far };
    g.events.push({ type: 'shot', kind: a.kind, who: p.seat, x: p.x, z: p.z, tx: to.x, tz: to.z, hit: !!hit });
    if (hit && !(hit.tough > 0)) { if (a.kind === 'portal_gun') warp(g, hit, p); stun(g, hit, a.kind); }
  }
  if (a.uses < 1) { renew(g, a); g.events.push({ type: 'empty', who: p.seat, kind: a.kind }); }
}
function stun(g, c, how) { const e = { type: 'stun', cat: g.cats.indexOf(c), how, secs: STUN[how], held: how === 'beartrap' || how === 'spikes' }; c.tough = e.secs + TOUGH; apply(g, e); g.events.push(e); }
function warp(g, c, by) {
  const live = G.active(g), o = anywhere(g, (q) => gap(q, by) > 35 && !live.some((p) => gap(p, q) < 12) && !exits(q, 15)) || anywhere(g, (q) => gap(q, by) > 25); if (!o) return;
  const e = { type: 'warp', cat: g.cats.indexOf(c), x: o.x, z: o.z, fx: c.x, fz: c.z }; apply(g, e); g.events.push(e);
}
// What an event changes on every computer, the host's included
export function apply(g, e) {
  const c = g.cats[e.cat], p = c && c.who >= 0 && G.who(g, c.who);
  if (e.type === 'stun' && c) { c.stun = e.secs; c.fake = null; if (p) { if (p.inside >= 0) g.dolls[p.inside].on = false; Object.assign(p, { dazed: e.secs, held: e.held ? e.secs : 0, fake: null, inside: -1, cams: false, burn: 0, away: p.yaw }); } }
  else if (e.type === 'warp' && c) { Object.assign(c, { x: e.x, z: e.z, path: null, goal: null, net: null }); if (p) Object.assign(p, { x: e.x, z: e.z, net: null }); }
  else if (e.type === 'spikes' && e.who >= 0) { const q = G.who(g, e.who); if (q) Object.assign(q, { held: 2, limp: LIMP }); }
}
// Every step, on the host: who steps into what
export function spring(g, dt) {
  for (const c of g.cats) c.tough = Math.max(0, (c.tough || 0) - dt);
  const beasts = g.cats.filter((c) => c.mode !== 'pen' && !(c.tough > 0));
  for (const s of [...g.set]) { const c = beasts.find((q) => gap(q, s) < 0.6); if (!c) continue; g.set.splice(g.set.indexOf(s), 1); stun(g, c, 'beartrap'); beasts.splice(beasts.indexOf(c), 1); }
  g.spikes.forEach((s, i) => {
    if (s.up > 0) { s.up -= dt; if (s.up <= 0) { Object.assign(s, pit(g), { up: 0 }); g.events.push({ type: 'moved' }); } return; } // they come back somewhere else
    const c = beasts.find((q) => gap(q, s) < 0.55), p = !c && G.active(g).find((q) => !q.hide && !q.safe && !(q.held > 0) && gap(q, s) < 0.55); if (!c && !p) return; s.up = 4;
    const e = { type: 'spikes', i, x: s.x, z: s.z, who: p ? p.seat : -1 }; apply(g, e); g.events.push(e); if (c) { stun(g, c, 'spikes'); beasts.splice(beasts.indexOf(c), 1); } else G.alarm(g, s.x, s.z, 25);
  });
}
const r2 = (v) => Math.round(v * 100) / 100, num = Number.isFinite;
export const world = (g) => ({ arms: g.arms.map((a) => [a.by, a.uses, r2(a.x), r2(a.z), a.y]), spikes: g.spikes.map((s) => [r2(s.x), r2(s.z), s.up > 0 ? 1 : 0]), set: g.set.map((s) => [r2(s.x), r2(s.z), s.turn]) });
export function setWorld(g, w) {
  g.arms.forEach((a, i) => { const v = w.arms[i]; if (v?.every(num)) [a.by, a.uses, a.x, a.z, a.y] = v; }); g.spikes.forEach((s, i) => { const v = w.spikes[i]; if (v?.every(num)) [s.x, s.z, s.up] = v; });
  g.set = w.set.filter((v) => v.every(num)).slice(0, 40).map(([x, z, turn]) => ({ x, z, turn }));
}
