// The big game in Little Wrenfield: up to 30 people. Either the computer plays the monsters, or two or three of the players do.
// Switch on enough of the breakers, and both exits open. Caught three times, and you are a mannequin: you walk while no survivor looks. game.js does the walking, hiding and the
// computer's monsters; this file is only what is different. Like there, the host's computer decides and the others ask.
import * as M from './map.js';
import * as G from './game.js';
import * as Arms from './arms.js';

export const MOST = 30, LIVES = 3, HEAD_START = 20, ROUND = 900, GATE = 90, WORK = 16; // seconds: the monsters wait, the whole game, the open gate, one breaker for one person
// How many breakers, by how many play
export const needed = (n) => (n <= 5 ? 4 : n <= 10 ? 8 : n <= 15 ? 10 : n <= 25 ? 13 : 15);
const CAMP = 10, NEAR = 13; // a hunter may stay this many seconds this close to an open exit
export const MODES = { job: 'Co-op (1-5)', ai: 'Lockdown: Survival (1-30)', people: 'Lockdown: Versus (2-30)' };
// cool: seconds after a catch before it can attack again
export const BEASTS = {
  copycat: { name: 'Copycat', walk: 2.3, run: 4, cool: 6, eye: 2.05, about: 'E: disguise as furniture.' },
  squirrel: { name: 'Conker', walk: 3, run: 5.3, cool: 9, eye: 1.25, about: 'Fastest hunter. Torchlight stuns you and turns you away.' },
  hush: { name: 'Hush', walk: 2.6, run: 4.5, cool: 7, eye: 1.7, about: 'Near blind. Noise shows through walls, survivors and hunters alike.' },
  wren: { name: 'The Doctor', walk: 2.3, run: 4.2, cool: 8, eye: 1.75, about: 'E: place a mannequin. Q: look through them.' },
};
// The Doctor is not dealt like the others: each hunter has this chance to be him, by the number of hunters. At most one a game
export const ODDS = { 2: 0.25, 3: 0.15 }, DOLLS = 3;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), left = (list) => list.filter((p) => !p.out);
export const people = (g) => g.crew.filter((p) => !p.beast);
export const todo = (g) => Math.max(0, g.need - g.boxes.filter((b) => b.done >= 1).length);

// Does this survivor have the mannequin in view? Monsters may look all they like
export const stares = (q, p) => !q.beast && !q.down && !q.out && gap(q, p) < 25 && G.sight(q, p.x, p.z, 0.55); // further away the dark hides it
// foes: 'ai' or 'people'. count: how many monsters
export function newCrowd(rand, crew, you, { foes = 'ai', count = 3 } = {}) {
  M.world.penOpen = M.world.exitOpen = false; M.buildPaths(); const deal = (l) => l.map((v) => [rand(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  const g = { rand, rules, foes, time: 0, power: true, shutter: 0, opening: false, over: null, deaths: 0, events: [], asks: [], read: new Set(), host: true, coop: true, hold: 0, quiet: 0, leave: 0, need: needed(crew.length), tapes: [], loot: [], jobs: [], dummies: [], quota: 0, dark: 0, warned: 0, doc: { x: 0, z: 0, yaw: 0, on: false, speed: 0, step: 0 } };
  const starts = deal(M.STARTS), beasts = deal(['copycat', 'squirrel', 'hush']).slice(0, count), lairs = deal(M.LAIRS);
  g.crew = crew.map((p, i) => { const s = starts[i % starts.length], k = i / starts.length | 0; return { ...G.person(p, s.x + k * 0.7, s.z + k * 0.5), yaw: i * 2.4, burn: 0, dazed: 0, rest: 0, catches: 0 }; });
  const hunters = foes === 'people' ? deal(g.crew).slice(0, Math.min(count, g.crew.length - 1)) : []; if (rand() < (ODDS[hunters.length] || 0) * hunters.length) beasts[Math.floor(rand() * hunters.length)] = 'wren';
  g.dolls = Array.from({ length: DOLLS }, () => ({ on: false, x: 0, z: 0, yaw: 0, speed: 0, step: 0, wait: 0, goal: null, path: null, repath: 0 }));
  g.cats = beasts.slice(0, foes === 'people' ? hunters.length : count).map((beast, i) => { const o = lairs[i], p = hunters[i]; if (p) Object.assign(p, { beast, torch: false, inside: -1, x: o.x, z: o.z }); return { beast, who: p ? p.seat : -1, x: o.x, z: o.z, yaw: 0, mode: 'pen', t: 0, path: null, repath: 0, seen: null, blind: 0, gaze: 0, fake: null, step: 0, speed: 0, prey: g.crew[0].seat, lit: 0, burn: 0, nerve: 1.3 }; });
  g.cat = g.cats[0]; g.you = G.who(g, you);
  g.boxes = deal(M.BOXES).map((b) => ({ ...b, done: 0 })); const spots = deal(M.SPOTS); g.cells = spots.slice(0, 22).map(([x, z, y]) => ({ x, z, y, turn: Math.round(rand() * 360), got: false })); Arms.lay(g, spots.slice(22));
  return g;
}

// ---------- on every computer: what the players who are monsters can do and suffer ----------
function tick(g, dt, input) {
  const y = g.you, t = input && target(g); y.zap = Math.max(0, (y.zap || 0) - dt); if (input) y.work = !!input.use && t?.kind === 'work' && !y.zap; skill(g, y, dt, t?.i);
  for (const p of g.crew) { p.held = Math.max(0, (p.held || 0) - dt); p.limp = Math.max(0, (p.limp || 0) - dt); p.cool = Math.max(0, (p.cool || 0) - dt); } if (!g.host) for (const c of g.cats) c.stun = Math.max(0, (c.stun || 0) - dt);
  if (y.lost) { Object.assign(y, { torch: false, work: false, crouch: false, loud: false, hide: null, fake: null }); y.stuck = g.crew.some((q) => stares(q, y)) ? 0.25 : Math.max(0, (y.stuck || 0) - dt); if (!y.stuck || y.face === undefined) y.face = y.yaw; } // face: the body stays as it was, only the eyes turn
  if (y.beast) witness(g, y);
  for (const c of g.cats) {
    const p = c.who >= 0 && G.who(g, c.who), o = p || c; // camping at an open exit: too long, and no more catching until away from it for a while
    o.camp = Math.max(0, Math.min(CAMP, (o.camp || 0) + (g.shutter === 1 && M.EXITS.some((e) => gap(e, o) < NEAR) ? dt : -2 * dt))); if (o.camp >= CAMP) { if (!o.barred && !p) Object.assign(c, { mode: 'roam', t: 0, path: null, goal: { ...M.START }, grace: 8 }); o.barred = true; } else if (!o.camp) o.barred = false; if (!p) continue; p.rest = Math.max(0, p.rest - dt); p.reload = Math.max(0, (p.reload || 0) - dt); p.dazed = Math.max(0, p.dazed - dt);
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

// ---------- the breaker game: now and then a needle runs along a bar, and Space has to stop it in the marked part ----------
const RUN = 1.25, ZONE = 0.17; // seconds for the whole bar, and how wide the mark is
function skill(g, y, dt, i) {
  if (!y.skill) { if (!y.work) return; y.wait = (y.wait ?? 2.5) - dt; if (y.wait <= 0) { y.skill = { t: 0, at: 0.35 + Math.random() * 0.45, w: ZONE, i }; g.events.push({ type: 'skill' }); } return; }
  y.skill.t += dt / RUN; if (!y.work || y.skill.t > 1) stop(g, false);
}
// Space was pressed, or it was too late
export function stop(g, pressed = true) {
  const y = g.you, k = y.skill; if (!k) return; const good = pressed && k.t > k.at - 0.02 && k.t < k.at + k.w + 0.02; Object.assign(y, { skill: null, wait: 2.5 + Math.random() * 2.5 }); if (!good) { y.zap = 1; y.work = false; }
  g.events.push({ type: 'skill', good }); if (g.host) act(g, y, good ? 'good' : 'bad', k.i); else g.asks.push([good ? 'good' : 'bad', k.i]);
}
export function fire(g) { const y = g.you; if (y.beast || y.down || y.out || y.hide || y.work || y.cool > 0 || !Arms.armed(g, y)) return false; if (g.host) Arms.fire(g, y); else { y.cool = 0.8; g.asks.push(['fire', 0]); } return true; }
export const { armed, apply, ARMS } = Arms;

// The mannequins the Doctor could go to
export const free = (g) => g.dolls.map((_, i) => i).filter((i) => g.dolls[i].on && G.who(g, g.cats.find((c) => c.beast === 'wren')?.who)?.inside !== i);

// What pressing E would do
function target(g) {
  const y = g.you; if (y.down || y.out) return null; if (y.hide) return { kind: 'unhide', label: 'Get out' };
  const list = [], add = (o, kind, label, i, reach = G.REACH, edge = 0.72) => { const d = gap(o, y) || 1e-6, facing = (-Math.sin(y.yaw) * (o.x - y.x) - Math.cos(y.yaw) * (o.z - y.z)) / d; if (d < reach && (facing > edge || d < 0.5) && M.reach(y.x, y.z, o)) list.push({ kind, label, i, hide: kind === 'hide' ? o : undefined, note: i, score: d - facing * 2 }); };
  if (y.beast) {
    if (y.cams) return { kind: 'possess', label: 'Possess' }; if (g.time < HEAD_START || y.dazed || y.rest) return null; if (y.fake) return { kind: 'pretend', label: 'Drop disguise' };
    if (!y.barred && !y.reload) for (const p of G.active(g)) if (!p.hide && !p.safe && M.sees(y.x, y.z, p.x, p.z)) add(p, 'grab', `Grab ${p.name}`, p.seat, 2, 0.4); if (!list.length) if (y.charge && !g.opening) g.boxes.forEach((b, i) => { if (b.done >= 1) add(b, 'sabotage', 'Sabotage breaker', i, 2.1); }); if (!list.length && !y.barred && !y.reload) M.HIDES.forEach((h, i) => { if (y.saw?.has(h)) add({ x: h.x, z: h.z }, 'open', 'Open cabinet', i, 2.1); });
    if (!list.length && y.beast === 'copycat') return { kind: 'pretend', label: 'Disguise' };
    if (!list.length && y.beast === 'wren') { const n = g.dolls.filter((d) => d.on).length; if (y.inside >= 0) return { kind: 'out', label: 'Step out' }; if (n < DOLLS) return { kind: 'place', label: `Place mannequin ${n + 1}/${DOLLS}` }; }
  } else {
    g.boxes.forEach((b, i) => { if (b.done < 1 && todo(g)) add(b, 'work', `Hold to activate breaker, ${Math.floor(b.done * 20) * 5}%`, i, 2.1); });
    g.arms.forEach((a, i) => { if (a.by < 0) add(a, 'arm', `Take ${Arms.ARMS[a.kind].name.toLowerCase()}, ${a.uses} uses`, i); });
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
  if (t.kind === 'arm') { if (g.host) act(g, y, 'arm', t.i); else g.asks.push(['arm', t.i]); return true; }
  if (!['grab', 'open', 'place', 'sabotage'].includes(t.kind)) return false;
  if (t.kind === 'open') y.saw.delete(M.HIDES[t.i]); y.rest = 1.2; if (g.host) act(g, y, t.kind, t.i); else g.asks.push([t.kind, t.i ?? 0]); return true;
}
// He leaves the mannequin and it is used up
export function stepOut(g, p) { if (p.inside >= 0) g.dolls[p.inside].on = false; p.inside = -1; }

// ---------- the host's computer ----------
function act(g, p, kind, i) {
  if (!p.beast) {
    const b = g.boxes[i]; if (kind === 'arm') Arms.take(g, p, i); else if (kind === 'fire') Arms.fire(g, p); else if (['good', 'bad'].includes(kind) && b && b.done < 1 && todo(g) && gap(p, b) < 3.2) { if (kind === 'good') charge(g, b, 0.07); else { b.done = Math.max(0, b.done - 0.1); g.events.push({ type: 'spark', x: b.x, z: b.z }); G.alarm(g, b.x, b.z, 30); } }
    return;
  }
  if (kind === 'out') { if (p.beast === 'wren' && g.dolls[i]) { g.dolls[i].on = false; p.inside = -1; } return; }
  if (p.dazed || p.rest > 1.3 || p.fake || g.time < HEAD_START) return; // 1.2 is its own swing, longer is the rest after a catch
  if (kind === 'place') {
    const d = p.beast === 'wren' && !(p.inside >= 0) && g.dolls.find((q) => !q.on); if (!d) return; const a = { x: p.x - Math.sin(p.yaw) * 0.9, z: p.z - Math.cos(p.yaw) * 0.9 }; if (!M.sees(p.x, p.z, a.x, a.z)) Object.assign(a, { x: p.x, z: p.z }); M.collide(a, 0.34);
    Object.assign(d, { on: true, ...a, yaw: p.yaw + Math.PI, wait: 1, goal: null, path: null }); p.rest = 1.2; return;
  }
  if (kind === 'sabotage') { const b = g.boxes[i]; if (p.charge && b && gap(p, b) < 3.2) sabotage(g, b, p); return; } if (p.barred || p.reload > 0.3) return;
  const v = kind === 'grab' ? G.who(g, i) : kind === 'open' && M.HIDES[i] && Math.hypot(M.HIDES[i].x - p.x, M.HIDES[i].z - p.z) < 3 && g.crew.find((q) => q.hide === M.HIDES[i]);
  if (kind === 'open') g.events.push({ type: 'opened', x: p.x, z: p.z });
  if (!v || v.beast || v.down || v.out || v.safe || (kind === 'grab' && (v.hide || gap(v, p) > 2.8 || !M.sees(p.x, p.z, v.x, v.z)))) return; // a little further than its own screen allows: messages take time
  p.rest = 4; spent(p); stepOut(g, p); p.charge = 1; p.catches++; g.deaths++; g.events.push({ type: 'dead', how: 'caught', who: v.seat, beast: p.beast, by: p.seat }); v.down = G.DOWN_TIME; fallen(g, v); v.hide = null;
}
// After a catch there is no breath left to run with
export const spent = (p) => Object.assign(p, { breath: 0, tired: true, reload: BEASTS[p.beast].cool });
// Each catch is worth one breaker. Not any more once the exits are opening
function sabotage(g, b, by) { if (b.done < 1 || g.opening) return; b.done = 0; by.charge = 0; g.events.push({ type: 'sabotage', who: by.seat ?? -1, name: b.name, x: b.x, z: b.z }); }
function charge(g, b, much) {
  b.done += much; if (b.done > 0.99) b.done = 1; else return; // the others get it rounded to 0.01: what looks finished to them has to be finished here, or they let go too early
  g.events.push({ type: 'box', name: b.name, left: todo(g) }); if (!todo(g)) { g.opening = true; g.events.push({ type: 'opening' }); }
}
function fallen(g, p) { Arms.letGo(g, p); if (p.hide) { p.x = p.hide.outX; p.z = p.hide.outZ; } if (p.lives + 1 >= LIVES) Object.assign(p, { down: 0, out: true, lost: true, hide: null }); }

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
  Arms.spring(g, dt);
  g.cats.forEach((c, i) => {
    if (c.who >= 0) return; if (c.stun > 0) { c.stun -= dt; Object.assign(c, c.stun > 0 ? { mode: 'cower', speed: 0 } : { mode: 'roam', t: 0, path: null, goal: null, grace: 2 }); return; }
    if (c.charge && c.mode === 'roam' && !g.opening) { const b = g.boxes.filter((q) => q.done >= 1).sort((a, d) => gap(a, c) - gap(d, c))[0]; if (b && gap(b, c) < 1.9) sabotage(g, b, c); else if (b) c.goal = { x: b.x, z: b.z }; }
    const n = g.events.length; G.moveBeast(g, c, dt); for (const e of g.events.slice(n)) e.cat = i; });
  for (const [i, d] of g.dolls.entries()) { // the Doctor's mannequins walk about, and do not care who looks: that is how to tell them from the others
    if (!d.on || g.cats.some((c) => c.who >= 0 && c.inside === i)) continue; if ((d.wait -= dt) > 0) continue;
    if (!d.goal) { d.goal = G.around(g, d, 14); d.path = null; } if (G.follow(d, dt, 2.2, d.goal.x, d.goal.z)) { d.goal = null; d.wait = 1 + g.rand() * 3; }
  }
  for (const b of g.boxes) {
    if (b.done >= 1 || !todo(g)) continue; const n = G.active(g).filter((p) => p.work && !p.hide && gap(p, b) < 2.7 && M.reach(p.x, p.z, b)).length; if (!n) continue;
    charge(g, b, dt * Math.min(3, n) ** 0.7 / WORK);
  }
  if (g.opening && g.shutter < 1) { g.shutter = Math.min(1, g.shutter + dt / G.SHUTTER_TIME); if (g.shutter === 1) { M.world.exitOpen = true; g.leave = GATE; g.events.push({ type: 'open' }); } }
  for (const p of people(g)) {
    p.safe = Math.max(0, p.safe - dt); if (!p.down && !p.out && M.EXITS.some((e) => (e.south ? p.z > e.z + 0.8 : p.z < e.z - 0.8))) { Arms.letGo(g, p); const a = g.arms.find((q) => q.z < 2 || q.z > M.H - 2); if (a) Object.assign(a, { x: M.START.x, z: M.START.z }); p.out = true; g.events.push({ type: 'left', who: p.seat }); }
    if (p.down && (p.down -= dt) <= 0) { const s = comeback(g); Object.assign(p, { down: 0, safe: 6, x: s.x, z: s.z, pitch: 0, breath: 1, tired: false, hide: null, slow: 0, net: null, lives: p.lives + 1 }); g.events.push({ type: 'up', who: p.seat, x: s.x, z: s.z }); }
  }
  if (g.leave) g.leave = Math.max(0.001, g.leave - dt);
  if (!left(people(g)).length || g.leave === 0.001 || g.time > ROUND) { for (const p of left(people(g))) p.out = p.lost = true; g.over = 'out'; g.events.push({ type: 'out' }); }
}
// Somebody closed the game. If it was a monster, the computer takes it over
function gone(g, p) { Arms.letGo(g, p); const c = g.cats.find((q) => q.who === p.seat); if (c) Object.assign(c, { who: -1, inside: -1, mode: 'roam', t: 0, path: null, goal: null, fake: null, charge: p.charge, prey: g.crew[0].seat }); for (const q of g.cats) if (q.prey === p.seat) q.knows = false; g.events.push({ type: 'gone', name: p.name }); }

const world = (g) => ({ boxes: g.boxes.map((b) => b.done), lost: g.crew.map((p) => !!p.lost), catches: g.crew.map((p) => p.catches), charge: g.crew.map((p) => p.charge || 0), ...Arms.world(g) });
function setWorld(g, w, seats) { g.boxes.forEach((b, i) => { b.done = +w.boxes[i] || 0; }); for (const p of g.crew) { const i = seats.indexOf(p.seat); p.lost = !!w.lost[i]; p.catches = +w.catches[i] || 0; p.charge = +w.charge[i] || 0; } Arms.setWorld(g, w); }

function objective(g) {
  const y = g.you, n = left(people(g)).length; if (g.over) return '';
  if (y.beast) return g.time < HEAD_START ? 'Get ready. Survivors are hiding' : g.opening ? `Both exits are open. Stop them, do not camp. Survivors left: ${n}` : `Eliminate all survivors. ${n} left`;
  if (y.lost) return 'Mannequin: move while no survivor is watching';
  const [n1, s1] = M.EXITS.map((e) => Math.round(gap(e, y))), both = `North ${n1} m, south ${s1} m`;
  return g.shutter === 1 ? `ESCAPE! ${both}` : g.opening ? `Get to an exit. ${both}. Open in ${Math.ceil((1 - g.shutter) * G.SHUTTER_TIME)}` : g.time < HEAD_START ? 'Get ready. Find a breaker' : `Activate breakers ${g.need - todo(g)}/${g.need}`;
}
export const result = (g) => ({ free: people(g).filter((p) => p.out && !p.lost), lost: people(g).filter((p) => p.lost), hunters: g.cats.map((c) => ({ name: c.who < 0 ? 'AI' : G.who(g, c.who)?.name, beast: BEASTS[c.beast].name, catches: G.who(g, c.who)?.catches })) });
export const rules = { cool: (c) => BEASTS[c.beast].cool, tick, pace, target, use, act, fallen, run, gone, world, setWorld, objective };
