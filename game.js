// The rules: the crew, the tapes, the loot, the dummies and the monsters: Copycat, Conker and Hush. No graphics here, so the tests can play it.
// Online, the host's computer runs all of this. The others only walk their own person (`g.host` is false) and ask for the rest.
import * as M from './map.js';
import * as L from './loot.js';

export const REACH = 1.9, SHUTTER_TIME = 26, BAG = 3, BONUS = 50, DOWN_TIME = 16, LEAVE_TIME = 45, BATTERY = 210, DARK_TIME = 180, WIND = 13; // seconds: a full battery, how long you may work without the power, and how long a monster in Lockdown can run: twice as long as people
export const JOBS = { power: 'Electrician', tapes: 'Archivist', watch: 'Lookout', list: 'Valuer', haul: 'Porter' };
export const money = (n) => `£${n.toLocaleString('en-GB')}`;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - M.beside(a.x, a.z, b.x, b.z));
const yawTo = (a, b) => Math.atan2(b.x - a.x, M.beside(a.x, a.z, b.x, b.z) - a.z);
const pick = (g, list) => list[Math.floor(g.rand() * list.length)];
export const turnTo = (o, yaw, max) => { let d = (yaw - o.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; o.yaw += Math.max(-max, Math.min(max, d)); };

// The same seed gives the same game on every computer
export const seeded = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const person = (p, x, z) => ({ seat: p.seat, name: p.name, x, z, yaw: M.START.yaw, pitch: 0, breath: 1, tired: false, crouch: false, torch: true, hide: null, stepped: 0, noise: 0, slow: 0, cams: false, cam: 0, down: 0, out: false, safe: 0, watch: 0, lives: 0, film: false, battery: 1 });
// crew: [{ seat, name }], you: your seat
export function newGame(rand = Math.random, crew = [{ seat: 0, name: 'You' }], you = 0) {
  M.world.penOpen = M.world.exitOpen = false; M.buildPaths();
  const g = { rand, time: 0, power: false, shutter: 0, opening: false, over: null, deaths: 0, events: [], asks: [], read: new Set(), host: true, coop: crew.length > 1, hold: 0, quiet: 0, leave: 0 };
  const spots = [...M.TAPE_SPOTS];
  g.tapes = Array.from({ length: 4 }, (_, i) => ({ ...spots.splice(Math.floor(rand() * spots.length), 1)[0], got: false, line: M.STORY.lines[i] }));
  g.crew = crew.map((p, i) => person(p, M.START.x + [0, 0.9, -0.9, 1.8, -1.8][i], M.START.z - [0, 0.3, 0.3, 0.8, 0.8][i]));
  g.you = who(g, you);
  g.cat = { x: M.PEN.x, z: M.PEN.z, yaw: Math.PI / 2, mode: 'pen', t: 0, path: null, repath: 0, seen: null, blind: 0, gaze: 0, fake: null, step: 0, speed: 0, prey: g.crew[0].seat, lit: 0, burn: 0, nerve: 1.3 };
  g.doc = { x: M.PEN.x, z: M.PEN.z, yaw: 0, on: false, speed: 0, step: 0, path: null, repath: 0, t: 0, open: 0 }; g.dark = 0; g.warned = 0;
  g.dummies = M.DUMMIES.map(([x, z], i) => ({ x, z, home: [x, z], yaw: i * 1.7, pose: i, moving: false, rest: 0, moved: 0 }));
  g.loot = L.deal(rand, crew.length); { const free = M.SPOTS.filter(([x, z]) => !g.loot.some((l) => Math.hypot(l.x - x, l.z - z) < 0.6)); g.cells = Array.from({ length: 4 + crew.length }, () => { const [x, z, y] = free.splice(Math.floor(rand() * free.length), 1)[0]; return { x, z, y, turn: Math.round(rand() * 360), got: false }; }); } g.quota = Math.round(g.loot.reduce((n, l) => n + l.value, 0) * 0.6 / 50) * 50;
  // Five jobs, dealt round the crew. Alone, all of them are yours.
  const from = Math.floor(rand() * crew.length), wanted = [], left = g.loot.map((_, i) => i); while (wanted.length < 3) { const i = left.splice(Math.floor(rand() * left.length), 1)[0]; if (!wanted.some((w) => g.loot[w].kind === g.loot[i].kind)) wanted.push(i); }
  g.jobs = Object.keys(JOBS).map((id, i) => ({ id, who: crew[(from + i) % crew.length].seat, n: 0, need: { power: 1, tapes: 4, watch: 3, list: 3, haul: 6 }[id], done: false, rooms: [], wanted: id === 'list' ? wanted : null }));
  return g;
}
export const who = (g, seat) => g.crew.find((p) => p.seat === seat);
export const active = (g) => g.crew.filter((p) => !p.down && !p.out && !p.beast); // those a monster can go after
export const bag = (g, p) => g.loot.filter((l) => l.at === p.seat);
export const room = (g, p) => (g.jobs.some((j) => j.id === 'haul' && j.who === p.seat) ? 5 : BAG) - bag(g, p).length;
const job = (g, id) => g.jobs.find((j) => j.id === id);
// Somebody left the game: what they carried stays behind, and their jobs go to someone else
let acting = null; // in the big game: whose turn it is to think
const is = (beast) => (acting || M.STORY.beast) === beast;
export function gone(g, seat) { const p = who(g, seat); if (!p) return; spill(g, p); g.crew.splice(g.crew.indexOf(p), 1); if (g.rules) { g.rules.gone(g, p); return; } g.jobs.filter((j) => j.who === seat).forEach((j, i) => { j.who = g.crew[i % g.crew.length].seat; }); if (g.cat.prey === seat) Object.assign(g.cat, { prey: g.crew[0].seat, knows: false }); g.events.push({ type: 'gone', name: p.name }); }
function spill(g, p) { const o = p.hide ? { x: p.hide.outX, z: p.hide.outZ } : p; bag(g, p).forEach((l, i) => { const a = { x: o.x + Math.cos(i * 1.7) * 0.4, z: o.z + Math.sin(i * 1.7) * 0.4 }; M.collide(a, 0.2); Object.assign(l, { at: 'here', x: a.x, z: a.z, y: M.ground(a.x, a.z) }); }); }

const fuseRoom = () => M.roomName(M.FUSE);
export const tapesLeft = (g) => g.tapes.filter((t) => !t.got).length;
export function objective(g) {
  if (g.rules) return g.rules.objective(g);
  if (g.over === 'out') return '';
  const y = g.you, mine = (id) => !g.coop || job(g, id).who === y.seat, them = (id) => who(g, job(g, id).who)?.name;
  if (!g.power) return !g.read.has(0) ? 'Read the letter on the front desk' : mine('power') ? `Turn on the fuse box in the ${fuseRoom()}` : `${them('power')} turns the power on. Start tagging`;
  if (g.opening) return g.shutter >= 1 ? 'Get out through the loading bay' : 'Stay alive until the shutter is up';
  const n = 4 - tapesLeft(g);
  return !mine('tapes') ? `${them('tapes')} needs ${M.STORY.whose} tapes: ${n} of 4` : n < 4 ? `Find ${M.STORY.whose} tapes: ${n} of 4` : 'Play the tapes into the loading bay intercom';
}
export function jobLine(g, j) {
  if (j.id === 'power') return `Turn on the fuse box in the ${fuseRoom()}`;
  if (j.id === 'tapes') return j.n < 4 ? `Find ${M.STORY.whose} tapes: ${j.n} of 4` : 'Play the tapes into the loading bay intercom';
  if (j.id === 'watch') return `Catch it on the cameras in 3 different rooms: ${j.n} of 3`;
  if (j.id === 'haul') return `Take things to the sale crate, five at a time: ${j.n} of ${j.need}`;
  return `A buyer is waiting for: ${j.wanted.map((i) => `${L.name(g.loot[i].kind)}${['here', 'cat'].includes(g.loot[i].at) ? '' : ' (tagged)'}`).join(', ')}`;
}
// What it all fetched. Only what is in the crate or left the building in somebody's bag counts.
export function result(g) {
  const safe = (l) => l.at === 'crate' || who(g, l.at)?.out, items = g.loot.filter(safe), l = job(g, 'list'); l.n = l.wanted.filter((i) => safe(g.loot[i])).length; l.done = l.n === 3;
  const jobs = g.jobs.filter((j) => j.done), total = items.reduce((n, i) => n + i.value, 0) + jobs.length * BONUS;
  return { items, jobs, total, hit: total >= g.quota, behind: g.crew.filter((p) => !p.out).map((p) => p.name), missed: g.loot.length - items.length };
}

// Is this spot in somebody's view right now?
export function sight(y, x, z, edge = 0.5) {
  const dx = x - y.x, dz = M.beside(y.x, y.z, x, z) - y.z, d = Math.hypot(dx, dz);
  if (d < 0.8) return true;
  return (-Math.sin(y.yaw) * dx - Math.cos(y.yaw) * dz) / d > edge && M.sees(y.x, y.z, x, z);
}
export const inView = (g, x, z, edge) => active(g).some((p) => sight(p, x, z, edge));

// What pressing E would do
export function target(g) {
  if (g.rules) return g.rules.target(g);
  const y = g.you, only = (id) => (g.coop && job(g, id).who !== y.seat ? who(g, job(g, id).who)?.name : null);
  if (y.down || y.out) return null;
  if (y.cams) return { kind: 'leave', label: 'Leave the cameras' };
  if (y.hide) return { kind: 'unhide', label: 'Get out' };
  const list = [];
  const add = (o, kind, label, extra = {}, reach = REACH) => {
    const dx = o.x - y.x, dz = o.z - y.z, d = Math.hypot(dx, dz) || 1e-6;
    const facing = (-Math.sin(y.yaw) * dx - Math.cos(y.yaw) * dz) / d;
    if (d < reach && (facing > 0.72 || d < 0.5) && M.reach(y.x, y.z, o)) list.push({ kind, label, score: d - facing * 2, ...extra });
  };
  for (const t of g.tapes) if (!t.got) { const o = only('tapes'); add(t, o ? 'nope' : 'tape', o ? `Only ${o} can take the tapes. Tell them` : 'Take the tape', { i: g.tapes.indexOf(t) }); }
  const space = room(g, y), mine = bag(g, y).length;
  for (const [i, l] of g.loot.entries()) if (l.at === 'here') add(l, space > 0 ? 'take' : 'nope', space > 0 ? `Tag the ${L.name(l.kind)}` : 'Your hands are full. The sale crate is in the Loading Bay', { i });
  for (const [i, o] of g.cells.entries()) if (!o.got) add(o, y.battery < 0.9 ? 'cell' : 'nope', y.battery < 0.9 ? 'Take the batteries out of the old torch' : 'An old torch. Its batteries still work', { i });
  add(M.CRATE, mine ? 'drop' : 'nope', mine ? `Put ${mine} ${mine === 1 ? 'thing' : 'things'} in the sale crate` : 'The sale crate. Bring it something tagged');
  M.NOTES.forEach((n, i) => add(n, 'note', 'Read', { note: i }));
  for (const h of M.HIDES) if (!g.crew.some((p) => p !== y && p.hide === h)) add(h, 'hide', 'Hide inside', { hide: h }, 2.1);
  if (!g.power) { const o = only('power'); add(M.FUSE, o ? 'nope' : 'fuse', o ? `Only ${o} has the fuse key` : 'Switch the power on'); }
  add(M.DESK, 'cams', g.power ? 'Use the cameras' : 'The screens are dead');
  if (!g.opening) add(M.INTERCOM, 'intercom', !g.power ? 'The intercom is dead' : tapesLeft(g) ? `Voice lock. It needs ${tapesLeft(g)} more ${tapesLeft(g) === 1 ? 'tape' : 'tapes'}` : only('tapes') ? `Only ${only('tapes')} has the tapes` : 'Play the tapes');
  return list.sort((a, b) => a.score - b.score)[0] || null;
}

export function use(g) {
  const t = target(g), y = g.you;
  if (!t || g.over) return null; if (g.rules?.use(g, t)) return t.kind;
  const say = (type, data = {}) => g.events.push({ type, ...data });
  if (t.kind === 'leave') { y.cams = false; say('camsOff'); }
  else if (t.kind === 'unhide') { y.x = y.hide.outX; y.z = y.hide.outZ; M.collide(y, 0.3); y.hide = null; say('door'); }
  else if (t.kind === 'note') { g.read.add(t.note); say('note', { note: t.note }); }
  else if (t.kind === 'hide') {
    y.hide = t.hide; y.x = t.hide.x; y.z = t.hide.z; y.yaw = t.hide.yaw + Math.PI; y.pitch = 0;
    if (g.host) hid(g, y); say('door');
  } else if (t.kind === 'cams' && g.power) { y.cams = true; say('camsOn'); }
  else if (['tape', 'take', 'drop', 'fuse', 'cell'].includes(t.kind) || (t.kind === 'intercom' && g.power && !tapesLeft(g) && t.label.startsWith('Play'))) { if (g.host) act(g, y.seat, t.kind, t.i); else g.asks.push([t.kind, t.i ?? 0]); }
  else say('nope');
  return t.kind;
}
// Getting in while it can see you does not work
export function hid(g, p) { for (const c of g.cats || [g.cat]) { acting = c.beast; g.cat = c; noticed(g, p); } acting = null; }
function noticed(g, p) { const c = g.cat; if (c.prey === p.seat) c.knows = ['chase', 'burst', 'cower'].includes(c.mode) && c.blind < 0.6; if (is('hush')) hear(g, p.x, p.z); }

// Something that changes the building for everybody. Runs on the host, who checks that it is possible.
export function act(g, seat, kind, i) {
  const p = who(g, seat), c = g.cat, say = (type, data = {}) => g.events.push({ type, who: seat, ...data }); if (!p || p.down || p.out || g.over) return; if (g.rules && kind !== 'cell') { g.rules.act(g, p, kind, i); return; }
  const near = (o) => o && dist(o, p) < 3.2, may = (id) => !g.coop || job(g, id).who === seat;
  if (kind === 'tape' && near(g.tapes[i]) && !g.tapes[i].got && may('tapes')) { const t = g.tapes[i]; t.got = true; job(g, 'tapes').n++; say('tape', { line: t.line, left: tapesLeft(g) }); }
  else if (kind === 'take' && near(g.loot[i]) && g.loot[i].at === 'here' && room(g, p) > 0) { g.loot[i].at = seat; say('take', { i }); if (is('hush')) din(g, p); }
  else if (kind === 'cell' && near(g.cells[i]) && !g.cells[i].got) { g.cells[i].got = true; p.battery = 1; say('cell'); }
  else if (kind === 'drop' && near(M.CRATE)) { const b = bag(g, p), j = job(g, 'haul'); if (!b.length) return; for (const l of b) l.at = 'crate'; if (is('hush')) din(g, p); if (j.who === seat) j.n = Math.min(j.need, j.n + b.length); say('drop', { n: b.length }); if (j.n >= j.need) finishJob(g, j); }
  else if (kind === 'fuse' && near(M.FUSE) && !g.power && may('power')) {
    g.power = true; g.doc.on = false; M.world.penOpen = true; M.buildPaths();
    c.mode = 'roam'; c.t = 0; c.path = null; c.grace = 14; say('power'); const j = job(g, 'power'); j.n = 1; finishJob(g, j);
  } else if (kind === 'intercom' && near(M.INTERCOM) && g.power && !tapesLeft(g) && !g.opening && may('tapes')) {
    g.opening = true; c.fake = null; c.grace = 0; c.prey = seat;
    // It hears its favourite voice, and starts from the far side of the building
    if (!inView(g, c.x, c.z) || dist(c, p) > 14) { c.x = M.CALL.x; c.z = M.CALL.z; }
    c.mode = 'chase'; c.t = 0; c.blind = 0; c.path = null; c.seen = { x: p.x, z: p.z }; if (is('hush')) { c.mode = 'search'; c.seen = { x: M.EXIT.x, z: M.EXIT.z + 2 }; } drop(g);
    say('opening'); finishJob(g, job(g, 'tapes'));
  }
}
function finishJob(g, j) { if (j.done) return; j.done = true; g.events.push({ type: 'job', who: j.who, id: j.id }); }

export function step(g, dt, input) {
  if (g.over) return; g.rules?.tick(g, dt, input);
  if (input && !g.you.down && (!g.you.out || g.you.lost)) walkYou(g, dt, input); else g.you.noise = 0;
  if (g.host) (g.rules?.run || run)(g, dt);
}
function run(g, dt) {
  g.time += dt;
  if (g.hold > 0) { g.quiet = g.crew.some((p) => p.film) ? 0 : g.quiet + dt; g.hold = g.quiet > 1 ? 0 : g.hold - dt; return; } // somebody is still watching a scene
  if (g.power) { moveDummies(g, dt); moveCat(g, dt); watch(g, dt); } else inTheDark(g, dt);
  if (g.opening && g.shutter < 1) {
    g.shutter = Math.min(1, g.shutter + dt / SHUTTER_TIME);
    if (g.shutter === 1) { M.world.exitOpen = true; g.events.push({ type: 'open' }); }
  }
  for (const p of g.crew) {
    p.safe = Math.max(0, p.safe - dt);
    if (!p.down && !p.out && p.z < 1.2) { p.out = true; if (g.coop) { g.events.push({ type: 'left', who: p.seat }); if (!g.leave) g.leave = LEAVE_TIME; } }
    if (p.down && (p.down -= dt) <= 0) { // wakes up where the night began
      if (g.power && dist(g.cat, M.START) < 12) Object.assign(g.cat, far());
      Object.assign(p, { down: 0, safe: 6, x: M.START.x, z: M.START.z, yaw: M.START.yaw, pitch: 0, breath: 1, tired: false, hide: null, cams: false, slow: 0, net: null, lives: p.lives + 1 }); g.events.push({ type: 'up', who: p.seat });
    }
  }
  if (g.leave) g.leave = Math.max(0.001, g.leave - dt);
  if (g.crew.every((p) => p.out) || g.leave === 0.001) { g.over = 'out'; g.events.push({ type: 'out' }); }
}
// The Lookout has to see it as it is, on a screen, in three different rooms
function watch(g, dt) {
  const j = job(g, 'watch'), p = who(g, j.who), cam = M.CAMS[p?.cam]; if (!p || j.done || !p.cams || !cam) return;
  const r = M.roomAt(g.cat.x, g.cat.z), on = g.cat.mode !== 'pen' && r === M.roomAt(cam.x, cam.z) && !j.rooms.includes(r);
  p.watch = on ? p.watch + dt : 0; if (p.watch > 1.2) { p.watch = 0; j.rooms.push(r); j.n++; g.events.push({ type: 'spot', who: p.seat, n: j.n }); if (j.n >= j.need) finishJob(g, j); }
}

function walkYou(g, dt, input) {
  const y = g.you;
  y.noise = 0; y.slow = Math.max(0, y.slow - dt); drain(g, y, dt);
  if (y.hide || y.cams) { y.breath = Math.min(1, y.breath + dt / 5); return; }
  const other = y.beast || y.lost; y.crouch = !!input.crouch && !other; const [walk, fast] = other ? g.rules.pace(g, y) : [2.6, 4.75];
  let f = input.forward || 0, s = input.side || 0;
  const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
  const run = input.run && !y.game && n > 0.1 && f > -0.1 && !y.crouch && !y.tired && fast > walk;
  if (run && !y.lost) { y.breath -= dt / (y.beast ? WIND : 6.5); if (y.breath <= 0) { y.breath = 0; y.tired = true; g.events.push({ type: 'tired' }); } }
  else if (!(y.beast && y.rest > 1.2)) { y.breath = Math.min(1, y.breath + dt / (n > 0.1 ? 8 : 5)); if (y.breath > 0.35) y.tired = false; }
  const v = (y.crouch ? 1.35 : run ? fast : walk) * (y.slow ? 0.35 : 1) * (y.held > 0 || y.game ? 0 : y.limp > 0 ? 0.6 : 1);
  const sin = Math.sin(y.yaw), cos = Math.cos(y.yaw), ox = y.x, oz = y.z;
  y.x += (-sin * f + cos * s) * v * dt; y.z += (-cos * f - sin * s) * v * dt;
  M.collide(y, 0.3); if (other) for (const e of M.EXITS) y.z = e.south ? Math.min(y.z, e.z - 0.4) : Math.max(y.z, e.z + 0.4); // the ways out are not for them
  const moved = Math.hypot(y.x - ox, y.z - oz); M.hop(y);
  if (moved > 0.2 * v * dt && n > 0.1) {
    y.noise = y.crouch ? 0 : run ? 10 : 4;
    y.stepped += moved;
    const stride = run ? 1.35 : y.crouch ? 0.8 : 0.95;
    if (y.stepped > stride) { y.stepped = 0; g.events.push({ type: 'step', run, crouch: y.crouch }); }
  }
}

// Your torch: half empty it gets dimmer, empty it goes out. Switched off, old batteries recover a little, so nobody is ever stuck in the dark for good
export const glow = (p) => Math.min(1, 0.3 + p.battery * 1.6);
function drain(g, y, dt) {
  if (y.beast || y.lost) return;
  if (!y.torch) y.battery = Math.max(y.battery, Math.min(0.2, y.battery + dt / 150)); else if (!y.hide && !y.cams && (y.battery -= dt / BATTERY) <= 0) { y.battery = 0; y.torch = false; g.events.push({ type: 'flat' }); }
}

// ---------- Dr. Wren, who made all of them. He only walks while the power is off ----------
// He always knows where you are, and cabinets are no use. He is slower than you when you run, but he does not get tired. Light sends him away: the fuse box.
function inTheDark(g, dt) {
  const d = g.doc, up = active(g).filter((p) => !p.safe); g.dark += dt; d.speed = 0;
  if (!d.on) {
    const n = g.dark > DARK_TIME - 30 ? 2 : g.dark > DARK_TIME / 2 ? 1 : 0; if (n > g.warned) { g.warned = n; g.events.push({ type: 'warn', n }); }
    if (g.dark < DARK_TIME || !up.length) return;
    const far = [M.FAR, M.CALL, M.BOX, M.DESK].filter((o) => !inView(g, o.x, o.z) && M.path(o.x, o.z, up[0].x, up[0].z)).sort((a, b) => dist(b, up[0]) - dist(a, up[0]))[0]; if (!far) return;
    Object.assign(d, { on: true, x: far.x, z: far.z, path: null, t: 0, open: 0 }); g.events.push({ type: 'doctor' }); return;
  }
  const y = up.sort((a, b) => dist(d, a) - dist(d, b))[0]; if (!y) return; d.t += dt;
  const to = y.hide ? { x: y.hide.outX, z: y.hide.outZ } : y, there = follow(d, dt, Math.min(3.4, 2.3 + d.t * 0.012), to.x, to.z);
  d.open = y.hide && (there || dist(d, to) < 0.9) ? d.open + dt : 0; if (d.open > 0) turnTo(d, Math.atan2(y.hide.x - d.x, y.hide.z - d.z), 5 * dt);
  if (y.hide ? d.open > 1.6 : dist(d, y) < 1.35 && M.sees(d.x, d.z, y.x, y.z)) kill(g, 'doctor', y);
}

function moveDummies(g, dt) {
  for (const d of g.dummies) {
    d.moving = false;
    const free = active(g).filter((p) => !p.cams && !p.hide), watched = free.some((p) => sight(p, d.x, d.z, 0.55)), y = free.sort((a, b) => dist(d, a) - dist(d, b))[0], dd = y ? dist(d, y) : 99;
    if (d.rest > 0) {
      d.rest -= dt;
      if (d.rest <= 0 && (watched || free.some((p) => sight(p, ...d.home, 0.55)))) d.rest = 1;
      else if (d.rest <= 0) { [d.x, d.z] = d.home; }
      continue;
    }
    if (watched || dd > 10 || !M.sees(d.x, d.z, y.x, y.z)) { if (watched && d.moved > 0.5) { d.moved = 0; g.events.push({ type: 'caughtMoving', x: d.x, z: d.z }); } continue; }
    if (dd < 0.95) {
      d.rest = 40; y.slow = 1.6;
      g.events.push({ type: 'grab', who: y.seat, x: d.x, z: d.z });
      hear(g, y.x, y.z);
      continue;
    }
    d.moving = true; d.moved += dt; d.pose += dt;
    d.yaw = Math.atan2(y.x - d.x, y.z - d.z);
    d.x += Math.sin(d.yaw) * 1.5 * dt; d.z += Math.cos(d.yaw) * 1.5 * dt;
    M.collide(d, 0.3);
  }
}

function hear(g, x, z) {
  const c = g.cat;
  if (c.mode === 'roam' || c.mode === 'search') { c.mode = 'search'; c.t = 0; c.path = null; c.seen = { x, z }; }
}

// A noise everybody hears, for the computer's hunters in Lockdown
export function alarm(g, x, z, r) { for (const c of g.cats) if (c.who < 0 && Math.hypot(c.x - x, c.z - z) < r) { g.cat = c; hear(g, x, z); } }
// Taking things and slamming doors: only matters to somebody who listens
function din(g, p) { if (g.cat.mode !== 'pen' && apart(g.cat, p) < 9) hear(g, p.x, p.z); }
// How far a sound travels between two people: the other floor is only a ceiling away
const apart = (a, b) => (M.level(a.z) === M.level(b.z) ? dist(a, b) : Math.hypot(a.x - b.x, M.over(b.z, a.z) - a.z) + 7);

export function follow(c, dt, speed, tx, tz) {
  c.repath -= dt;
  if (!c.path || c.repath <= 0) { const way = M.path(c.x, c.z, tx, tz); if (!way) { c.path = null; return true; } c.path = way; c.repath = 0.35; }
  let gx = tx, gz = tz;
  const here = (z) => (Math.abs(z - c.z) > M.UP / 2 ? M.over(z, c.z) : z); // the next step lies across the landing
  while (c.path.length && Math.hypot(c.path[0][0] - c.x, here(c.path[0][1]) - c.z) < 0.35) c.path.shift();
  if (c.path.length) [gx, gz] = c.path[0]; gz = here(gz);
  const d = Math.hypot(gx - c.x, gz - c.z);
  if (d < 0.15) { c.speed = 0; return true; }
  turnTo(c, Math.atan2(gx - c.x, gz - c.z), 7 * dt);
  const k = Math.min(d, speed * dt);
  c.x += (gx - c.x) / d * k; c.z += (gz - c.z) / d * k; c.speed = speed;
  M.collide(c, 0.34); M.hop(c);
  c.step += k;
  return !c.path.length && Math.hypot(tx - c.x, tz - c.z) < 1;
}

export function moveBeast(g, c, dt) {
  acting = c.beast; g.cat = c; moveCat(g, dt); acting = null;
  c.wind = Math.max(0, Math.min(1, (c.wind ?? 1) + (c.speed > 3.4 ? -dt / WIND : dt / 8))); if (!c.wind) c.tired = true; else if (c.wind > 0.35) c.tired = false;
}
// With one way out everything runs there. In Lockdown that would be camping
const rush = (g) => g.opening && !g.rules;
// How fast the computer's monster chases. In Lockdown Copycat is heavy, and all of them get tired
const quick = (g, v) => (!g.rules ? v : g.cat.tired ? 2.5 : is('copycat') ? Math.min(v, 3.8) : v);
function moveCat(g, dt) {
  const c = g.cat, up = active(g).sort((a, b) => dist(c, a) - dist(c, b)); if (!up.length) return;
  c.t += dt; c.speed = 0; c.grace = Math.max(0, (c.grace || 0) - dt);
  const line = (y) => M.sees(c.x, c.z, y.x, y.z);
  const sees = (y) => { const d = dist(c, y), ahead = Math.cos(yawTo(c, y) - c.yaw), range = y.crouch ? (y.torch ? 7 : 4) : y.torch ? 12 : 7; return !y.hide && !c.grace && !y.safe && ((ahead > 0.25 && d < range) || d < 1.6) && line(y); };
  // It sticks to one of you, unless somebody else gets right in its way
  let y = up.find((p) => p.seat === c.prey) || up[0]; const close = up.find((p) => p !== y && !p.hide && dist(c, p) < 2 && dist(c, p) < dist(c, y) - 1 && line(p)); if (close && c.mode === 'chase') y = close; if (c.prey !== y.seat) c.knows = false; c.prey = y.seat; // what it saw was about somebody else

  if (c.mode === 'pen') return;
  if (is('squirrel') && shy(g, dt, up)) return;
  if (is('hush')) { listen(g, dt, up); return; }
  if (c.mode === 'prop') {
    const looking = up.some((p) => !p.cams && !p.hide && dist(c, p) < 6 && sight(p, c.x, c.z, 0.965));
    c.gaze = looking ? c.gaze + dt : Math.max(0, c.gaze - dt * 0.5);
    const tooNear = up.find((p) => !p.hide && dist(c, p) < (p.crouch ? 1.5 : 2.4) && line(p));
    if (tooNear || c.gaze > 3.6) { y = tooNear || up[0]; c.prey = y.seat; c.mode = 'burst'; c.t = 0; c.fake = null; c.gaze = 0; c.yaw = yawTo(c, y); g.events.push({ type: 'burst' }); }
    else if (c.t > 50 && !inView(g, c.x, c.z)) { c.mode = 'roam'; c.t = 0; c.fake = null; c.path = null; c.goal = null; }
    return;
  }
  if (c.mode === 'burst') { turnTo(c, yawTo(c, y), 3 * dt); if (c.t > 1.25) startChase(g, y); return; }

  if (c.mode === 'chase') {
    c.blind = line(y) && !y.hide ? 0 : c.blind + dt;
    if (y.hide && c.knows) {
      if (follow(c, dt, quick(g, 4.3), y.hide.outX, y.hide.outZ) || Math.hypot(c.x - y.hide.outX, c.z - y.hide.outZ) < 0.8) kill(g, 'cabinet', y);
      return;
    }
    if (c.blind < (rush(g) ? 1e9 : 1.2) && !y.hide) c.seen = { x: y.x, z: y.z };
    if (dist(c, y) < 1.5 && !y.hide && line(y)) { kill(g, 'caught', y); return; }
    const there = follow(c, dt, quick(g, is('squirrel') ? 5.2 : rush(g) ? 3.8 : 4.3), c.seen.x, c.seen.z);
    if (y.hide || !rush(g)) if ((there && c.blind > 0.5) || c.blind > 5 || c.t > 32) { c.mode = 'search'; c.t = 0; c.path = null; g.events.push({ type: 'lost' }); }
    return;
  }
  const seen = up.find(sees), loud = up.find((p) => p.noise && !p.safe && dist(c, p) < p.noise);
  if (seen) { startChase(g, seen); return; }
  if (loud && !c.grace) { hear(g, loud.x, loud.z); c.t = Math.min(c.t, 1); }

  if (c.mode === 'search') {
    const there = follow(c, dt, 2.5, c.seen.x, c.seen.z);
    if (there) { c.seen = around(g, c.seen, 5); c.path = null; }
    if (rush(g) && !y.hide && !y.safe && c.t > 2) { c.mode = 'chase'; c.t = 0; c.blind = 0; c.seen = { x: y.x, z: y.z }; }
    if (c.t > 11) { c.mode = 'roam'; c.t = 0; c.path = null; c.goal = null; }
    return;
  }
  if (is('squirrel') && fetch(g, dt)) return;
  // roam: drift between rooms near you, and turn into something when nobody is looking
  if (!c.goal || follow(c, dt, 1.9, c.goal.x, c.goal.z)) { c.goal = around(g, pick(g, up), 14); c.path = null; }
  if (is('copycat') && c.t > 9 && !g.opening && !up.some((p) => p.cams) && dist(c, up[0]) > 6 && !inView(g, c.x, c.z, 0.2)) becomeProp(g);
}
function startChase(g, y) { const c = g.cat; drop(g); c.prey = y.seat; c.mode = 'chase'; c.t = 0; c.blind = 0; c.path = null; c.knows = false; c.seen = { x: y.x, z: y.z }; g.events.push({ type: 'chase', who: y.seat }); }

// ---------- Conker, the squirrel in the shop: quicker than you, cannot bear light, carries things off ----------
// A torch in its face stops it, and after a moment it bolts. Every time it stands it a little longer, and a weak battery takes longer still.
function shy(g, dt, up) {
  const c = g.cat, by = up.find((p) => p.torch && !p.cams && !p.hide && dist(c, p) < 9 * glow(p) && sight(p, c.x, c.z, 0.93));
  if (c.mode === 'flee') { if (follow(c, dt, 5.8, c.goal.x, c.goal.z) || c.t > 8) Object.assign(c, { mode: 'roam', t: 0, path: null, goal: null, grace: 4 }); return true; }
  c.lit = by ? 0.2 : Math.max(0, c.lit - dt); c.burn = by ? c.burn + dt * glow(by) : Math.max(0, c.burn - dt * 0.6); if (!c.lit) { if (c.mode === 'cower') { const { knows } = c; startChase(g, up.find((p) => p.seat === c.prey) || up[0]); c.knows = knows; } return false; }
  if (c.mode !== 'cower') { drop(g); Object.assign(c, { mode: 'cower', t: 0, path: null }); g.events.push({ type: 'cower' }); }
  if (by) { c.prey = by.seat; c.blind = 0; turnTo(c, g.rules ? yawTo(by, c) : yawTo(c, by), 5 * dt); } // in Lockdown it turns its back on the light
  if (c.burn > c.nerve) { const y = by || up[0]; c.goal = [M.FAR, M.CALL, M.PEN, M.NEST].sort((a, b) => dist(b, y) - dist(a, y))[0]; Object.assign(c, { mode: 'flee', t: 0, path: null, burn: 0, lit: 0, knows: false, nerve: Math.min(3.2, c.nerve + 0.3) }); g.events.push({ type: 'flee' }); }
  return true;
}
// Between hunts it collects what lies around and keeps it in one place
const atNest = (l) => Math.hypot(l.x - M.NEST.x, l.z - M.NEST.z) < 3;
function fetch(g, dt) {
  const c = g.cat, has = g.loot.find((l) => l.at === 'cat');
  if (has) { if (follow(c, dt, 2.6, M.NEST.x, M.NEST.z)) { drop(g); c.t = 0; } return true; }
  if (g.opening || c.t < 12) return false;
  if (!c.want || c.want.at !== 'here') { const l = g.loot.filter((l) => l.at === 'here' && !atNest(l)).sort((a, b) => dist(c, a) - dist(c, b))[0]; if (!l) return false; c.want = l; c.path = null; }
  if (follow(c, dt, 2.4, c.want.x, c.want.z) || dist(c, c.want) < 1.3) { if (dist(c, c.want) < 1.8) { c.want.at = 'cat'; g.events.push({ type: 'fetch', x: c.x, z: c.z }); } else c.t = 0; c.want = null; c.path = null; }
  return true;
}
// It lets go of what it carries, wherever it is
function drop(g) { const c = g.cat; for (const l of g.loot) if (l.at === 'cat') { const a = { x: c.x + (g.rand() - 0.5) * 1.6, z: c.z + (g.rand() - 0.5) * 1.6 }; M.collide(a, 0.2); Object.assign(l, { at: 'here', x: a.x, z: a.z, y: M.ground(a.x, a.z) }); g.events.push({ type: 'dropped' }); } }

// ---------- Hush, the night nurse in the children's home: blind, hears everything, goes to the noise ----------
export const loudness = (p) => Math.max(p.noise * 2.5, p.loud ? 12 : 0); // crouching 0, walking 10, running 25, talking 12 metres
function listen(g, dt, up) {
  const c = g.cat, can = up.filter((p) => !p.safe && !c.grace), touch = can.find((p) => !p.hide && dist(c, p) < 1.25 && M.sees(c.x, c.z, p.x, p.z)); if (touch) { kill(g, 'caught', touch); return; }
  const motor = g.opening && g.shutter < 1 ? 0.45 : 1, y = can.filter((p) => apart(c, p) < loudness(p) * motor).sort((a, b) => apart(c, a) - apart(c, b))[0];
  if (y) { c.prey = y.seat; c.blind = 0; c.seen = { x: y.x, z: y.z }; if (c.mode !== 'chase' && apart(c, y) < 7) startChase(g, y); else if (c.mode === 'roam') hear(g, y.x, y.z); else if (c.mode === 'search') c.t = 0; } else { c.blind += dt; const other = c.mode === 'roam' && g.cats?.find((q) => q !== c && q.speed > 3.4 && apart(c, q) < 25); if (other) hear(g, other.x, other.z); } // running is running: it cannot tell another hunter from a survivor
  if (c.mode === 'chase') {
    const p = who(g, c.prey); if (p?.hide && c.knows) { if (follow(c, dt, quick(g, 4.4), p.hide.outX, p.hide.outZ) || Math.hypot(c.x - p.hide.outX, c.z - p.hide.outZ) < 0.8) kill(g, 'cabinet', p); return; }
    const there = follow(c, dt, quick(g, 4.4), c.seen.x, c.seen.z); if ((there && c.blind > 0.6) || c.blind > 6) { Object.assign(c, { mode: 'search', t: 0, path: null, knows: false }); g.events.push({ type: 'lost' }); }
  } else if (c.mode === 'search') {
    if (follow(c, dt, 2.7, c.seen.x, c.seen.z)) { c.seen = around(g, rush(g) ? M.EXIT : c.seen, rush(g) ? 7 : 4); c.path = null; }
    if (c.t > 10 && !rush(g)) Object.assign(c, { mode: 'roam', t: 0, path: null, goal: null });
  } else if (c.wait > 0) c.wait -= dt; // it stands still and listens
  else if (!c.goal || follow(c, dt, 1.7, c.goal.x, c.goal.z)) { if (c.goal) c.wait = 2.5; c.goal = around(g, pick(g, up), 14); c.path = null; }
}

export function around(g, o, r) {
  for (let i = 0; i < 40; i++) {
    const x = o.x + (g.rand() * 2 - 1) * r, z = o.z + (g.rand() * 2 - 1) * r;
    if (x > 0 && z > 0 && x < M.W && z < M.H && M.walkable(x, z)) return { x, z };
  }
  return { x: o.x, z: o.z };
}

export function becomeProp(g) {
  const c = g.cat, up = active(g), want = new Set(g.tapes.filter((t) => !t.got).map((t) => t.room));
  const ok = M.FAKES.filter((f) => up.some((y) => M.level(y.z) === M.level(f.z)) && up.every((y) => Math.hypot(f.x - y.x, f.z - y.z) > 6 && !M.sees(f.x, f.z, y.x, y.z)));
  if (!ok.length) return;
  const good = ok.filter((f) => want.has(M.roomAt(f.x, f.z)));
  const f = pick(g, good.length && g.rand() < 0.65 ? good : ok);
  Object.assign(c, { mode: 'prop', t: 0, x: f.x, z: f.z, yaw: f.turn * Math.PI / 180, fake: f, gaze: 0, path: null });
  g.events.push({ type: 'hidden' });
}

const far = () => ({ ...M.FAR, mode: 'roam', t: 0, path: null, goal: null, fake: null, gaze: 0, grace: 10, knows: false });
// Caught by the Doctor: he leaves, and comes back in a minute if it is still dark
function kill(g, how, p) {
  const doc = how === 'doctor'; if (doc) Object.assign(g.doc, { on: false, path: null }), g.dark = DARK_TIME - 60; else drop(g);
  g.deaths++; spill(g, p); g.events.push({ type: 'dead', how, who: p.seat, beast: g.cat.beast });
  if (!g.coop) { g.over = 'dead'; return; }
  Object.assign(p, { down: DOWN_TIME, cams: false }); if (doc) return; Object.assign(g.cat, { mode: 'roam', t: 0, path: null, goal: null, grace: 5, knows: false }); if (g.rules) { Object.assign(g.cat, { wind: 0, tired: true, charge: 1, grace: g.rules.cool(g.cat) }); g.rules.fallen(g, p); return; }
  if (g.opening) { g.cat.mode = 'search'; g.cat.seen = { x: g.cat.x, z: g.cat.z }; if (!active(g).length && !g.leave) { g.opening = false; g.shutter = 0; M.world.exitOpen = false; g.cat.mode = 'roam'; job(g, 'tapes').done = false; g.events.push({ type: 'shut' }); } }
}

// Try again from reception. Tapes and power stay as they were.
export function retry(g) {
  g.over = null; if (g.opening) job(g, 'tapes').done = false; g.opening = false; g.shutter = 0; M.world.exitOpen = false;
  Object.assign(g.you, { x: M.START.x, z: M.START.z, yaw: M.START.yaw, pitch: 0, breath: 1, tired: false, hide: null, cams: false, slow: 0, battery: Math.max(0.5, g.you.battery) });
  if (g.power) Object.assign(g.cat, far());
  for (const d of g.dummies) { [d.x, d.z] = d.home; d.rest = 0; d.moved = 0; }
}
