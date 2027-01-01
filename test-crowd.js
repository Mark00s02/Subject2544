// Checks Little Wrenfield and the rules of the big game, with 30 pretend players. Run: node test-crowd.js
import assert from 'node:assert';
import fs from 'node:fs';
import * as M from './map.js';
import * as G from './game.js';
import * as C from './crowd.js';
import * as N from './net.js';
import { SIZE } from './sizes.js';

M.load('town'); const { seeded } = G, crowd = (n) => Array.from({ length: n }, (_, seat) => ({ seat, name: `P${seat}` })), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// ---------- the map ----------
{ const out = [...M.PROPS, ...M.FAKES].filter((q) => !M.roomAt(q.x, q.z)).map((q) => `${q.id} at ${q.x},${q.z}`); assert(!out.length, `in a wall:\n${out.join("\n")}`); } for (const q of [...M.PROPS, ...M.FAKES]) assert(SIZE[q.id] && fs.existsSync(`assets/props/${q.id}.glb`), q.id);
for (const r of Object.values(M.ROOMS)) for (const t of [r.wall, r.floor, r.upper, r.ceil, r.low]) for (const k of t ? 'dnr' : '') assert(fs.existsSync(`assets/tex/${t}_${k}.webp`), `${t}_${k}`);
{ // every corner can be reached, and nothing blocks a door
  const bad = [], to = (what, o, near = 1.3) => { const way = M.path(M.STARTS[0].x, M.STARTS[0].z, o.x, o.z), end = way?.at(-1) || [M.STARTS[0].x, M.STARTS[0].z]; if (!way || Math.hypot(end[0] - o.x, end[1] - o.z) > near) bad.push(`${what} ${o.x.toFixed(1)},${o.z.toFixed(1)} ${way ? 'not close enough' : 'no way'}`); };
  for (const [x0, z0, x1, z1, room] of M.DOORS) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!M.walkable(x + 0.5, z + 0.5)) bad.push(`door of ${room} at ${x},${z} is blocked`); else to(`door of ${room}`, { x: x + 0.5, z: z + 0.5 }, 0.1);
  M.BOXES.forEach((b) => to(`breaker ${b.name}`, b, 1.7)); M.HIDES.forEach((h) => to('cabinet', { x: h.outX, z: h.outZ }, 1)); M.STARTS.forEach((s) => to('start', s, 1)); M.LAIRS.forEach((s) => to('lair', s, 1)); M.SPOTS.forEach(([x, z]) => to('battery', { x, z }, 1.6)); for (const k of ['FAR', 'CALL', 'NEST', 'PEN']) to(k, M[k]); to('exit', { x: M.EXIT.x, z: 2.5 }); for (const [id, r] of Object.entries(M.ROOMS)) { let n = 0; for (let z = r.at[1]; z <= r.at[3]; z++) for (let x = r.at[0]; x <= r.at[2]; x++) if (M.walkable(x + 0.5, z + 0.5)) n++; assert(n > 6, id); }
  for (const [x, z, y] of M.SPOTS) if (!y && M.PROPS.some((q) => { const s = SIZE[q.id], a = q.turn * Math.PI / 180, dx = (x - q.x) / q.s, dz = (z - q.z) / q.s, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return q.y < 0.3 && s[4] * q.s > 0.24 && u > s[0] && u < s[3] && v > s[2] && v < s[5]; })) bad.push(`battery ${x},${z} is inside something`);
  // furniture standing in other furniture
  const box = (q) => { const s = SIZE[q.id], a = q.turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), xs = [], zs = []; for (const x of [s[0], s[3]]) for (const z of [s[2], s[5]]) { xs.push(q.x + (x * c + z * n) * q.s); zs.push(q.z + (z * c - x * n) * q.s); } return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; }, floor = M.PROPS.filter((q) => q.y < 0.1 && SIZE[q.id][4] * q.s > 0.3 && !/^(castle|slide|swings|climber|carousel|round|dining|Coffee|cafe|outdoor|painted_wooden_chair|plastic_mono|SchoolChair|Green|tea|mall_tree|WoodenTable_02)/.test(q.id));
  for (const [i, a] of floor.entries()) for (const b of floor.slice(i + 1)) if (far(a, b) < 5) { const p = box(a), q = box(b), w = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), d = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); if (w > 0.12 && d > 0.12) bad.push(`${a.id} and ${b.id} overlap at ${a.x.toFixed(1)},${a.z.toFixed(1)}`); }
  assert(!bad.length, '\n' + bad.join('\n'));
}
// ---------- the rules ----------
const walk = (g, secs, each) => { for (let t = 0; t < secs && !g.over; t += 0.05) { each?.(); G.step(g, 0.05, {}); for (const e of g.events.splice(0)) log.push(e); } }; let log = [];
{ // the same number gives the same game everywhere
  const a = C.newCrowd(seeded(5), crowd(30), 0, { foes: 'people', count: 3 }), b = C.newCrowd(seeded(5), crowd(30), 17, { foes: 'people', count: 3 }); const plain = (g) => JSON.stringify([g.crew, g.cats, g.boxes, g.cells]); assert.equal(plain(a), plain(b));
  assert.equal(a.crew.filter((p) => p.beast).length, 3); assert.equal(new Set(a.cats.map((c) => c.beast)).size, 3); assert.equal(C.newCrowd(seeded(1), crowd(2), 0, { foes: 'people', count: 3 }).crew.filter((p) => p.beast).length, 1, 'somebody has to run');
  for (const p of a.crew) assert(M.walkable(p.x, p.z), `start ${p.x},${p.z}`);
}
{ // the computer's monsters hunt, each on its own; the way out opens; whoever gets there is free
  log = []; const g = C.newCrowd(seeded(8), crowd(28), 0, { foes: 'ai', count: 3 }), at = g.cats.map((c) => ({ x: c.x, z: c.z })); walk(g, C.HEAD_START - 1); assert(g.cats.every((c, i) => far(c, at[i]) < 0.1), 'they wait'); const t = process.hrtime.bigint(); walk(g, 90); const ms = Number(process.hrtime.bigint() - t) / 1e6 / 1800;
  assert(g.cats.every((c, i) => far(c, at[i]) > 3), 'all of them move'); assert(log.some((e) => e.type === 'dead' && C.BEASTS[e.beast]), 'people who stand still get caught'); assert(ms < 8, `one step takes ${ms.toFixed(1)} ms`); console.log(`one step of the rules with 28 people and 3 monsters: ${ms.toFixed(2)} ms`);
  for (const c of g.cats) c.mode = 'pen'; log = []; let n = 0; for (const b of g.boxes) { const p = G.active(g)[n++]; if (!C.todo(g)) break; Object.assign(p, { x: b.x, z: b.z, work: true }); walk(g, C.WORK + 0.5); p.work = false; } assert(!C.todo(g) && g.opening); walk(g, G.SHUTTER_TIME + 1); assert(M.world.exitOpen && log.some((e) => e.type === 'open'));
  const [a, b] = G.active(g); a.x = M.EXIT.x; a.z = 0.8; walk(g, 0.1); assert(a.out && !a.lost); for (const p of C.people(g)) p.down = 0; walk(g, C.GATE + 1); assert.equal(g.over, 'out'); assert(b.lost); assert.deepEqual(C.result(g).free.map((p) => p.name), [a.name]);
}
{ // everything can be used from its own room, and nothing through a wall
  const g = C.newCrowd(seeded(2), crowd(1), 0, {}), y = g.you, things = [...g.boxes.map((b) => ['work', b]), ...M.HIDES.map((h) => ['hide', h])];
  for (const [kind, o] of things) { let near = 0; const home = o.room || M.roomAt(o.outX, o.outZ); for (let a = 0; a < 6.28; a += 0.2) for (const d of [0.9, 1.3, 1.7, 2]) { const x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (!M.walkable(x, z)) continue; Object.assign(y, { x, z, yaw: a }); const t = G.target(g); if (t?.kind !== kind || (kind === 'hide' ? t.hide !== o : g.boxes[t.i] !== o)) continue; near++; assert(M.sees(x, z, o.outX ?? x, o.outZ ?? z) && (M.roomAt(x, z) === home || M.DOORS.some(([a0, b0, a1, b1]) => x > a0 - 1 && x < a1 + 2 && z > b0 - 1 && z < b1 + 2) || M.sees(x, z, o.x, o.z)), `${kind} ${o.x},${o.z} from ${M.roomAt(x, z)}`); } assert(near > 2, `${kind} at ${o.x},${o.z} cannot be used`); }
}
{ // three at once at a breaker are quicker than one
  const time = (k) => { const g = C.newCrowd(seeded(2), crowd(5), 0, { count: 2 }); g.cats.forEach((c) => { c.mode = 'pen'; }); g.time = 50; g.crew.slice(0, k).forEach((p) => Object.assign(p, { x: g.boxes[0].x, z: g.boxes[0].z, work: true })); let n = 0; while (g.boxes[0].done < 1 && n++ < 999) { for (const c of g.cats) c.mode = 'pen'; G.step(g, 0.05, null); } return n * 0.05; }; assert(time(3) < time(1) * 0.6 && Math.abs(time(1) - C.WORK) < 0.2);
}
{ // players as monsters
  log = []; const g = C.newCrowd(seeded(3), crowd(12), 0, { foes: 'people', count: 3 }), by = (b) => g.crew.find((p) => p.beast === b), cat = by('copycat'), con = by('squirrel'), [v, w] = C.people(g); const put = (p, q, d = 1.5) => Object.assign(p, { x: q.x, z: q.z + d, yaw: 0 });
  Object.assign(v, { x: 45, z: 46 }); put(cat, v); G.act(g, cat.seat, 'grab', v.seat); assert(!v.down, 'not before they are let loose'); walk(g, C.HEAD_START + 0.5); put(cat, v); G.act(g, cat.seat, 'grab', v.seat); assert(v.down > 0 && cat.catches === 1);
  Object.assign(w, { x: 47, z: 46 }); put(cat, w); G.act(g, cat.seat, 'grab', w.seat); assert(!w.down, 'it has to rest first'); walk(g, 5); put(cat, w, 6); G.act(g, cat.seat, 'grab', w.seat); assert(!w.down, 'too far away'); G.act(g, v.seat, 'grab', w.seat); assert(!w.down, 'people do not grab people');
  const h = M.HIDES[5]; Object.assign(w, { hide: h, x: h.x, z: h.z }); Object.assign(cat, { x: h.outX, z: h.outZ }); G.act(g, cat.seat, 'grab', w.seat); assert(!w.down); G.act(g, cat.seat, 'open', 5); assert(w.down > 0 && !w.hide, 'found in the cabinet');
  walk(g, G.DOWN_TIME + 7); assert(!v.down && v.lives === 1 && !v.out); for (const i of [2, 3]) { Object.assign(v, { x: 45, z: 46, safe: 0 }); cat.rest = 0; put(cat, v); G.act(g, cat.seat, 'grab', v.seat); if (i === 2) walk(g, G.DOWN_TIME + 7); } assert(v.out && v.lost, 'three times is enough');
  // then you are a mannequin: it walks while no survivor looks, and a monster may look
  { const g = C.newCrowd(seeded(6), crowd(4), 0, { foes: 'people', count: 1 }), y = g.you = C.people(g)[0], [, s, o] = C.people(g), m = g.crew.find((p) => p.beast), go = () => { const x = y.x; for (let i = 0; i < 20; i++) G.step(g, 0.05, { forward: 1 }); return Math.abs(y.x - x); }; g.time = 30; y.lives = 2; y.hide = M.HIDES[5]; m.beast = 'hush'; Object.assign(m, { x: y.hide.outX, z: y.hide.outZ, rest: 0 }); G.act(g, m.seat, 'open', 5); assert(y.lost && M.walkable(y.x, y.z), 'stands in front of the cabinet, not in it');
    Object.assign(y, { x: 20, z: 43, yaw: Math.PI / 2 }); Object.assign(o, { x: 50, z: 80 }); Object.assign(s, { x: 26, z: 43, yaw: -Math.PI / 2 }); Object.assign(m, { x: 26, z: 43, yaw: Math.PI / 2 }); assert(go() > 1.5, 'nobody but the monster looks'); s.yaw = Math.PI / 2; const a = y.yaw; G.step(g, 0.05, {}); assert(go() === 0, 'watched'); y.yaw = 0; G.step(g, 0.05, {}); assert(Math.abs(N.pack(y)[2] - a) < 0.01, 'does not even turn'); y.yaw = a; s.down = 5; assert(go() > 1.2, 'who is down does not count'); assert(!y.torch && !G.active(g).includes(y) && !G.target(g));
    g.opening = true; M.world.exitOpen = true; Object.assign(y, { x: M.EXIT.x, z: 3, yaw: 0 }); go(); assert(y.z >= 2.4, 'the exit is not for mannequins'); M.world.exitOpen = false; }
  // a torch in the face stuns Conker
  const u = C.people(g).find((p) => !p.out && p !== w); for (const p of C.people(g)) p.torch = p === u; Object.assign(con, { x: 45, z: 40, rest: 0 }); Object.assign(u, { x: 45, z: 46, yaw: 0, torch: true, battery: 1, down: 0 }); walk(g, 2); assert(con.dazed > 0); put(con, u, -1.2); G.act(g, con.seat, 'grab', u.seat); assert(!u.down, 'stunned');
  // somebody leaves: the computer takes the monster over
  G.gone(g, con.seat); assert(g.cats.find((c) => c.beast === 'squirrel').who === -1); const c = g.cats.find((q) => q.beast === 'squirrel'), from = { ...c }; walk(g, 15); assert(far(c, from) > 2);
}
{ // you are the monster: what the buttons do
  const g = C.newCrowd(seeded(3), crowd(4), 0, { foes: 'people', count: 3 }), seat = g.crew.find((p) => p.beast === 'copycat').seat; g.you = G.who(g, seat); const y = g.you; g.time = 30; Object.assign(y, { x: 45, z: 40.5, yaw: Math.PI / 2 }); for (const p of C.people(g)) Object.assign(p, { x: 10, z: 80 }); assert.equal(G.use(g), 'pretend'); assert(y.fake); const x = y.x; for (let i = 0; i < 20; i++) G.step(g, 0.05, { forward: 1, run: true }); assert(Math.abs(y.x - x) < 0.01, 'furniture does not walk'); assert(g.cats.find((c) => c.who === seat).fake); G.use(g); for (let i = 0; i < 20; i++) G.step(g, 0.05, { forward: 1, run: true }); assert(x - y.x > 3.5, 'it runs'); assert(y.breath === 1, 'and never gets tired');
  const p = C.people(g)[0]; Object.assign(p, { x: y.x - 1.4, z: y.z }); assert.equal(G.target(g).kind, 'grab');
}
// ---------- the network ----------
{
  const g = C.newCrowd(seeded(4), crowd(30), 0, { foes: 'people', count: 3 }), h = C.newCrowd(seeded(4), crowd(30), 9, { foes: 'people', count: 3 }); h.host = false; const cat = g.crew.find((p) => p.beast === 'copycat'); cat.fake = M.FAKES[4]; g.boxes[2].done = 1; g.crew[3].lost = g.crew[3].out = true; cat.catches = 2;
  const full = JSON.stringify(g.crew.map((p) => [p.seat, N.pack(p), 0])).length; assert(full < 2600, `${full} bytes`); console.log(`everybody's position: ${full} bytes`); for (const p of g.crew) assert(N.unpack(h.crew[p.seat], JSON.parse(JSON.stringify(N.pack(p))))); assert(h.crew[cat.seat].fake === M.FAKES[4]); N.setWorld(h, JSON.parse(JSON.stringify(N.world(g)))); assert(h.boxes[2].done === 1 && h.crew[3].lost && h.crew[cat.seat].catches === 2);
  const honest = C.people(h)[0]; N.unpack(honest, [45, 40, 0, 0, 2, -1, 0, 0, 0, 1, 3]); assert(!honest.fake, 'people cannot be furniture');
}
console.log('Little Wrenfield: all good');
