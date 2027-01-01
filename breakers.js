// The games at the breakers in Lockdown. Every breaker has one. Only the rules, no graphics: main.js draws them.
// A game runs on the computer of whoever plays it. press() and step() say 'good' for a part done, 'bad' for a mistake, or nothing.
const any = (n) => Math.floor(Math.random() * n), ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
// part: how much of the breaker one 'good' is worth
export const GAMES = {
  hold: { how: 'Hold E' },
  needle: { how: 'Space: stop the needle in the mark', part: 1 / 6, new: () => ({ t: 0, wait: 0.5, at: 0.35 + Math.random() * 0.45, w: 0.17 }) },
  code: { how: 'Enter the code with the arrow keys', part: 1 / 4, new: () => ({ list: Array.from({ length: 6 }, () => any(4)), n: 0 }) },
  wires: { how: 'Press the number of the socket in the same colour', part: 1 / 12, new: () => ({ sockets: [0, 1, 2, 3].map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), n: 0 }) },
  memory: { how: 'Watch the switches, then repeat with 1 to 4', part: 1 / 3, new: (wins) => ({ list: Array.from({ length: 3 + Math.min(2, wins) }, () => any(4)), n: 0, t: -0.5 }) },
  volts: { how: 'A and D: keep the voltage in the mark', part: 1 / 6, new: () => ({ x: 0.5, v: 0, pull: 0, turn: 0, on: 0, off: 0 }) },
};
export const SHOW = 0.55, LOW = 0.36, HIGH = 0.64; // seconds per switch that lights up; the marked part of the voltmeter
export const begin = (kind, i) => ({ kind, i, wins: 0, stun: 0, ...GAMES[kind].new(0) });
const showing = (k) => k.t < k.list.length * SHOW;
export const lit = (k) => (k.t >= 0 && showing(k) && k.t % SHOW < SHOW * 0.7 ? k.list[Math.floor(k.t / SHOW)] : -1);
function done(k, good) { if (good) k.wins++; if (k.kind !== 'volts' && !(good && k.kind === 'wires' && k.n < 4)) Object.assign(k, GAMES[k.kind].new(k.wins)); k.stun = good ? 0 : 0.8; return good ? 'good' : 'bad'; }

export function press(k, code) {
  if (k.stun > 0) return; const digit = /^(Digit|Numpad)[1-4]$/.test(code) ? +code.at(-1) - 1 : -1;
  if (k.kind === 'needle' && code === 'Space' && !k.wait) return done(k, k.t > k.at - 0.02 && k.t < k.at + k.w + 0.02);
  if (k.kind === 'code' && ARROWS.includes(code)) { if (ARROWS.indexOf(code) !== k.list[k.n]) return done(k, false); if (++k.n === k.list.length) return done(k, true); }
  if (k.kind === 'wires' && digit >= 0) { if (k.sockets[digit] !== k.n) return done(k, false); k.n++; return done(k, true); }
  if (k.kind === 'memory' && digit >= 0 && !showing(k)) { k.tap = digit; if (digit !== k.list[k.n]) return done(k, false); if (++k.n === k.list.length) return done(k, true); }
}
export function step(k, dt, side = 0) {
  if (k.stun > 0) { k.stun = Math.max(0, k.stun - dt); return; }
  if (k.kind === 'needle') { if (k.wait) { k.wait = Math.max(0, k.wait - dt); return; } k.t += dt / 1.25; if (k.t > 1) return done(k, false); }
  if (k.kind === 'memory' && showing(k)) k.t += dt;
  if (k.kind === 'volts') {
    if ((k.turn -= dt) <= 0) { k.turn = 0.6 + Math.random() * 0.9; k.pull = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.3); }
    k.v += ((k.pull + side * 0.75) - k.v) * Math.min(1, dt * 6); k.x = Math.max(0, Math.min(1, k.x + k.v * dt));
    if (k.x > LOW && k.x < HIGH) { k.off = 0; if ((k.on += dt) >= 2) { k.on = 0; return done(k, true); } } else if ((k.off += dt) > 1.2) { Object.assign(k, { off: 0, on: 0, x: 0.5, v: 0 }); return done(k, false); }
  }
}
