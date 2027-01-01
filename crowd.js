// The big game in Little Wrenfield: up to 30 people. Either the computer plays the monsters, or two or three of the players do.
// Switch on five of the breakers, and the exit opens. Caught three times, and you are a mannequin: you walk while no survivor looks. game.js does the walking, hiding and the
// computer's monsters; this file is only what is different. Like there, the host's computer decides and the others ask.
import * as M from './map.js';
import * as G from './game.js';

export const MOST = 30, NEED = 5, LIVES = 3, HEAD_START = 20, ROUND = 900, GATE = 90, WORK = 16; // seconds: the monsters wait, the whole game, the open gate, one breaker for one person
export const MODES = { job: 'Co-op (1-5)', ai: 'Lockdown: Survival (1-30)', people: 'Lockdown: Versus (2-30)' };
export const BEASTS = {
  copycat: { name: 'Copycat', walk: 2.3, run: 4, eye: 2.05, about: 'E: disguise as furniture.' },
  squirrel: { name: 'Conker', walk: 3, run: 5.3, eye: 1.25, about: 'Fastest hunter. Torchlight stuns you and turns you away.' },
  hush: { name: 'Hush', walk: 2.6, run: 4.5, eye: 1.7, about: 'Near blind. Noise shows through walls, survivors and hunters alike.' },
  wren: { name: 'The Doctor', walk: 2.3, run: 4.2, eye: 1.75, about: 'E: place a mannequin. Q: look through them.' },
};
// The Doctor is not dealt like the others: each hunter has this chance to be him, by the number of hunters. At most one a game
export const ODDS = { 2: 0.25, 3: 0.15 }, DOLLS = 3;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), left = (list) => list.filter((p) => !p.out);
export const people = (g) => g.crew.filter((p) => !p.beast);
export const todo = (g) => Math.max(0, NEED - g.boxes.filter((b) => b.done >= 1).length);

// Does this survivor have the mannequin in view? Monsters may look all they like
export const stares = (q, p) => !q.beast && !q.down && !q.out && gap(q, p) < 25 && G.sight(q, p.x, p.z, 0.55); // further away the dark hides it
// foes: 'ai' or 'people'. count: how many monsters
export function newCrowd(rand, crew, you, { foes = 'ai', count = 3 } = {}) {
  M.world.penOpen = M.world.exitOpen = false; M.buildPaths(); const deal = (l) => l.map((v) => [rand(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  const g = { rand, rules, foes, time: 0, power: true, shutter: 0, opening: false, over: null, deaths: 0, events: [], asks: [], read: new Set(), host: true, coop: true, hold: 0, quiet: 0, leave: 0, tapes: [], loot: [], jobs: [], dummies: [], quota: 0, dark: 0, warned: 0, doc: { x: 0, z: 0, yaw: 0, on: false, speed: 0, step: 0 } };
  const starts = deal(M.STARTS), beasts = deal(['copycat', 'squirrel', 'hush']).slice(0, count), lairs = deal(M.LAIRS);
  g.crew = crew.map((p, i) => { const s = starts[i % starts.length], k = i / starts.length | 0; return { ...G.person(p, s.x + k * 0.7, s.z + k * 0.5), yaw: i * 2.4, burn: 0, dazed: 0, rest: 0, catches: 0 }; });
  const hunters = foes === 'people' ? deal(g.crew).slice(0, Math.min(count, g.crew.length - 1)) : []; if (rand() < (ODDS[hunters.length] || 0) * hunters.length) beasts[Math.floor(rand() * hunters.length)] = 'wren';
  g.dolls = Array.from({ length: DOLLS }, () => ({ on: false, x: 0, z: 0, yaw: 0, speed: 0, step: 0, wait: 0, goal: null, path: null, repath: 0 }));
  g.cats = beasts.slice(0, foes === 'people' ? hunters.length : count).map((beast, i) => { const o = lairs[i], p = hunters[i]; if (p) Object.assign(p, { beast, torch: false, inside: -1, x: o.x, z: o.z }); return { beast, who: p ? p.seat : -1, x: o.x, z: o.z, yaw: 0, mode: 'pen', t: 0, path: null, repath: 0, seen: null, blind: 0, gaze: 0, fake: null, step: 0, speed: 0, prey: g.crew[0].seat, lit: 0, burn: 0, nerve: 1.3 }; });
  g.cat = g.cats[0]; g.you = G.who(g, you);
  g.boxes = deal(M.BOXES).map((b) => ({ ...b, done: 0 })); const spots = deal(M.SPOTS); g.cells = spots.slice(0, 22).map(([x, z, y]) => ({ x, z, y, turn: Math.round(rand() * 360), got: false }));
  return g;
}

// ---------- on every computer: what the players who are monsters can do and suffer ----------
function tick(g, dt, input) {
  const y = g.you; if (input) y.work = !!input.use && target(g)?.kind === 'work';
  if (y.lost) { Object.assign(y, { torch: false, work: false, crouch: false, loud: false, hide: null, fake: null }); y.stuck = g.crew.some((q) => stares(q, y)) ? 0.25 : Math.max(0, (y.stuck || 0) - dt); if (!y.stuck || y.face === undefined) y.face = y.yaw; } // face: the body stays as it was, only the eyes turn
  if (y.beast) witness(g, y);
  for (const c of g.cats) {
    const p = c.who >= 0 && G.who(g, c.who); if (!p) continue; p.rest = Math.max(0, p.rest - dt); p.dazed = Math.max(0, p.dazed - dt);
    const moved = gap(p, c); if (dt > 0) c.speed += ((moved < 2 ? moved / dt : 0) - c.speed) * Math.min(1, dt * 10); c.step += moved < 2 ? moved : 0;
    if (p.beast === 'wren') { // inside a mannequin he is that mannequin
      if (p.inside >= 0 && !g.dolls[p.inside].on) p.inside = -1; if (p.inside !== (c.inside ?? -1)) { c.inside = p.inside; if (p.inside >= 0) p.rest = Math.max(p.rest, 1.5); }
      if (p.inside >= 0) Object.assign(g.dolls[p.inside], { x: p.x, z: p.z, yaw: p.yaw + Math.PI, goal: null, path: null }); if (p === y && y.cams && !free(g).includes(y.cam)) y.cams = false;
    }
    Object.assign(c, { x: p.x, z: p.z, yaw: p.yaw + Math.PI, fake: p.fake || null, mode: g.time < HEAD_START ? 'pen' : p.dazed ? 'cower' : c.speed > 3.4 ? 'chase' : 'roam' });
    if (p.beast === 'squirrel' && p.dazed && p === y) { G.turnTo(y, y.away ?? y.yaw, 7 * dt); y.pitch *= Math.max(0, 1 - 5 * dt); }
    if (p.beast !== 'squirrel' || p.dazed) continue;
    const by = G.active(g).find((q) => q.torch && !q.hide && gap(q, p) < 9 * G.glow(q) && G.sight(q, p.x, p.z, 0.93)); p.burn = by ? p.burn + dt * G.glow(by) : Math.max(0, p.burn - dt * 0.6);
    if (p.burn > 1.3) { p.burn = 0; p.dazed = 3; p.away = Math.atan2(by.x - p.x, by.z - p.z); if (g.host) g.events.push({ type: 'cower', cat: g.cats.indexOf(c) }); }
  }
}
// A hunter may only open a cabinet somebody was seen getting into. Each hunter's own computer decides: it knows what was on that screen
function witness(g, y) {
  const d = y.cams && g.dolls[y.cam], eye = d ? { x: d.x, z: d.z, yaw: y.yaw } : y; y.saw ||= new Set();
  for (const p of g.crew) { if (p.hide && p.hide !== p.was && !p.beast && gap(eye, { x: p.hide.outX, z: p.hide.outZ }) < (y.beast === 'hush' ? 7 : 25) && G.sight(eye, p.hide.outX, p.hide.outZ, 0.6)) y.saw.add(p.hide); p.was = p.hide; }
}
// How fast a monster or a mannequin walks and runs right now
const pace = (g, p) => { if (p.lost) return p.stuck ? [0, 0] : [2.4, 3.6]; if (p.inside >= 0) return p.rest > 1.2 ? [0.7, 0.7] : [2.4, 2.4]; const b = BEASTS[p.beast], k = g.time < HEAD_START || p.fake ? 0 : p.dazed || p.rest > 1.2 ? 0.3 : p.burn > 0.3 ? 0.6 : 1; return [b.walk * k, b.run * k]; };

// The mannequins the Doctor could go to
export const free = (g) => g.dolls.map((_, i) => i).filter((i) => g.dolls[i].on && G.who(g, g.cats.find((c) => c.beast === 'wren')?.who)?.inside !== i);

// What pressing E would do
function target(g) {
  const y = g.you; if (y.down || y.out) return null; if (y.hide) return { kind: 'unhide', label: 'Get out' };
  const list = [], add = (o, kind, label, i, reach = G.REACH, edge = 0.72) => { const d = gap(o, y) || 1e-6, facing = (-Math.sin(y.yaw) * (o.x - y.x) - Math.cos(y.yaw) * (o.z - y.z)) / d; if (d < reach && (facing > edge || d < 0.5) && M.reach(y.x, y.z, o)) list.push({ kind, label, i, hide: kind === 'hide' ? o : undefined, note: i, score: d - facing * 2 }); };
  if (y.beast) {
    if (y.cams) return { kind: 'possess', label: 'Possess' }; if (g.time < HEAD_START || y.dazed || y.rest) return null; if (y.fake) return { kind: 'pretend', label: 'Drop disguise' };
    for (const p of G.active(g)) if (!p.hide && !p.safe && M.sees(y.x, y.z, p.x, p.z)) add(p, 'grab', `Grab ${p.name}`, p.seat, 2, 0.4); if (!list.length) M.HIDES.forEach((h, i) => { if (y.saw?.has(h)) add({ x: h.x, z: h.z }, 'open', 'Open cabinet', i, 2.1); });
    if (!list.length && y.beast === 'copycat') return { kind: 'pretend', label: 'Disguise' };
    if (!list.length && y.beast === 'wren') { const n = g.dolls.filter((d) => d.on).length; if (y.inside >= 0) return { kind: 'out', label: 'Step out' }; if (n < DOLLS) return { kind: 'place', label: `Place mannequin ${n + 1}/${DOLLS}` }; }
  } else {
    g.boxes.forEach((b, i) => { if (b.done < 1 && todo(g)) add(b, 'work', `Hold to activate breaker, ${Math.floor(b.done * 20) * 5}%`, i, 2.1); });
    g.cells.forEach((o, i) => { if (!o.got) add(o, y.battery < 0.9 ? 'cell' : 'nope', y.battery < 0.9 ? 'Take the batteries out of the old torch' : 'An old torch. Its batteries still work', i); });
    M.NOTES.forEach((n, i) => add(n, 'note', 'Read', i)); for (const h of M.HIDES) if (!g.crew.some((p) => p.hide === h)) add(h, 'hide', 'Hide inside', undefined, 2.1);
  }
  return list.sort((a, b) => a.score - b.score)[0] || null;
}
// True when it was something only this game knows
function use(g, t) {
  const y = g.you; if (t.kind === 'work') return true;
  if (t.kind === 'pretend') { y.fake = y.fake ? null : M.FAKES[Math.floor(Math.random() * M.FAKES.length)]; return true; }
  if (t.kind === 'possess') { const d = g.dolls[y.cam]; Object.assign(y, { cams: false, inside: y.cam, x: d.x, z: d.z }); return true; }
  if (t.kind === 'out') { const i = y.inside; stepOut(g, y); if (!g.host) g.asks.push(['out', i]); return true; }
  if (!['grab', 'open', 'place'].includes(t.kind)) return false;
  if (t.kind === 'open') y.saw.delete(M.HIDES[t.i]); y.rest = 1.2; if (g.host) act(g, y, t.kind, t.i); else g.asks.push([t.kind, t.i ?? 0]); return true;
}
// He leaves the mannequin and it is used up
export function stepOut(g, p) { if (p.inside >= 0) g.dolls[p.inside].on = false; p.inside = -1; }

// ---------- the host's computer ----------
function act(g, p, kind, i) {
  if (!p.beast) return; if (kind === 'out') { if (p.beast === 'wren' && g.dolls[i]) { g.dolls[i].on = false; p.inside = -1; } return; }
  if (p.dazed || p.rest > 1.3 || p.fake || g.time < HEAD_START) return; // 1.2 is its own swing, longer is the rest after a catch
  if (kind === 'place') {
    const d = p.beast === 'wren' && !(p.inside >= 0) && g.dolls.find((q) => !q.on); if (!d) return; const a = { x: p.x - Math.sin(p.yaw) * 0.9, z: p.z - Math.cos(p.yaw) * 0.9 }; if (!M.sees(p.x, p.z, a.x, a.z)) Object.assign(a, { x: p.x, z: p.z }); M.collide(a, 0.34);
    Object.assign(d, { on: true, ...a, yaw: p.yaw + Math.PI, wait: 1, goal: null, path: null }); p.rest = 1.2; return;
  }
  const v = kind === 'grab' ? G.who(g, i) : kind === 'open' && M.HIDES[i] && Math.hypot(M.HIDES[i].x - p.x, M.HIDES[i].z - p.z) < 3 && g.crew.find((q) => q.hide === M.HIDES[i]);
  if (kind === 'open') g.events.push({ type: 'opened', x: p.x, z: p.z });
  if (!v || v.beast || v.down || v.out || v.safe || (kind === 'grab' && (v.hide || gap(v, p) > 2.8 || !M.sees(p.x, p.z, v.x, v.z)))) return; // a little further than its own screen allows: messages take time
  p.rest = 4; spent(p); stepOut(g, p); p.catches++; g.deaths++; g.events.push({ type: 'dead', how: 'caught', who: v.seat, beast: p.beast, by: p.seat }); v.down = G.DOWN_TIME; fallen(g, v); v.hide = null;
}
// After a catch there is no breath left to run with
export const spent = (p) => Object.assign(p, { breath: 0, tired: true });
function fallen(g, p) { if (p.hide) { p.x = p.hide.outX; p.z = p.hide.outZ; } if (p.lives + 1 >= LIVES) Object.assign(p, { down: 0, out: true, lost: true, hide: null }); }

// Where somebody comes back: anywhere in town, well away from every hunter and every mannequin the Doctor could step into, and out of their sight
export function comeback(g) {
  const foes = [...g.cats, ...g.dolls.filter((d) => d.on)], near = (o) => Math.min(...foes.map((c) => gap(c, o))); let best = null, bd = -1;
  for (let i = 0; i < 300; i++) {
    const o = { x: Math.floor(g.rand() * M.W) + 0.5, z: Math.floor(g.rand() * M.H) + 0.5 }, d = near(o); if (!M.walkable(o.x, o.z) || M.roomAt(o.x, o.z) === 'bay' || d <= bd && d < 30 || foes.some((c) => M.sees(c.x, c.z, o.x, o.z)) || !M.path(o.x, o.z, M.START.x, M.START.z)) continue;
    if (d >= 30) return o; best = o; bd = d;
  }
  return best || M.STARTS[0];
}
function run(g, dt) {
  if (g.hold > 0) { g.quiet = g.crew.some((p) => p.film) ? 0 : g.quiet + dt; g.hold = g.quiet > 1 ? 0 : g.hold - dt; return; } // somebody is still watching the opening
  const before = g.time; g.time += dt;
  if (before < HEAD_START && g.time >= HEAD_START) { for (const c of g.cats) if (c.who < 0) Object.assign(c, { mode: 'roam', t: 0 }); g.events.push({ type: 'loose' }); }
  g.cats.forEach((c, i) => { if (c.who >= 0) return; const n = g.events.length; G.moveBeast(g, c, dt); for (const e of g.events.slice(n)) e.cat = i; });
  for (const [i, d] of g.dolls.entries()) { // the Doctor's mannequins walk about, and do not care who looks: that is how to tell them from the others
    if (!d.on || g.cats.some((c) => c.who >= 0 && c.inside === i)) continue; if ((d.wait -= dt) > 0) continue;
    if (!d.goal) { d.goal = G.around(g, d, 14); d.path = null; } if (G.follow(d, dt, 2.2, d.goal.x, d.goal.z)) { d.goal = null; d.wait = 1 + g.rand() * 3; }
  }
  for (const b of g.boxes) {
    if (b.done >= 1 || !todo(g)) continue; const n = G.active(g).filter((p) => p.work && !p.hide && gap(p, b) < 2.7 && M.reach(p.x, p.z, b)).length; if (!n) continue;
    b.done += dt * Math.min(3, n) ** 0.7 / WORK; if (b.done > 0.99) b.done = 1; else continue; // the others get it rounded to 0.01: what looks finished to them has to be finished here, or they let go too early
    g.events.push({ type: 'box', name: b.name, left: todo(g) }); if (!todo(g)) { g.opening = true; g.events.push({ type: 'opening' }); }
  }
  if (g.opening && g.shutter < 1) { g.shutter = Math.min(1, g.shutter + dt / G.SHUTTER_TIME); if (g.shutter === 1) { M.world.exitOpen = true; g.leave = GATE; g.events.push({ type: 'open' }); } }
  for (const p of people(g)) {
    p.safe = Math.max(0, p.safe - dt); if (!p.down && !p.out && p.z < 1.2) { p.out = true; g.events.push({ type: 'left', who: p.seat }); }
    if (p.down && (p.down -= dt) <= 0) { const s = comeback(g); Object.assign(p, { down: 0, safe: 6, x: s.x, z: s.z, pitch: 0, breath: 1, tired: false, hide: null, slow: 0, net: null, lives: p.lives + 1 }); g.events.push({ type: 'up', who: p.seat, x: s.x, z: s.z }); }
  }
  if (g.leave) g.leave = Math.max(0.001, g.leave - dt);
  if (!left(people(g)).length || g.leave === 0.001 || g.time > ROUND) { for (const p of left(people(g))) p.out = p.lost = true; g.over = 'out'; g.events.push({ type: 'out' }); }
}
// Somebody closed the game. If it was a monster, the computer takes it over
function gone(g, p) { const c = g.cats.find((q) => q.who === p.seat); if (c) Object.assign(c, { who: -1, inside: -1, mode: 'roam', t: 0, path: null, goal: null, fake: null, prey: g.crew[0].seat }); for (const q of g.cats) if (q.prey === p.seat) q.knows = false; g.events.push({ type: 'gone', name: p.name }); }

const world = (g) => ({ boxes: g.boxes.map((b) => b.done), lost: g.crew.map((p) => !!p.lost), catches: g.crew.map((p) => p.catches) });
function setWorld(g, w, seats) { g.boxes.forEach((b, i) => { b.done = +w.boxes[i] || 0; }); for (const p of g.crew) { const i = seats.indexOf(p.seat); p.lost = !!w.lost[i]; p.catches = +w.catches[i] || 0; } }

function objective(g) {
  const y = g.you, n = left(people(g)).length; if (g.over) return '';
  if (y.beast) return g.time < HEAD_START ? 'Get ready. Survivors are hiding' : g.opening ? `Defend the exit on Mill Lane. Survivors left: ${n}` : `Eliminate all survivors. ${n} left`;
  if (y.lost) return 'Mannequin: move while no survivor is watching';
  const far = Math.round(Math.hypot(M.EXIT.x - y.x, M.EXIT.z - y.z));
  return g.shutter === 1 ? `ESCAPE! Run to the exit, ${far} m` : g.opening ? `Get to the exit on Mill Lane, ${far} m. It opens in ${Math.ceil((1 - g.shutter) * G.SHUTTER_TIME)}` : g.time < HEAD_START ? 'Get ready. Find a breaker' : `Activate breakers ${NEED - todo(g)}/${NEED}`;
}
export const result = (g) => ({ free: people(g).filter((p) => p.out && !p.lost), lost: people(g).filter((p) => p.lost), hunters: g.cats.map((c) => ({ name: c.who < 0 ? 'AI' : G.who(g, c.who)?.name, beast: BEASTS[c.beast].name, catches: G.who(g, c.who)?.catches })) });
export const rules = { tick, pace, target, use, act, fallen, run, gone, world, setWorld, objective };
