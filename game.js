// The rules: you, the tapes, the dummies and 2544. No graphics here, so the tests can play it.
import * as M from './map.js';

export const REACH = 1.9, SHUTTER_TIME = 26;
const LINES = [
  '“This is Doctor Wren. It is four in the morning, and I am the only one still awake. I hope.”',
  '“It asked me my name today. I told it. Now it says my name when I leave the room.”',
  '“If a voice asks you to open the bay, ask it a question first. It can only give you back what you gave it.”',
  '“Open the loading bay. Please. This is Doctor Wren. This is Doctor Wren. This is Doctor Wren.”',
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pick = (g, list) => list[Math.floor(g.rand() * list.length)];
const turnTo = (o, yaw, max) => { let d = (yaw - o.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; o.yaw += Math.max(-max, Math.min(max, d)); };

export function newGame(rand = Math.random) {
  M.world.penOpen = M.world.exitOpen = false; M.buildPaths();
  const g = { rand, time: 0, power: false, shutter: 0, opening: false, over: null, deaths: 0, events: [], read: new Set() };
  const spots = [...M.TAPE_SPOTS];
  g.tapes = Array.from({ length: 4 }, (_, i) => ({ ...spots.splice(Math.floor(rand() * spots.length), 1)[0], got: false, line: LINES[i] }));
  g.you = { x: M.START.x, z: M.START.z, yaw: M.START.yaw, pitch: 0, breath: 1, tired: false, crouch: false, torch: true, hide: null, stepped: 0, noise: 0, slow: 0, cams: false };
  g.cat = { x: M.PEN.x, z: M.PEN.z, yaw: Math.PI / 2, mode: 'pen', t: 0, path: null, repath: 0, seen: null, blind: 0, gaze: 0, fake: null, step: 0, speed: 0 };
  g.dummies = M.DUMMIES.map(([x, z], i) => ({ x, z, home: [x, z], yaw: i * 1.7, pose: i, moving: false, rest: 0, moved: 0 }));
  return g;
}
export const tapesLeft = (g) => g.tapes.filter((t) => !t.got).length;
export function objective(g) {
  if (g.over === 'out') return '';
  if (!g.power) return g.read.has(0) ? 'Turn on the fuse box in the Stockroom' : 'Find another way out';
  if (g.opening) return g.shutter >= 1 ? 'Get out through the loading bay' : 'Stay alive until the shutter is up';
  const n = 4 - tapesLeft(g);
  return n < 4 ? `Find Dr. Wren's tapes: ${n} of 4` : 'Play the tapes into the loading bay intercom';
}

// Is this spot in your view right now?
export function inView(g, x, z, edge = 0.5) {
  const y = g.you, dx = x - y.x, dz = z - y.z, d = Math.hypot(dx, dz);
  if (d < 0.8) return true;
  return (-Math.sin(y.yaw) * dx - Math.cos(y.yaw) * dz) / d > edge && M.sees(y.x, y.z, x, z);
}

// What pressing E would do
export function target(g) {
  const y = g.you;
  if (y.cams) return { kind: 'leave', label: 'Leave the cameras' };
  if (y.hide) return { kind: 'unhide', label: 'Get out' };
  const list = [];
  const add = (o, kind, label, extra = {}, reach = REACH) => {
    const dx = o.x - y.x, dz = o.z - y.z, d = Math.hypot(dx, dz) || 1e-6;
    const facing = (-Math.sin(y.yaw) * dx - Math.cos(y.yaw) * dz) / d;
    if (d < reach && (facing > 0.72 || d < 0.5)) list.push({ kind, label, score: d - facing * 2, ...extra });
  };
  for (const t of g.tapes) if (!t.got) add(t, 'tape', 'Take the tape', { tape: t });
  M.NOTES.forEach((n, i) => add(n, 'note', 'Read', { note: i }));
  for (const h of M.HIDES) add(h, 'hide', 'Hide inside', { hide: h }, 2.1);
  if (!g.power) add(M.FUSE, 'fuse', 'Switch the power on');
  add(M.DESK, 'cams', g.power ? 'Use the cameras' : 'The screens are dead');
  if (!g.opening) add(M.INTERCOM, 'intercom', !g.power ? 'The intercom is dead' : tapesLeft(g) ? `Voice lock. It needs ${tapesLeft(g)} more ${tapesLeft(g) === 1 ? 'tape' : 'tapes'}` : 'Play the tapes');
  return list.sort((a, b) => a.score - b.score)[0] || null;
}

export function use(g) {
  const t = target(g), y = g.you, c = g.cat;
  if (!t || g.over) return null;
  const say = (type, data = {}) => g.events.push({ type, ...data });
  if (t.kind === 'leave') { y.cams = false; say('camsOff'); }
  else if (t.kind === 'unhide') { y.x = y.hide.outX; y.z = y.hide.outZ; M.collide(y, 0.3); y.hide = null; say('door'); }
  else if (t.kind === 'tape') { t.tape.got = true; say('tape', { line: t.tape.line, left: tapesLeft(g) }); }
  else if (t.kind === 'note') { g.read.add(t.note); say('note', { note: t.note }); }
  else if (t.kind === 'hide') {
    // Getting in while it can see you does not work
    const saw = (c.mode === 'chase' || c.mode === 'burst') && c.blind < 0.6;
    y.hide = t.hide; y.x = t.hide.x; y.z = t.hide.z; y.yaw = t.hide.yaw + Math.PI; y.pitch = 0;
    c.knows = saw; say('door');
  } else if (t.kind === 'fuse') {
    g.power = true; M.world.penOpen = true; M.buildPaths();
    c.mode = 'roam'; c.t = 0; c.path = null; c.grace = 14; say('power');
  } else if (t.kind === 'cams' && g.power) { y.cams = true; say('camsOn'); }
  else if (t.kind === 'intercom' && g.power && !tapesLeft(g)) {
    g.opening = true; c.fake = null; c.grace = 0;
    // It hears its favourite voice, and starts from the far side of the building
    if (!inView(g, c.x, c.z) || dist(c, y) > 14) { c.x = 14; c.z = 17.5; }
    c.mode = 'chase'; c.t = 0; c.blind = 0; c.path = null; c.seen = { x: y.x, z: y.z };
    say('opening');
  } else say('nope');
  return t.kind;
}

export function step(g, dt, input) {
  if (g.over) return;
  g.time += dt;
  walkYou(g, dt, input);
  if (g.power) { moveDummies(g, dt); moveCat(g, dt); }
  if (g.opening && g.shutter < 1) {
    g.shutter = Math.min(1, g.shutter + dt / SHUTTER_TIME);
    if (g.shutter === 1) { M.world.exitOpen = true; g.events.push({ type: 'open' }); }
  }
  if (g.you.z < 1.2) { g.over = 'out'; g.events.push({ type: 'out' }); }
}

function walkYou(g, dt, input) {
  const y = g.you;
  y.noise = 0; y.slow = Math.max(0, y.slow - dt);
  if (y.hide || y.cams) { y.breath = Math.min(1, y.breath + dt / 5); return; }
  y.crouch = !!input.crouch;
  let f = input.forward || 0, s = input.side || 0;
  const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
  const run = input.run && n > 0.1 && f > -0.1 && !y.crouch && !y.tired;
  if (run) { y.breath -= dt / 6.5; if (y.breath <= 0) { y.breath = 0; y.tired = true; g.events.push({ type: 'tired' }); } }
  else { y.breath = Math.min(1, y.breath + dt / (n > 0.1 ? 8 : 5)); if (y.breath > 0.35) y.tired = false; }
  const v = (y.crouch ? 1.35 : run ? 4.75 : 2.6) * (y.slow ? 0.35 : 1);
  const sin = Math.sin(y.yaw), cos = Math.cos(y.yaw), ox = y.x, oz = y.z;
  y.x += (-sin * f + cos * s) * v * dt; y.z += (-cos * f - sin * s) * v * dt;
  M.collide(y, 0.3);
  const moved = Math.hypot(y.x - ox, y.z - oz);
  if (moved > 0.2 * v * dt && n > 0.1) {
    y.noise = y.crouch ? 0 : run ? 10 : 4;
    y.stepped += moved;
    const stride = run ? 1.35 : y.crouch ? 0.8 : 0.95;
    if (y.stepped > stride) { y.stepped = 0; g.events.push({ type: 'step', run, crouch: y.crouch }); }
  }
}

function moveDummies(g, dt) {
  const y = g.you;
  for (const d of g.dummies) {
    d.moving = false;
    const dd = dist(d, y), watched = !y.cams && !y.hide && inView(g, d.x, d.z, 0.55);
    if (d.rest > 0) {
      d.rest -= dt;
      if (d.rest <= 0 && watched) d.rest = 1;
      else if (d.rest <= 0) { [d.x, d.z] = d.home; }
      continue;
    }
    if (watched || y.hide || dd > 10 || !M.sees(d.x, d.z, y.x, y.z)) { if (watched && d.moved > 0.5) { d.moved = 0; g.events.push({ type: 'caughtMoving', x: d.x, z: d.z }); } continue; }
    if (dd < 0.95) {
      d.rest = 40; y.slow = 1.6;
      g.events.push({ type: 'grab', x: d.x, z: d.z });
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

function follow(c, dt, speed, tx, tz) {
  c.repath -= dt;
  if (!c.path || c.repath <= 0) { const way = M.path(c.x, c.z, tx, tz); if (!way) { c.path = null; return true; } c.path = way; c.repath = 0.35; }
  let gx = tx, gz = tz;
  while (c.path.length && Math.hypot(c.path[0][0] - c.x, c.path[0][1] - c.z) < 0.35) c.path.shift();
  if (c.path.length) [gx, gz] = c.path[0];
  const d = Math.hypot(gx - c.x, gz - c.z);
  if (d < 0.15) { c.speed = 0; return true; }
  turnTo(c, Math.atan2(gx - c.x, gz - c.z), 7 * dt);
  const k = Math.min(d, speed * dt);
  c.x += (gx - c.x) / d * k; c.z += (gz - c.z) / d * k; c.speed = speed;
  M.collide(c, 0.34);
  c.step += k;
  return !c.path.length && Math.hypot(tx - c.x, tz - c.z) < 1;
}

function moveCat(g, dt) {
  const c = g.cat, y = g.you, d = dist(c, y);
  c.t += dt; c.speed = 0; c.grace = Math.max(0, (c.grace || 0) - dt);
  const line = M.sees(c.x, c.z, y.x, y.z);
  const ahead = (Math.sin(c.yaw) * (y.x - c.x) + Math.cos(c.yaw) * (y.z - c.z)) / (d || 1);
  const range = y.crouch ? (y.torch ? 7 : 4) : y.torch ? 12 : 7;
  const spots = !y.hide && !c.grace && line && ((ahead > 0.25 && d < range) || d < 1.6);

  if (c.mode === 'pen') return;
  if (c.mode === 'prop') {
    const looking = !y.cams && !y.hide && d < 6 && inView(g, c.x, c.z, 0.965);
    c.gaze = looking ? c.gaze + dt : Math.max(0, c.gaze - dt * 0.5);
    const tooNear = !y.hide && line && d < (y.crouch ? 1.5 : 2.4);
    if (tooNear || c.gaze > 3.6) { c.mode = 'burst'; c.t = 0; c.fake = null; c.gaze = 0; c.yaw = Math.atan2(y.x - c.x, y.z - c.z); g.events.push({ type: 'burst' }); }
    else if (c.t > 50 && !inView(g, c.x, c.z)) { c.mode = 'roam'; c.t = 0; c.fake = null; c.path = null; c.goal = null; }
    return;
  }
  if (c.mode === 'burst') { turnTo(c, Math.atan2(y.x - c.x, y.z - c.z), 3 * dt); if (c.t > 1.25) startChase(g); return; }

  if (c.mode === 'chase') {
    c.blind = line && !y.hide ? 0 : c.blind + dt;
    if (y.hide && c.knows) {
      if (follow(c, dt, 4.3, y.hide.outX, y.hide.outZ) || Math.hypot(c.x - y.hide.outX, c.z - y.hide.outZ) < 0.8) kill(g, 'cabinet');
      return;
    }
    if (c.blind < (g.opening ? 1e9 : 1.2) && !y.hide) c.seen = { x: y.x, z: y.z };
    if (d < 1.5 && line && !y.hide) { kill(g, 'caught'); return; }
    const there = follow(c, dt, g.opening ? 3.8 : 4.3, c.seen.x, c.seen.z);
    if (y.hide || !g.opening) if ((there && c.blind > 0.5) || c.blind > 5 || c.t > 32) { c.mode = 'search'; c.t = 0; c.path = null; g.events.push({ type: 'lost' }); }
    return;
  }
  if (spots) { g.events.push({ type: 'spotted' }); startChase(g); return; }
  if (y.noise && d < y.noise && !c.grace) { hear(g, y.x, y.z); c.t = Math.min(c.t, 1); }

  if (c.mode === 'search') {
    const there = follow(c, dt, 2.5, c.seen.x, c.seen.z);
    if (there) { c.seen = around(g, c.seen, 5); c.path = null; }
    if (g.opening && !y.hide && c.t > 2) { c.mode = 'chase'; c.t = 0; c.blind = 0; c.seen = { x: y.x, z: y.z }; }
    if (c.t > 11) { c.mode = 'roam'; c.t = 0; c.path = null; c.goal = null; }
    return;
  }
  // roam: drift between rooms near you, and turn into something when nobody is looking
  if (!c.goal || follow(c, dt, 1.9, c.goal.x, c.goal.z)) { c.goal = around(g, y, 14); c.path = null; }
  if (c.t > 9 && !g.opening && !y.cams && d > 6 && !inView(g, c.x, c.z, 0.2)) becomeProp(g);
}
function startChase(g) { const c = g.cat; c.mode = 'chase'; c.t = 0; c.blind = 0; c.path = null; c.knows = false; c.seen = { x: g.you.x, z: g.you.z }; g.events.push({ type: 'chase' }); }

function around(g, o, r) {
  for (let i = 0; i < 40; i++) {
    const x = o.x + (g.rand() * 2 - 1) * r, z = o.z + (g.rand() * 2 - 1) * r;
    if (x > 0 && z > 0 && x < M.W && z < M.H && M.walkable(x, z)) return { x, z };
  }
  return { x: o.x, z: o.z };
}

export function becomeProp(g) {
  const c = g.cat, y = g.you, want = new Set(g.tapes.filter((t) => !t.got).map((t) => t.room));
  const ok = M.FAKES.filter((f) => Math.hypot(f.x - y.x, f.z - y.z) > 6 && !inView(g, f.x, f.z, 0) && !M.sees(f.x, f.z, y.x, y.z));
  if (!ok.length) return;
  const good = ok.filter((f) => want.has(M.roomAt(f.x, f.z)));
  const f = pick(g, good.length && g.rand() < 0.65 ? good : ok);
  Object.assign(c, { mode: 'prop', t: 0, x: f.x, z: f.z, yaw: f.turn * Math.PI / 180, fake: f, gaze: 0, path: null });
  g.events.push({ type: 'hidden' });
}

function kill(g, how) { g.over = 'dead'; g.deaths++; g.events.push({ type: 'dead', how }); }

// Try again from reception. Tapes and power stay as they were.
export function retry(g) {
  g.over = null; g.opening = false; g.shutter = 0; M.world.exitOpen = false;
  Object.assign(g.you, { x: M.START.x, z: M.START.z, yaw: M.START.yaw, pitch: 0, breath: 1, tired: false, hide: null, cams: false, slow: 0 });
  Object.assign(g.cat, { x: 28.5, z: 7.4, mode: 'roam', t: 0, path: null, goal: null, fake: null, gaze: 0, grace: 10, knows: false });
  for (const d of g.dummies) { [d.x, d.z] = d.home; d.rest = 0; d.moved = 0; }
}
