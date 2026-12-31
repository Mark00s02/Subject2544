// Checks the map can be finished and the rules hold. Run: npm test
import assert from 'node:assert';
import fs from 'node:fs';
import * as M from './map.js';
import * as G from './game.js';
import { SIZE } from './sizes.js';
import { SCENES } from './scenes.js';
import * as L from './loot.js';

const { seeded } = G;
const face = (y, o) => { y.yaw = Math.atan2(-(o.x - y.x), -(o.z - y.z)); };

// Every model exists
for (const q of [...M.PROPS, ...M.FAKES]) { assert(SIZE[q.id], q.id); assert(fs.existsSync(`assets/props/${q.id}.glb`), q.id); }
// Nothing stands inside a wall
for (const q of [...M.PROPS, ...M.FAKES]) assert(M.roomAt(q.x, q.z), `${q.id} at ${q.x},${q.z} is in a wall`);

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
  M.NOTES.forEach((n) => reach(n, 'note', `note "${n.title}"`));
  M.HIDES.forEach((h, i) => reach(h, 'hide', `cabinet ${i} at ${h.x},${h.z}`));
  reach(M.FUSE, 'fuse', 'fuse box'); reach(M.DESK, 'cams', 'cameras'); reach(M.INTERCOM, 'intercom', 'intercom');
  for (const s of M.TAPE_SPOTS) { g.tapes = [{ ...s, got: false }]; reach(s, 'tape', `tape in ${s.room}`); }
  g.tapes = []; M.world.penOpen = true; M.buildPaths(); // one lies in its pen
  for (const [i, [x, z]] of L.SPOTS.entries()) { g.loot = [{ kind: 'jug_01', x, z, at: 'here' }]; reach({ x, z }, 'take', `valuable ${i} at ${x},${z}`); }
  g.loot = [{ kind: 'jug_01', x: 0, z: 0, at: 0 }]; reach(M.CRATE, 'drop', 'sale crate'); M.world.penOpen = false; M.buildPaths();
  for (const [x, z, y] of L.SPOTS) for (const o of [...M.TAPE_SPOTS, ...M.NOTES]) assert(Math.hypot(o.x - x, o.z - z) > 0.3, `a valuable lies in the same place as something else: ${x},${z},${y}`);
  for (const k of Object.keys(L.KINDS)) assert(SIZE[k] && fs.existsSync(`assets/props/${k}.glb`), k);
  for (const r of Object.keys(M.ROOMS)) if (r !== 'lab') { // the middle of the lab is glass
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
  const next = () => !g.power ? M.FUSE : G.tapesLeft(g) ? g.tapes.find((t) => !t.got) : !g.opening ? M.INTERCOM : { x: 41.5, z: 1 };
  while (g.over !== 'out' && ticks++ < 30 * 900) {
    if (g.over === 'dead') { G.retry(g); way = null; }
    if (!careful) { g.cat.mode = 'pen'; for (const d of g.dummies) d.rest = 9; }
    const o = next();
    if (o !== goal || !way || ticks % 15 === 0) { goal = o; way = M.path(y.x, y.z, o.x, o.z) || []; }
    while (way.length && Math.hypot(way[0][0] - y.x, way[0][1] - y.z) < 0.4) way.shift();
    const to = way.length ? { x: way[0][0], z: way[0][1] } : o;
    face(y, to);
    if (g.opening && g.shutter === 1 && y.z < 4) face(y, { x: 41.5, z: 0 });
    if (Math.hypot(o.x - y.x, o.z - y.z) < 1.7 && !g.opening) { face(y, o); const t = G.target(g); if (t && ['fuse', 'tape', 'intercom'].includes(t.kind)) { if (G.use(g) === 'intercom') opened++; way = null; } }
    if (g.opening && !y.hide && g.shutter < 1) { // wait it out in the Observation cabinet
      const h = M.HIDES.find((h) => h.x > 36 && h.z < 9); way = M.path(y.x, y.z, h.outX, h.outZ) || []; if (Math.hypot(h.outX - y.x, h.outZ - y.z) < 0.9) { face(y, h); G.use(g); } else face(y, way.length ? { x: way[0][0], z: way[0][1] } : { x: h.outX, z: h.outZ });
    }
    if (y.hide && g.shutter === 1 && (Math.hypot(g.cat.x - y.x, g.cat.z - y.z) > 7 || !g.opening)) G.use(g);
    const x = y.x, z = y.z;
    G.step(g, dt, { forward: 1, run: g.cat.mode === 'chase' || g.cat.mode === 'burst' });
    stuck = Math.hypot(y.x - x, y.z - z) < 0.005 ? stuck + 1 : 0;
    assert(Number.isFinite(g.cat.x + y.x), 'not a number');
    assert(M.roomAt(y.x, y.z) || M.world.exitOpen, `you left the building at ${y.x},${y.z}`);
    assert(M.roomAt(g.cat.x, g.cat.z), `2544 left the building at ${g.cat.x},${g.cat.z}`);
    burst += g.events.filter((e) => e.type === 'burst').length; g.events.length = 0;
    if (stuck > 90) { y.x += 0.2 * Math.sin(ticks); y.z += 0.2 * Math.cos(ticks); M.collide(y, 0.3); }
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
  let ticks = 0; const seen = {};
  while (g.over !== 'out' && ticks++ < 30 * 1500) {
    if (g.over === 'dead') G.retry(g);
    const free = g.loot.filter((l) => l.at === 'here'), done = !free.length || g.time > 420, claimed = new Set();
    for (const [i, p] of all.entries()) {
      if (p.down || p.out) continue; const m = mem[i], full = G.bag(g, p).length && (!G.room(g, p) || !free.length); g.you = p; g.host = true;
      const near = () => { const l = free.filter((l) => !claimed.has(l)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; claimed.add(l); return l; };
      const h = M.HIDES.filter((h) => h.x > 30 && h.z < 22 || h.x > 36)[i % 3] || M.HIDES[i], o = g.opening ? (g.shutter < 1 ? { x: h.outX, z: h.outZ } : { x: 41.5, z: 1 }) : !g.power && has(p, 'power') ? M.FUSE : g.power && has(p, 'tapes') && G.tapesLeft(g) ? g.tapes.find((t) => !t.got) : full ? M.CRATE : done && has(p, 'tapes') ? M.INTERCOM : near() || M.CRATE;
      if (o !== m.o || !m.way.length || (ticks + i) % 15 === 0) { m.o = o; m.way = M.path(p.x, p.z, o.x, o.z) || []; }
      while (m.way.length && Math.hypot(m.way[0][0] - p.x, m.way[0][1] - p.z) < 0.4) m.way.shift();
      face(p, m.way.length ? { x: m.way[0][0], z: m.way[0][1] } : o); if (g.shutter === 1 && p.z < 4) face(p, { x: 41.5, z: 0 });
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

// Hiding works only when it did not see you go in
for (const saw of [false, true]) {
  const g = G.newGame(seeded(3)); g.power = true; M.world.penOpen = true; M.buildPaths();
  const h = M.HIDES[0], y = g.you; y.x = h.outX - 0.2; y.z = h.outZ; face(y, h);
  Object.assign(g.cat, { mode: 'chase', x: 23.5, z: saw ? 31.5 : 26.5, blind: saw ? 0 : 2, seen: { x: y.x, z: y.z } });
  assert.equal(G.use(g), 'hide');
  for (let i = 0; i < 30 * 12; i++) G.step(g, 1 / 30, {});
  assert.equal(g.over, saw ? 'dead' : null, `hide, saw=${saw}`);
}
// Dummies freeze while watched and move when not
{
  const g = G.newGame(seeded(4)); g.power = true; const d = g.dummies[0], y = g.you; y.x = 22.5; y.z = 23.2; g.cat.mode = 'pen';
  face(y, d); const x = d.x; for (let i = 0; i < 30; i++) G.step(g, 1 / 30, {}); assert.equal(d.x, x);
  y.yaw += Math.PI; for (let i = 0; i < 20; i++) G.step(g, 1 / 30, {}); assert(d.x > x + 0.3);
}
// It never appears or disappears in front of you
{
  const g = G.newGame(seeded(5)); for (let i = 0; i < 300; i++) { g.you.x = 23; g.you.z = 32; g.you.yaw = i; G.becomeProp(g); if (g.cat.fake) assert(!M.sees(g.cat.x, g.cat.z, 23, 32)); }
}
// Cutscenes: cameras stand in the open, subtitles stay up long enough to read
for (const [name, shots] of Object.entries(SCENES)) for (const [i, s] of shots.entries()) {
  const id = `${name} shot ${i + 1}`;
  for (const [x, , z] of [s.cam, s.to || s.cam]) assert(M.roomAt(x, z) || z < 1 || x > 50, `${id}: camera in a wall`);
  if (s.line) assert(s.line.length / s.secs < 21, `${id}: subtitle too fast`);
}
console.log('all checks passed');
