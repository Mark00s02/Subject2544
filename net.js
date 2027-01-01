// Playing together. One player's browser hosts and the others connect straight to it (WebRTC); a public PeerJS server only
// introduces them, using a code. The host runs the rules (game.js). Everyone else walks their own person, tells the host
// where they are, and asks before touching anything. A game starts from one number, so every computer builds the same one.
// shortcut: the host believes where players say they stand, fine among friends; needs a real server for strangers.
import * as M from './map.js';
import * as G from './game.js';
import { MOST, DOLLS, stares } from './crowd.js';

export const SEATS = 5, VERSION = 10;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ID = (c) => 'subject-2544-crew-' + c, num = Number.isFinite, int = (v, n) => Number.isInteger(v) && v >= 0 && v < n, r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || 'Player';
// players: [{ seat, name, id }], the host is seat 0
export const net = { role: null, code: '', seat: 0, players: [], playing: false, peer: null, map: 'works', talk: 'near', mode: 'job', count: 3 }; // mode: 'job', or the big game against 'ai' or 'people', with `count` monsters. talk: 'near' voices come from where people stand, 'all' everybody hears everybody
let conns = [], up = null, hooks = {}, lastSend = 0, heard = 0, ticked = 0;

const loadPeer = () => (window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'node_modules/peerjs/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load the online part of the game.')); document.head.append(s); }));
const explain = (e) => new Error({ 'peer-unavailable': 'Lobby not found. Check the code.', network: 'Cannot reach the matchmaking server. Check your internet connection.', 'browser-incompatible': 'This browser cannot play online. Try Chrome, Edge or Firefox.' }[e?.type] || e?.message || 'The connection failed.');
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (v) => LETTERS[v % LETTERS.length]).join('');
const open = (id) => new Promise((ok, no) => { const p = new window.Peer(id); p.on('open', () => ok(p)); p.on('error', (e) => { if (e.type === 'unavailable-id') { p.destroy(); open(ID(net.code = newCode())).then(ok, no); } else no(explain(e)); }); });
const send = (c, d) => { if (c.open) c.send(d); }, tell = (d) => { for (const c of conns) send(c, d); };
export function leave() { const old = [...conns, up, net.peer]; up = null; conns = []; for (const c of old) c?.destroy ? c.destroy() : c?.close(); // forget them first: closing calls back at once
  Object.assign(net, { role: null, code: '', seat: 0, players: [], playing: false, peer: null }); }

// A computer that crashes or loses its network never says goodbye, so silence counts as leaving. Hidden tabs are slow, so be patient.
// In the crew room even more so: a slow computer can be busy with a new building for a while. And after being busy yourself, start counting afresh.
if (typeof window !== 'undefined') setInterval(() => {
  const now = performance.now(), busy = now - ticked > 5000, limit = net.playing ? 20000 : 60000; ticked = now; if (busy) { heard = now; for (const c of conns) c.heard = now; }
  if (net.role === 'host') { tell({ t: 'hi' }); for (const c of conns) if (now - c.heard > limit) { c.gone(); c.close(); } }
  else if (net.role === 'guest') { if (up?.open) up.send({ t: 'hi' }); if (now - heard > limit) { leave(); hooks.lost(); } }
}, 2000);

// ---------- what travels ----------
export const seats = () => (net.mode === 'job' ? SEATS : MOST);
export const pack = (p) => [r2(p.x), r2(p.z), r2(p.face ?? p.yaw), r2(p.pitch), (p.crouch ? 1 : 0) | (p.torch ? 2 : 0) | (p.cams ? 4 : 0) | (p.film ? 8 : 0) | (p.work ? 16 : 0) | (p.loud ? 32 : 0) | (p.radio ? 64 : 0), p.hide ? M.HIDES.indexOf(p.hide) : -1, p.cam, p.noise, p.lives, r2(p.battery), p.beast === 'wren' ? p.inside : p.fake ? M.FAKES.indexOf(p.fake) : -1]; // the last: what Copycat looks like, or which mannequin the Doctor is in
export function unpack(p, s) {
  if (!Array.isArray(s) || s.length !== 11 || !s.every(num)) return false;
  const [x, z, yaw, pitch, f, hide, cam, noise, , battery, fake] = s;
  p.net = { x: clamp(x, 1, M.W - 1), z: clamp(z, M.world.exitOpen && !p.lost ? -6 : 2, M.H - (M.world.exitOpen && !p.lost ? 0 : 1)), yaw }; if (Math.hypot(p.net.x - p.x, p.net.z - p.z) > 3) Object.assign(p, p.net);
  Object.assign(p, { pitch: clamp(pitch, -1.5, 1.5), crouch: !!(f & 1), torch: !!(f & 2), cams: !!(f & 4), film: !!(f & 8), work: !!(f & 16), loud: !!(f & 32), radio: !!(f & 64), fake: p.beast === 'copycat' && M.FAKES[fake] || null, hide: !p.beast && !p.lost && M.HIDES[hide] || null, cam: int(cam, p.beast ? DOLLS : M.CAMS.length) ? cam : 0, inside: p.beast === 'wren' && int(fake, DOLLS) ? fake : -1, noise: clamp(noise, 0, 10), battery: clamp(battery, 0, 1) });
  return true;
}
// Slide everything that is moved by another computer towards where it was last heard of
export function glide(g, dt) {
  const k = Math.min(1, dt * 14), go = (o) => { if (!o.net) return; const d = Math.atan2(Math.sin(o.net.yaw - o.yaw), Math.cos(o.net.yaw - o.yaw)); o.x += (o.net.x - o.x) * k; o.z += (o.net.z - o.z) * k; o.yaw += d * k; };
  for (const p of g.crew) if (p !== g.you && !(p.lost && stares(g.you, p))) go(p); // a mannequin never moves in front of your eyes, not even the last bit that was still on its way
  if (!g.host) { g.dolls?.forEach(go); for (const c of g.cats || [g.cat]) if (!(c.who >= 0)) go(c); go(g.doc); g.dummies.forEach(go); }
}
export const world = (g) => ({ seats: g.crew.map((p) => p.seat), power: g.power, opening: g.opening, shutter: g.shutter, over: g.over, deaths: g.deaths, tapes: g.tapes.map((t) => t.got), cells: g.cells.map((o) => o.got), loot: g.loot.map((l) => [l.at, r2(l.x), r2(l.z), l.y]), jobs: g.jobs.map((j) => [j.who, j.n, j.done, j.rooms]), out: g.crew.map((p) => p.out), x: g.rules?.world(g) });
export function setWorld(g, w) {
  const pen = M.world.penOpen !== !!w.power; g.crew = g.crew.filter((p) => p === g.you || w.seats.includes(p.seat)); for (const p of g.crew) p.out = !!w.out[w.seats.indexOf(p.seat)];
  Object.assign(g, { power: !!w.power, opening: !!w.opening, shutter: clamp(+w.shutter || 0, 0, 1), over: w.over === 'out' ? 'out' : null, deaths: +w.deaths || 0 }); g.tapes.forEach((t, i) => { t.got = !!w.tapes[i]; }); g.cells.forEach((o, i) => { o.got = !!w.cells[i]; });
  g.loot.forEach((l, i) => { const [at, x, z, y] = w.loot[i]; if ((at === 'here' || at === 'crate' || at === 'cat' || int(at, SEATS)) && [x, z, y].every(num)) Object.assign(l, { tagged: l.tagged || !['here', 'cat'].includes(at), at, x, z, y }); });
  g.jobs.forEach((j, i) => { [j.who, j.n, j.done, j.rooms] = w.jobs[i]; }); M.world.penOpen = g.power; M.world.exitOpen = g.shutter === 1; if (pen) M.buildPaths(); g.rules?.setWorld(g, w.x, w.seats);
}
const c4 = (c) => [r2(c.x), r2(c.z), r2(c.yaw), c.mode, r2(c.speed), r2(c.step), r2(c.gaze), c.fake ? M.FAKES.indexOf(c.fake) : -1, r2(c.t), c.prey, c.who ?? -1];
const place = (o, x, z, yaw) => { if (![x, z, yaw].every(num)) return; o.net = { x, z, yaw }; if (Math.hypot(x - o.x, z - o.z) > 2.5) Object.assign(o, o.net); };
function snapshot(g, d) {
  for (const [seat, s, down] of d.p) { const p = G.who(g, seat); if (!p) continue; p.down = +down || 0; if (p !== g.you) unpack(p, s); }
  (g.cats || [g.cat]).forEach((c, i) => {
    const [x, z, yaw, mode, speed, step, gaze, fake, t, prey, whose] = d.c[i], was = c.fake; c.who = whose; if (whose >= 0) return; // that one is a player
    Object.assign(c, { mode: String(mode), speed: +speed, step: +step, gaze: +gaze, t: +t, prey, fake: M.FAKES[fake] || null }); place(c, x, z, yaw); if (was !== c.fake) Object.assign(c, c.net); // turning into a chair is never a slide
  });
  d.m?.forEach(([on, x, z, yaw], i) => { const o = g.dolls?.[i]; if (!o) return; const was = o.on; o.on = !!on; place(o, x, z, yaw); if (!was && o.on) Object.assign(o, o.net); });
  if (d.b) g.boxes.forEach((b, i) => { b.done = +d.b[i] || 0; });
  if (d.o) { const [x, z, yaw, on, speed, step] = d.o; Object.assign(g.doc, { on: !!on, speed: +speed, step: +step }); place(g.doc, x, z, yaw); }
  d.d?.forEach(([x, z, yaw, moving], i) => { const o = g.dummies[i]; if (o) { place(o, x, z, yaw); o.moving = !!moving; } });
  g.shutter = clamp(+d.k || 0, 0, 1); M.world.exitOpen = g.shutter === 1; g.leave = +d.l || 0; g.time = +d.n || 0;
}

// ---------- the crew room ----------
function shareLobby() { net.players.sort((a, b) => a.seat - b.seat); for (const c of conns) send(c, { t: 'lobby', you: c.seat, players: net.players, playing: net.playing, map: net.map, talk: net.talk, mode: net.mode, count: net.count }); hooks.lobby(); }
// What the host picks for everybody
export function choose(o) { Object.assign(net, o); shareLobby(); }
export async function host(name, h) {
  leave(); hooks = h; await loadPeer(); net.code = newCode(); const peer = net.peer = await open(ID(net.code)); Object.assign(net, { role: 'host', players: [{ seat: 0, name: cleanName(name), id: peer.id }] });
  peer.on('connection', (c) => {
    c.on('data', (d) => { c.heard = performance.now(); try { fromGuest(c, d); } catch (e) { console.warn('Ignored a bad message', e); } });
    c.gone = () => { if (!conns.includes(c)) return; conns = conns.filter((x) => x !== c); net.players = net.players.filter((p) => p.seat !== c.seat); const g = hooks.game(); if (net.playing && g?.coop) G.gone(g, c.seat); shareLobby(); }; c.on('close', c.gone); c.on('error', c.gone);
  });
  peer.on('error', (e) => console.warn('Online:', e.message));
  peer.on('disconnected', () => { if (net.role === 'host') setTimeout(() => peer.disconnected && !peer.destroyed && peer.reconnect(), 2000); }); hooks.ready(peer); shareLobby();
}
function fromGuest(c, d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'join' && c.seat === undefined) {
    const refuse = (why) => { send(c, { t: 'no', why }); setTimeout(() => c.close(), 500); }; if (d.v !== VERSION) return refuse('version'); if (net.playing) return refuse('playing');
    const seat = Array.from({ length: seats() - 1 }, (_, i) => i + 1).find((s) => !net.players.some((p) => p.seat === s)); if (!seat) return refuse('full');
    let name = cleanName(d.name); for (let n = 2; net.players.some((p) => p.name === name); n++) name = `${cleanName(d.name).slice(0, 12)} ${n}`; // two Sams would be confusing
    c.seat = seat; conns.push(c); net.players.push({ seat, name, id: c.peer }); return shareLobby();
  }
  const g = hooks.game(), p = net.playing && g?.coop && c.seat !== undefined && G.who(g, c.seat); if (!p) return;
  if (d.t === 'ready') send(c, { t: 'ev', list: [], w: world(g) });
  else if (d.t === 'me' && !p.down && (!p.out || p.lost) && d.s?.[8] === p.lives) { const was = p.hide; if (unpack(p, d.s) && p.hide && !was) G.hid(g, p); }
  else if (d.t === 'do' && typeof d.k === 'string') { if (p.net) Object.assign(p, p.net); G.act(g, p.seat, d.k, d.i); }
}
export async function join(code, name, h) {
  code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) throw new Error('Lobby codes have 5 characters.'); leave(); hooks = h; await loadPeer(); const peer = net.peer = await open(undefined);
  await new Promise((ok, no) => {
    const c = up = peer.connect(ID(code), { reliable: true, serialization: 'json' }), fail = (e) => { if (up !== c) return; clearTimeout(slow); const inside = net.role; leave(); inside ? hooks.lost() : no(explain(e)); }, slow = setTimeout(() => fail(new Error('No answer. The connection may be blocked by a strict network or firewall.')), 15000);
    peer.on('error', (e) => { if (!net.role) fail(e); }); c.on('error', fail); c.on('open', () => c.send({ t: 'join', v: VERSION, name })); c.on('close', () => fail(new Error('The host closed the lobby.')));
    c.on('data', (d) => {
      if (up !== c) return; heard = performance.now(); if (d?.t === 'no') return fail(new Error({ full: 'Lobby full.', playing: 'Match in progress. Join after this round.' }[d.why] || 'Version mismatch. Reload the page on both computers.'));
      if (d?.t === 'lobby' && !net.role) { clearTimeout(slow); net.role = 'guest'; net.code = code; hooks.ready(peer); ok(); } try { fromHost(d); } catch (e) { console.warn('Ignored a bad message', e); }
    });
  });
}
function fromHost(d) {
  if (d?.t === 'lobby' && Array.isArray(d.players)) { Object.assign(net, { seat: d.you, playing: !!d.playing, map: Object.hasOwn(M.MAPS, d.map) ? d.map : 'works', talk: d.talk === 'all' ? 'all' : 'near', mode: ['ai', 'people'].includes(d.mode) ? d.mode : 'job', count: d.count === 2 ? 2 : 3, players: d.players.filter((p) => int(p?.seat, MOST)).map((p) => ({ seat: p.seat, name: cleanName(p.name), id: String(p.id) })) }); hooks.lobby(); }
  else if (d?.t === 'start' && num(d.seed)) hooks.start(d.seed);
  const g = hooks.game(); if (!g?.coop || g.host) return;
  if (d?.t === 's') snapshot(g, d); else if (d?.t === 'ev' && Array.isArray(d.list)) { setWorld(g, d.w); g.events.push(...d.list.filter((e) => typeof e?.type === 'string')); }
}
export function start() { const seed = crypto.getRandomValues(new Uint32Array(1))[0]; net.playing = true; shareLobby(); tell({ t: 'start', seed }); hooks.start(seed); }
// A guest has built the building and wants to know what already happened
export const ready = () => { if (up?.open) up.send({ t: 'ready' }); };
export function over() { if (net.role === 'host' && net.playing) { net.playing = false; shareLobby(); } }

// ---------- while playing ----------
const PRIVATE = new Set(['step', 'tired', 'door', 'note', 'camsOn', 'camsOff', 'nope', 'flat', 'skill']); // only for whoever did it
// Called after every step: what happened goes out at once, positions fifteen times a second
export function sync(g, now) {
  if (g.host) { const list = g.events.filter((e) => !PRIVATE.has(e.type)); if (list.length) tell({ t: 'ev', list, w: world(g) }); } else for (const [k, i] of g.asks.splice(0)) { up?.open && up.send({ t: 'me', s: pack(g.you) }); up?.open && up.send({ t: 'do', k, i }); }
  if (now - lastSend < (g.rules ? 95 : 65)) return; lastSend = now;
  if (!g.host) { if (up?.open) up.send({ t: 'me', s: pack(g.you) }); return; }
  const crew = g.crew.map((p) => [p.seat, pack(p === g.you || !p.net ? p : { ...p, ...p.net }), r2(p.down)]); if (g.rules) { toCrowd(g, crew); return; }
  tell({ t: 's', p: crew, c: [c4(g.cat)], o: [r2(g.doc.x), r2(g.doc.z), r2(g.doc.yaw), g.doc.on ? 1 : 0, r2(g.doc.speed), r2(g.doc.step)], d: g.dummies.map((d) => [r2(d.x), r2(d.z), r2(d.yaw), d.moving ? 1 : 0]), k: g.shutter, l: r2(g.leave), n: r2(g.time) });
}
// Thirty people, and the host's browser sends everything to everybody: each gets who is near them ten times a second, and the rest once a second
let round = 0;
function toCrowd(g, crew) {
  const rest = { t: 's', c: g.cats.map(c4), ...(g.cats.some((c) => c.beast === 'wren') && { m: g.dolls.map((d) => [d.on ? 1 : 0, r2(d.x), r2(d.z), r2(d.yaw)]) }), b: g.boxes.map((b) => r2(b.done)), k: g.shutter, l: r2(g.leave), n: r2(g.time) }; round++;
  for (const c of conns) { const me = G.who(g, c.seat); if (!me) continue; const at = me.cams && g.dolls[me.cam] || me, idle = me.down || me.out, all = (round + c.seat) % (idle ? 3 : 10) === 0; send(c, { ...rest, p: all ? crew : crew.filter((_, i) => g.crew[i].radio || g.crew[i].aired || Math.hypot(g.crew[i].x - at.x, g.crew[i].z - at.z) < 30) }); }
}
