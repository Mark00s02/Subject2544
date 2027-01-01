// Checks the map can be finished and the rules hold. Run: npm test
import assert from 'node:assert';
import fs from 'node:fs';
import * as M from './map.js';
import * as G from './game.js';
import { SIZE } from './sizes.js';
import { SCENES } from './scenes.js';
import * as L from './loot.js';
import * as N from './net.js';

const from = (y, [x, z]) => ({ x, z: Math.abs(z - y.z) > M.UP / 2 ? M.over(z, y.z) : z }), gap = (y, w) => { const q = from(y, w); return Math.hypot(q.x - y.x, q.z - y.z); }; // the next step can lie across the landing

const { seeded } = G;
const face = (y, o) => { y.yaw = Math.atan2(-(o.x - y.x), -(o.z - y.z)); };

// `node test.js shop` checks one building
for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(M.MAPS).filter((id) => !M.MAPS[id].crowd)) { M.load(id); console.log(`--- ${id}`); building(); }
M.load('works');
function building() {
// Every model exists
for (const q of [...M.PROPS, ...M.FAKES]) { assert(SIZE[q.id], q.id); assert(fs.existsSync(`assets/props/${q.id}.glb`), q.id); }
// Nothing stands inside a wall
for (const q of [...M.PROPS, ...M.FAKES]) assert(M.roomAt(q.x, q.z), `${q.id} at ${q.x},${q.z} is in a wall`);

// What lies on something lies on a piece of furniture, and what lies on the floor is not inside one
{
  const under = (o, y) => M.PROPS.filter((q) => { const s = SIZE[q.id], a = q.turn * Math.PI / 180, dx = (o.x - q.x) / q.s, dz = (o.z - q.z) / q.s, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a), top = q.y + s[4] * q.s; return u > s[0] && u < s[3] && v > s[2] && v < s[5] && (y > 0.1 ? q.y < y && top > y - 0.06 : q.y < 0.3 && top > 0.24); });
  const lies = [...M.TAPE_SPOTS, ...M.NOTES, ...M.SPOTS.map(([x, z, y]) => ({ x, z, y }))], bad = lies.filter((o) => (o.y > 0.1) !== under(o, o.y).length > 0).map((o) => `${o.title || o.room || 'valuable'} ${o.x},${o.z} height ${o.y} ${under(o, o.y).map((q) => q.id)}`);
  assert.deepEqual(bad, [], 'hangs in the air, or lies inside furniture');
}

// Everything you need can be walked to and used, including both before and after the power is on
{
  const g = G.newGame(seeded(1));
  const reach = (o, kind, label) => {
    const way = M.path(M.START.x, M.START.z, o.x, o.z); assert(way, `no way to ${label}`);
    // stand on any free cell close by, facing it
    let ok = false;
    for (let z = Math.floor(o.z) - 2; z <= o.z + 2; z++) for (let x = Math.floor(o.x) - 2; x <= o.x + 2; x++) {
      if (!M.walkable(x + 0.5, z + 0.5) || !M.path(M.START.x, M.START.z, x + 0.5, z + 0.5)) continue;
      const y = g.you; y.x = x + 0.5; y.z = z + 0.5; M.collide(y, 0.3); face(y, o);
      if (G.target(g)?.kind === kind) ok = true;
    }
    assert(ok, `cannot use ${label}`);
  };
  assert(M.SPOTS.length >= 9 + 5 * 3 && M.TAPE_SPOTS.length > 4 && M.DUMMIES.length > 4); assert.equal(new Set(M.TAPE_SPOTS.map((t) => t.room)).size, M.TAPE_SPOTS.length); assert(/letter|front desk/.test(M.NOTES[0].title), 'the letter comes first');
  for (const [k, r] of Object.entries(M.ROOMS)) assert(M.CAMS.some((c) => M.roomAt(c.x, c.z) === k) || ['security', 'stairUp', 'lobby'].includes(k), `no camera in ${k}`);
  for (const c of M.CAMS) { const k = M.roomAt(c.x, c.z); assert(k, `camera ${c.name} is in a wall`); }
  assert(M.HIDES.filter((h) => M.roomAt(h.x, h.z) === 'bay').length >= 2, 'nowhere to hide in the bay');
  M.NOTES.forEach((n) => reach(n, 'note', `note "${n.title}"`));
  M.HIDES.forEach((h, i) => reach(h, 'hide', `cabinet ${i} at ${h.x},${h.z}`));
  reach(M.FUSE, 'fuse', 'fuse box'); reach(M.DESK, 'cams', 'cameras'); reach(M.INTERCOM, 'intercom', 'intercom');
  for (const s of M.TAPE_SPOTS) { g.tapes = [{ ...s, got: false }]; reach(s, 'tape', `tape in ${s.room}`); }
  g.tapes = []; M.world.penOpen = true; M.buildPaths(); // one lies in its pen
  for (const [i, [x, z]] of M.SPOTS.entries()) { g.loot = [{ kind: 'jug_01', x, z, at: 'here' }]; reach({ x, z }, 'take', `valuable ${i} at ${x},${z}`); }
  g.loot = [{ kind: 'jug_01', x: 0, z: 0, at: 0 }]; reach(M.CRATE, 'drop', 'sale crate'); M.world.penOpen = false; M.buildPaths();
  for (const [x, z, y] of M.SPOTS) for (const o of [...M.TAPE_SPOTS, ...M.NOTES]) assert(Math.hypot(o.x - x, o.z - z) > 0.3, `a valuable lies in the same place as something else: ${x},${z},${y}`);
  for (const k of Object.keys(L.KINDS)) assert(SIZE[k] && fs.existsSync(`assets/props/${k}.glb`), k);
  for (const r of Object.keys(M.ROOMS)) if (r !== 'lab' && !M.ROOMS[r].stair) { // the middle of the lab is glass, the middle of the stairs a wall
    const a = M.ROOMS[r].at; assert(M.path(M.START.x, M.START.z, (a[0] + a[2] + 1) / 2, (a[1] + a[3] + 1) / 2), r); }
  M.world.penOpen = true; M.buildPaths();
  for (const f of M.FAKES) assert(M.path(f.x, f.z, M.START.x, M.START.z), `2544 gets stuck as ${f.id} at ${f.x},${f.z}`);
  assert(M.path(M.PEN.x, M.PEN.z, M.START.x, M.START.z), 'pen');
  // No step of any path squeezes through something solid
  const bad = [];
  for (let z = 0; z < M.H - 1; z++) for (let x = 0; x < M.W - 1; x++) for (const [dx, dz] of [[1, 0], [0, 1]]) {
    if (!M.walkable(x + 0.5, z + 0.5) || !M.walkable(x + dx + 0.5, z + dz + 0.5)) continue;
    const mx = x + 0.5 + dx / 2, mz = z + 0.5 + dz / 2;
    if (M.solids.some((s) => !s.pen && s.x0 < mx + 0.15 && s.x1 > mx - 0.15 && s.z0 < mz + 0.15 && s.z1 > mz - 0.15)) bad.push(`${mx},${mz}`);
  }
  assert.deepEqual(bad, [], 'paths go through furniture');
}

// A simple player: walks the route, runs from 2544 only when chased
function play(seed, { careful }) {
  const g = G.newGame(seeded(seed)), y = g.you, dt = 1 / 30;
  let way = null, goal = null, ticks = 0, stuck = 0, burst = 0, opened = 0;
  const next = () => !g.power ? M.FUSE : G.tapesLeft(g) ? g.tapes.find((t) => !t.got) : !g.opening ? M.INTERCOM : { x: M.EXIT.x, z: 1 };
  while (g.over !== 'out' && ticks++ < 30 * 900) {
    if (g.over === 'dead') { G.retry(g); way = null; }
    if (!careful) { g.cat.mode = 'pen'; for (const d of g.dummies) d.rest = 9; }
    const o = next();
    if (o !== goal || !way || ticks % 15 === 0) { goal = o; way = M.path(y.x, y.z, o.x, o.z) || []; }
    while (way.length && gap(y, way[0]) < 0.4) way.shift();
    const to = way.length ? from(y, way[0]) : o;
    face(y, to);
    if (g.opening && g.shutter === 1 && y.z < 4) face(y, { x: M.EXIT.x, z: 0 });
    if (Math.hypot(o.x - y.x, o.z - y.z) < 1.7 && !g.opening) { face(y, o); const t = G.target(g); if (t && ['fuse', 'tape', 'intercom'].includes(t.kind)) { if (G.use(g) === 'intercom') opened++; way = null; } }
    if (g.opening && !y.hide && g.shutter < 1) { // wait it out in the cabinet by the intercom
      const h = M.HIDES.find((h) => M.roomAt(h.x, h.z) === 'bay'); way = M.path(y.x, y.z, h.outX, h.outZ) || []; if (Math.hypot(h.outX - y.x, h.outZ - y.z) < 0.9) { face(y, h); G.use(g); } else face(y, way.length ? from(y, way[0]) : { x: h.outX, z: h.outZ });
    }
    if (y.hide && g.shutter === 1 && (Math.hypot(g.cat.x - y.x, g.cat.z - y.z) > 7 || !g.opening)) G.use(g);
    const x = y.x, z = y.z;
    G.step(g, dt, { forward: 1, run: g.cat.mode === 'chase' || g.cat.mode === 'burst' });
    stuck = Math.hypot(y.x - x, y.z - z) < 0.005 ? stuck + 1 : 0;
    assert(Number.isFinite(g.cat.x + y.x), 'not a number');
    assert(M.roomAt(y.x, y.z) || M.world.exitOpen, `you left the building at ${y.x},${y.z}`);
    assert(M.roomAt(g.cat.x, g.cat.z), `2544 left the building at ${g.cat.x},${g.cat.z}`);
    burst += g.events.filter((e) => e.type === 'burst').length; g.events.length = 0;
    if (stuck > 90 && !y.hide) { y.x += 0.2 * Math.sin(ticks); y.z += 0.2 * Math.cos(ticks); M.collide(y, 0.3); }
  }
  return { out: g.over === 'out', time: g.time, deaths: g.deaths, burst, left: G.tapesLeft(g), opened };
}
for (let s = 1; s <= 8; s++) assert(play(s, { careful: false }).out, `game ${s} cannot be finished`);
const runs = Array.from({ length: 12 }, (_, i) => play(i + 50, { careful: true }));
console.log('played', runs.map((r) => `${r.out ? 'out' : 'stuck'} ${Math.round(r.time)}s deaths ${r.deaths} bursts ${r.burst} left ${r.left} opened ${r.opened}`).join(' | '));
assert(runs.some((r) => r.deaths), '2544 never catches anyone');
assert(runs.filter((r) => r.out).length >= 10, 'too hard: a walking robot should finish at least half');

// A crew of robots: everybody does their job, carries valuables to the crate and gets out. They only hide while the shutter opens, so they get caught a lot.
function crew(n, seed) {
  const g = G.newGame(seeded(seed), Array.from({ length: n }, (_, seat) => ({ seat, name: `P${seat}` })), 0), dt = 1 / 30, all = [...g.crew], mem = all.map(() => ({ way: [], stuck: 0 })), has = (p, id) => g.jobs.find((j) => j.id === id).who === p.seat;
  const near5 = [...M.HIDES].sort((a, b) => walk(a) - walk(b)); function walk(h) { return M.path(h.outX, h.outZ, M.INTERCOM.x, M.INTERCOM.z).length; }
  let ticks = 0; const seen = {};
  while (g.over !== 'out' && ticks++ < 30 * 1500) {
    if (g.over === 'dead') G.retry(g);
    const free = g.loot.filter((l) => l.at === 'here'), done = !free.length || g.time > 420, claimed = new Set();
    for (const [i, p] of all.entries()) {
      if (p.down || p.out) continue; const m = mem[i], full = G.bag(g, p).length && (!G.room(g, p) || !free.length); g.you = p; g.host = true;
      const near = () => { const l = free.filter((l) => !claimed.has(l)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; claimed.add(l); return l; };
      const h = near5[i], o = g.opening ? (g.shutter < 1 ? { x: h.outX, z: h.outZ } : { x: M.EXIT.x, z: 1 }) : !g.power && has(p, 'power') ? M.FUSE : g.power && has(p, 'tapes') && G.tapesLeft(g) ? g.tapes.find((t) => !t.got) : full ? M.CRATE : done && has(p, 'tapes') ? M.INTERCOM : near() || M.CRATE;
      if (o !== m.o || !m.way.length || (ticks + i) % 15 === 0) { m.o = o; m.way = M.path(p.x, p.z, o.x, o.z) || []; }
      while (m.way.length && gap(p, m.way[0]) < 0.4) m.way.shift();
      face(p, m.way.length ? from(p, m.way[0]) : o); if (g.shutter === 1 && p.z < 4) face(p, { x: M.EXIT.x, z: 0 });
      if (!g.opening && Math.hypot(o.x - p.x, o.z - p.z) < 1.7) { face(p, o); if (['fuse', 'tape', 'take', 'drop', 'intercom'].includes(G.target(g)?.kind)) G.use(g); }
      if (g.opening && g.shutter < 1 && !p.hide && Math.hypot(h.outX - p.x, h.outZ - p.z) < 0.9) { face(p, h); if (G.target(g)?.kind === 'hide') G.use(g); }
      if (p.hide && (!g.opening || g.shutter === 1 && Math.hypot(g.cat.x - p.x, g.cat.z - p.z) > 7)) G.use(g);
      const { x, z } = p; g.host = false; G.step(g, dt, { forward: 1, run: g.cat.prey === p.seat && g.cat.mode === 'chase' }); m.stuck = Math.hypot(p.x - x, p.z - z) < 0.005 ? m.stuck + 1 : 0;
      if (m.stuck > 60 && !p.hide) { p.x += 0.2 * Math.sin(ticks); p.z += 0.2 * Math.cos(ticks); M.collide(p, 0.3); }
      assert(M.roomAt(p.x, p.z) || M.world.exitOpen, `P${i} left the building at ${p.x},${p.z}`);
    }
    g.host = true; g.you = { down: 1 }; G.step(g, dt, {}); g.you = all[0]; for (const e of g.events.splice(0)) seen[e.type] = (seen[e.type] || 0) + 1;
    for (const l of g.loot) assert(l.at !== 'here' || M.roomAt(l.x, l.z), 'something fell through the wall');
  }
  const r = G.result(g); assert.equal(g.over, 'out', `a crew of ${n} cannot finish: ${JSON.stringify(seen)} ${JSON.stringify(g.cat)}`); assert(g.jobs.every((j) => n === 1 || all.some((p) => p.seat === j.who)));
  return { n, time: Math.round(g.time), deaths: g.deaths, total: r.total, quota: g.quota, hit: r.hit, missed: r.missed };
}
const crews = [1, 1, 2, 3, 4, 5, 5, 5].map((n, i) => crew(n, 90 + i)); console.log('crews', crews.map((r) => `${r.n}: £${r.total} of £${r.quota}, ${r.time}s, caught ${r.deaths}, missed ${r.missed}`).join(' | '));
assert(crews.filter((r) => r.hit).length >= 5, 'the quota is out of reach'); assert(crews.some((r) => r.n === 5 && r.deaths), 'a crew never gets caught');
// Jobs: everybody gets one, a leaver's jobs and bag are not lost, only the right person can do them
{
  const g = G.newGame(seeded(7), [0, 1, 2, 3, 4].map((seat) => ({ seat, name: `P${seat}` })), 0); assert.equal(new Set(g.jobs.map((j) => j.who)).size, 5);
  const e = G.who(g, g.jobs[0].who), other = g.crew.find((p) => p !== e); for (const p of [e, other]) { p.x = M.FUSE.x - 1; p.z = M.FUSE.z; }
  G.act(g, other.seat, 'fuse', 0); assert(!g.power); g.loot[0].at = e.seat; G.gone(g, e.seat); assert.equal(g.loot[0].at, 'here'); assert(g.jobs.every((j) => G.who(g, j.who))); const n = G.who(g, g.jobs[0].who); n.x = M.FUSE.x - 1; n.z = M.FUSE.z; G.act(g, n.seat, 'fuse', 0); assert(g.power);
  // too far away, nonsense numbers: ignored
  G.act(g, n.seat, 'take', 1e9); G.act(g, n.seat, 'tape', -1); G.act(g, 99, 'drop', 0); assert.equal(G.tapesLeft(g), 4);
}

// The torch: runs down, gets weaker, goes out, comes back a little, and is full again with fresh batteries
{
  const g = G.newGame(seeded(4)), y = g.you, run = (t) => { for (let i = 0; i < t * 10; i++) { g.dark = 0; G.step(g, 0.1, {}); } };
  assert.equal(g.cells.length, 5); y.torch = true; run(G.BATTERY / 2); assert(Math.abs(y.battery - 0.5) < 0.02); assert.equal(G.glow(y), 1); run(G.BATTERY / 2 + 1); assert(!y.torch && y.battery < 0.05 && G.glow(y) < 0.4, 'a flat torch goes out'); assert(g.events.some((e) => e.type === 'flat'));
  run(60); assert(Math.abs(y.battery - 0.2) < 0.02, 'a rest gives back a fifth, no more');
  G.act(g, 0, 'cell', 0); assert(y.battery < 0.3, 'too far away'); Object.assign(y, { x: g.cells[0].x + 0.8, z: g.cells[0].z }); G.act(g, 0, 'cell', 0); assert.equal(y.battery, 1); y.battery = 0.1; G.act(g, 0, 'cell', 0); assert.equal(y.battery, 0.1, 'only once');
}
// The Doctor: comes when the building stays dark, opens cabinets, comes back, and goes when the power is on
{
  const go = (g, t, till = () => false) => { for (let i = 0; i < t * 30 && !till(); i++) G.step(g, 1 / 30, {}); };
  const lit = G.newGame(seeded(5)); lit.power = true; go(lit, 5); assert.equal(lit.dark, 0); assert(!lit.doc.on);
  const g = G.newGame(seeded(5)), h = M.HIDES[0]; Object.assign(g.you, { x: h.outX, z: h.outZ }); face(g.you, h); assert.equal(G.use(g), 'hide');
  go(g, G.DARK_TIME - 1); assert(!g.doc.on); assert.deepEqual(g.events.filter((e) => e.type === 'warn').map((e) => e.n), [1, 2]);
  go(g, 3); assert(g.doc.on && g.events.some((e) => e.type === 'doctor')); assert(Math.hypot(g.doc.x - g.you.x, g.doc.z - g.you.z) > 5, 'he does not come out of thin air next to you');
  go(g, 90, () => g.over); assert.equal(g.over, 'dead', 'a cabinet does not help against him'); G.retry(g); assert(!g.doc.on && !g.power); go(g, 55); assert(!g.doc.on); go(g, 8); assert(g.doc.on, 'he comes back');
  g.you.x = M.FUSE.x - 1; g.you.z = M.FUSE.z; G.act(g, 0, 'fuse', 0); G.step(g, 1 / 30, {}); assert(g.power && !g.doc.on, 'light sends him away');
}

// Hiding works only when it did not see you go in
for (const saw of [false, true]) {
  const g = G.newGame(seeded(3)); g.power = true; M.world.penOpen = true; M.buildPaths();
  const h = M.HIDES[0], y = g.you; y.x = h.outX - 0.2; y.z = h.outZ; face(y, h);
  Object.assign(g.cat, { mode: 'chase', x: M.START.x + 0.5, z: saw ? 31.5 : 26.5, blind: saw ? 0 : 2, seen: { x: y.x, z: y.z } });
  assert.equal(G.use(g), 'hide');
  for (let i = 0; i < 30 * 12; i++) G.step(g, 1 / 30, {});
  assert.equal(g.over, saw ? 'dead' : null, `hide, saw=${saw}`);
}
// What it saw is about one person: when they leave the game, it does not know where the next one hides
{
  const g = G.newGame(seeded(4), [0, 1].map((seat) => ({ seat, name: `P${seat}` })), 0), [a, b] = M.HIDES; g.power = true; M.world.penOpen = true; M.buildPaths();
  Object.assign(g.crew[0], { hide: a, x: a.x, z: a.z }); Object.assign(g.crew[1], { hide: b, x: b.x, z: b.z }); Object.assign(g.cat, { mode: 'chase', prey: 1, knows: true, x: M.START.x, z: M.START.z - 4, seen: { x: b.outX, z: b.outZ } });
  G.gone(g, 1); for (let i = 0; i < 30 * 30; i++) G.step(g, 1 / 30, null); assert(!g.deaths, 'found somebody it never saw hide');
}
// Online: what one computer packs, the other unpacks, on every floor
{
  const names = [0, 1].map((seat) => ({ seat, name: `P${seat}` })), host = G.newGame(seeded(8), names, 0), guest = G.newGame(seeded(8), names, 1), p = host.crew[0], q = guest.crew[0], spot = M.SPOTS.at(-1);
  Object.assign(p, { x: spot[0], z: spot[1], yaw: 1.25, pitch: -0.5, crouch: true, torch: false, cam: M.CAMS.length - 1, hide: M.HIDES.at(-1), noise: 4 });
  const wire = (v) => JSON.parse(JSON.stringify(v)); assert(N.unpack(q, wire(N.pack(p)))); assert.deepEqual([q.net.x, q.net.z, q.net.yaw], [p.x, p.z, p.yaw].map((v) => Math.round(v * 100) / 100)); for (const k of ['battery', 'pitch', 'crouch', 'torch', 'cams', 'film', 'cam', 'hide', 'noise']) assert.equal(q[k], p[k], k);
  assert(!N.unpack(q, [1, 2]) && !N.unpack(q, Array(9).fill('x')));
  Object.assign(host, { power: true, deaths: 2 }); host.tapes[1].got = true; host.loot[0].at = 1; host.loot[1].at = 'crate'; host.jobs[2].n = 2; host.crew[1].out = true;
  N.setWorld(guest, wire(N.world(host))); assert.deepEqual(wire(N.world(guest)), wire(N.world(host))); assert(M.world.penOpen); M.world.penOpen = false; M.buildPaths();
}
// Dummies freeze while watched and move when not
{
  const g = G.newGame(seeded(4)); g.power = true; const d = g.dummies[0], y = g.you; y.x = M.DUMMIES[0][0] + 2.6; y.z = 23.2; g.cat.mode = 'pen';
  face(y, d); const x = d.x; for (let i = 0; i < 30; i++) G.step(g, 1 / 30, {}); assert.equal(d.x, x);
  y.yaw += Math.PI; for (let i = 0; i < 20; i++) G.step(g, 1 / 30, {}); assert(d.x > x + 0.3);
  const [hx, hz] = d.home; Object.assign(y, { x: hx + 2, z: hz }); face(y, { x: hx, z: hz }); Object.assign(d, { x: hx + 4, rest: 0.01 }); G.step(g, 0.1, null); assert(d.x !== hx, 'a dummy appears out of nowhere'); y.yaw += Math.PI; d.x = hx + 30; d.rest = 0.01; G.step(g, 0.1, null); assert.equal(d.x, hx);
}
// It never appears or disappears in front of you
if (M.STORY.beast === 'copycat') {
  const g = G.newGame(seeded(5)); for (let i = 0; i < 300; i++) { g.you.x = M.START.x; g.you.z = 32; g.you.yaw = i; G.becomeProp(g); if (g.cat.fake) assert(!M.sees(g.cat.x, g.cat.z, M.START.x, 32)); }
}
// A quiet corridor, somebody at one end and the monster `d` metres away
const meet = (d, mode, me = {}) => { const g = G.newGame(seeded(6)), y = g.you, c = g.cat; g.power = true; M.world.penOpen = true; M.buildPaths(); g.dummies = []; Object.assign(y, { x: M.START.x, z: M.START.z, yaw: 0, pitch: 0, torch: false }, me); Object.assign(c, { mode, x: y.x, z: y.z - d, yaw: 0, grace: 0, goal: null, path: null, seen: { x: y.x, z: y.z } }); return g; };
const run = (g, secs, keys = {}, each = () => {}) => { const got = []; for (let i = 0; i < secs * 30 && !g.over; i++) { each(g); G.step(g, 1 / 30, keys); got.push(...g.events.splice(0).map((e) => e.type)); } return got; };
if (M.STORY.beast === 'squirrel') {
  { const g = meet(5, 'chase'); run(g, 4); assert.equal(g.over, 'dead', 'in the dark he gets you'); }
  const g = meet(5, 'chase', { torch: true }), z = g.cat.z; const got = run(g, 1); assert.equal(g.cat.mode, 'cower'); assert(Math.abs(g.cat.z - z) < 0.3, 'light stops him'); assert(got.includes('cower'));
  assert(run(g, 1).includes('flee'), 'and then he bolts'); assert(g.cat.nerve > 1.3, 'braver every time'); run(g, 3); assert(!g.over && Math.hypot(g.cat.x - g.you.x, g.cat.z - g.you.z) > 7);
  const h = meet(5, 'chase', { torch: true }); run(h, 0.5); h.you.torch = false; run(h, 4); assert.equal(h.over, 'dead', 'light off too soon');
  const k = meet(5, 'roam', { x: M.CALL.x, z: M.CALL.z, hide: M.HIDES[0] }), l = k.loot[0]; Object.assign(k.cat, { x: M.START.x, z: M.START.z, t: 20 }); k.loot = [l]; Object.assign(l, { at: 'here', x: M.START.x, z: M.START.z - 3 });
  const did = run(k, 60, {}, () => { k.cat.grace = 9; }); assert(did.includes('fetch') && did.includes('dropped')); assert(l.at === 'here' && Math.hypot(l.x - M.NEST.x, l.z - M.NEST.z) < 3, 'loot ends up in the nest');
}
if (M.STORY.beast === 'hush') {
  const near = (keys, me, d = 5) => { const g = meet(d, 'search', me); g.cat.wait = 9; g.cat.mode = 'roam'; run(g, 0.7, keys); return g.cat.mode; };
  assert.equal(near({}, { torch: true }), 'roam', 'it cannot see'); assert.equal(near({ forward: 1, crouch: true }, {}), 'roam', 'crouching is silent'); assert.equal(near({ forward: 1 }, {}), 'chase', 'steps are not');
  assert.equal(near({}, { loud: true }), 'chase', 'nor is your voice'); assert.equal(near({}, { loud: true }, 14), 'roam', 'too far to hear');
  const g = meet(1, 'roam'); run(g, 0.2); assert.equal(g.over, 'dead', 'it finds you by touch');
  const up = meet(0, 'roam', { loud: true }), [sx, sz] = M.SPOTS.find(([, z]) => M.level(z) !== M.level(M.START.z)); Object.assign(up.you, { x: sx, z: sz }); Object.assign(up.cat, { x: sx, z: M.over(sz, M.START.z), wait: 9 }); run(up, 0.2); assert.equal(up.cat.mode, 'search', 'it hears through the floor');
}
M.world.penOpen = false; M.buildPaths();
// Every building tells its whole story
{ const T = M.STORY, all = ['intro', 'power', 'tape2', 'tape4', 'opening', 'outside', 'caught', 'clean', 'doctor']; assert.deepEqual(Object.keys(SCENES[M.id]).sort(), all.sort()); assert(T.lines.length === 4 && T.ends.length === 2 && T.after.length === 2 && T.tips.length === 2 && T.lost.length && T.wren.length === 2 && T.blurb && T.hint && T.whose); }
// Cutscenes: cameras stand in the open, subtitles stay up long enough to read
for (const [name, shots] of Object.entries(SCENES[M.id])) for (const [i, s] of shots.entries()) {
  const id = `${M.id} ${name} shot ${i + 1}`;
  const [dx, dz] = s.in ? M.AT[s.in] : [0, 0];
  for (const [a, , b] of [s.cam, s.to || s.cam]) { const x = a + dx, z = b + dz; assert(M.roomAt(x, z) || z < 1 || x > 50, `${id}: camera in a wall`); }
  if (s.line) assert(s.line.length / s.secs < 21, `${id}: subtitle too fast`);
}
// Stairs: somebody walks up and down, 2544 follows, and distances are right across the landing
if (M.STAIRS) {
  const g = G.newGame(seeded(6)), y = g.you, S = M.STAIRS; assert(Math.abs(M.ground(S.x + 4, S.z + 7)) < 1e-9 && Math.abs(M.ground(S.x + 1, S.z + 7 + M.UP)) < 1e-9, 'the stairs do not meet the floors');
  assert(Math.abs(M.ground(S.x + 2.5, S.z + 1) - M.RISE - M.ground(S.x + 2.5, S.z + 1 + M.UP)) < 1e-9);
  for (const [goal, up] of [[M.TAPE_SPOTS.find((t) => t.z > M.UP), 1], [M.START, 0]]) { let n = 0; while (Math.hypot(goal.x - y.x, goal.z - y.z) > 1.6 && n++ < 3000) { const way = M.path(y.x, y.z, goal.x, goal.z); while (way.length && gap(y, way[0]) < 0.4) way.shift(); face(y, way.length ? from(y, way[0]) : goal); g.cat.mode = 'pen'; const h = y.x + y.z % M.UP; G.step(g, 1 / 30, { forward: 1 }); assert(Math.abs(y.x + y.z % M.UP - h) < 0.4, 'a jump on the stairs'); } assert.equal(M.level(y.z), up, `stuck at ${y.x},${y.z} on the way to ${goal.x},${goal.z}`); }
  Object.assign(y, { x: S.x + 1, z: S.z + 1 + M.UP }); Object.assign(g.cat, { mode: 'chase', x: S.x + 4, z: S.z + 5, blind: 0, seen: { x: y.x, z: y.z } }); g.power = true; for (let i = 0; i < 300 && !g.over; i++) G.step(g, 1 / 30, {}); assert.equal(g.over, 'dead', 'the stairs are a safe place');
}
}
console.log('all checks passed');
