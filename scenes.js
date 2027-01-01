// Cutscenes. Each one is a list of shots; main.js plays them. Plain data and small functions, so the tests can check them.
//   secs   how long           cam, to    camera path          look, lookTo   what it points at
//   line   subtitle           vhs        old recording look   light          { at, to, power } instead of a torch at the camera
//   from   where to look for visible rooms, when the camera itself is outside the building
//   start(f)                  once       every(f, t)          each frame, t in seconds
// f is the stage: f.cat (the monster, null = not there), f.wren (the Doctor), f.lamps (0..1), f.dark (true = no light at all), f.play(sound), f.W, f.C, f.g
//   act, rate, y, size    of f.cat: a movement to repeat, its speed, height above the floor, scale
//   in     which room it happens in. Positions are those of the toy works; main.js moves them to where that room is in other buildings
import { STORIES } from './stories.js';

const PEN = { x: 28.6, z: 4 }, OTHER = { x: 27.2, z: 3.2 };

const cat = (x, z, yaw, more = {}) => ({ x, z, yaw, mode: 'film', speed: 0, gaze: 0, t: 0, jaw: 0.12, fake: null, ...more });
const chair = (x, z, turn, id) => cat(x, z, turn, { fake: { id } });
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const E = Math.PI / 2;
export const HOME = { x: 60, z: 60 };
const home = (x, y, z) => [HOME.x + x, y, HOME.z + z];
const lampLight = { at: home(0.3, 2.5, 0.2), to: home(0, 0, 0), power: 34, wide: 0.95 };

// ---------- shots that every building has: coming in, and getting out ----------
const doors = (first, second) => [
  { secs: 5.5, in: 'lobby', cam: [21.3, 1.25, 31.2], to: [21.9, 1.35, 32], look: [23, 1.25, 36], power: 3, line: first, start: (f) => { f.lamps = 0; f.doors(1.25); f.play('squeak', { rate: 0.5, vol: 0.7 }); } },
  { secs: 3.2, in: 'lobby', cam: [23, 1.5, 32.6], look: [23, 1.3, 36], power: 6, line: second,
    every: (f, t) => { f.doors(1.25 * (1 - ease(t / 0.45))); if (f.once('slam', t > 0.4)) { f.play('metalslam'); f.play('slam', { rate: 0.6 }); } if (f.once('chain', t > 1.1)) f.play('sheet', { rate: 1.4, vol: 0.5 }); } },
];
const black = { secs: 0.9, in: 'lobby', cam: [23, 1.62, 34.3], look: [23, 1.62, 28], start: (f) => { f.cat = null; f.lamps = 0; f.dark = true; f.music(false); f.play('slam', { rate: 0.5, vol: 0.5 }); } };
const outside = (line, speed) => [
  { secs: 5.6, in: 'bay', cam: [41.1, 1.5, -1.4], to: [41.2, 1.6, -4.4], look: [41.5, 1.5, 4], from: [41.5, 2.6], power: 40, line, start: (f) => { f.lamps = 1; f.shutter(1); f.cat = cat(41.5, 7.4, Math.PI, { speed }); }, every: (f, t, dt) => { if (f.cat.z > 3.1) f.cat.z -= dt * speed; else f.cat.speed = 0; } },
  { secs: 3, in: 'bay', cam: [41.2, 1.6, -4.4], look: [41.5, 1.5, 4], from: [41.5, 2.6], power: 40, line: 'The shutter comes down.', every: (f, t) => { f.shutter(1 - ease(t / 0.9)); if (f.once('slam', t > 0.85)) { f.cat = null; f.play('metalslam'); f.play('slam', { rate: 0.5 }); } } },
];
const shutterMoves = { secs: 2.2, in: 'bay', cam: [41.9, 0.9, 7], look: [41.5, 1.2, 2], power: 12, start: (f) => { f.cat = null; f.play('machine', { rate: 0.6, vol: 1.2 }); f.play('metalslam', { vol: 0.8 }); }, every: (f, t) => f.shutter(t / 2.2 * 0.05) };
const lampsOn = { secs: 2.4, in: 'north', cam: [14.2, 1.7, 10.95], to: [15, 1.7, 10.95], look: [34, 1.7, 11], power: 1, start: (f) => { f.lamps = 0; f.play('metalslam', { vol: 0.8 }); }, every: (f, t) => { f.lamps = t > 1.6 ? 1 : Math.sin(t * 47) > 0.55 ? 0.9 : 0; } };
const kitchen = (secs, line, more) => ({ secs, cam: home(2.1, 1.75, 2.2), to: home(1.7, 1.6, 1.9), look: home(0, 0.65, 0), light: lampLight, line, ...more });
const off = { secs: 0.8, cam: home(0.5, 1.1, 0.8), look: home(-0.95, 0.55, -0.75), start: (f) => { f.dark = true; f.cat = null; f.play('switch', { rate: 0.6 }); } };
const LAB = { vhs: true, in: 'lab', cam: [32.6, 1.15, 8.7], look: [33.7, 1, 4.9], power: 34 };

// ---------- Dr. Wren: the same man in every building, but he tells you about a different patient ----------
const doctor = (id) => [
  { ...LAB, secs: 5.4, line: STORIES[id].wren[0], start: (f) => { f.lamps = 1; f.cat = null; f.wren = cat(33.6, 5.4, Math.PI - 0.3); f.play('noise', { rate: 0.5, vol: 0.6 }); f.play('cough_01', { rate: 0.6, vol: 0.6, delay: 1 }); } },
  { ...LAB, secs: 4.8, cam: [32.8, 1.35, 7.7], line: STORIES[id].wren[1], every: (f, t) => { f.wren.yaw = Math.PI - 0.3 - (Math.PI - 0.05) * ease((t - 1) / 1.6); if (f.once('b', t > 2)) f.play('breath', { rate: 0.5, vol: 1 }); } },
  { secs: 1, in: 'west', cam: [13.6, 1.3, 24.4], look: [14, 1.3, 15], start: (f) => { f.wren = null; f.lamps = 0; f.dark = true; f.play('switch', { rate: 0.5 }); } },
  { secs: 5.6, in: 'west', cam: [13.6, 1.3, 24.4], to: [13.6, 1.3, 24.8], look: [14, 1.4, 15], power: 9, line: 'Dr. Wren died on his own table in 1986. He is still working nights.', start: (f) => { f.dark = false; f.wren = cat(14, 15, 0, { speed: 1.7 }); }, every: (f, t, dt) => { if (t < 4) f.wren.z += dt * 1.6; else f.wren.speed = 0; if (f.once('s' + Math.floor(t / 0.65), t < 4)) f.play('step3', { rate: 0.6, vol: 0.8 }); if (f.once('c', t > 4.2)) f.play('cough_01', { rate: 0.55, vol: 1 }); } },
];

const works = {
  intro: [
    ...doors('Brindle & Sons, toymakers. Shut since 1986. You are here to tag what will sell.', 'The doors lock behind you. They told you that was normal.'),
    { secs: 6.5, in: 'hall', cam: [20.2, 0.8, 18], to: [20.9, 1.05, 18.5], look: [17.6, 0.75, 15.5], lookTo: [25.6, 2.1, 14], power: 26, line: 'Their last toy was Copycat. It said back whatever you said to it.', start: (f) => { f.doors(0); f.music(); } },
    { secs: 2.6, in: 'hall', cam: [23.3, 1.4, 23.6], look: [19.9, 1.1, 21.9], power: 22 },
    { secs: 1.3, in: 'hall', cam: [23.3, 1.4, 23.6], look: [19.9, 1.1, 21.9], power: 22, start: (f) => { f.dummy(0, 22.2, 23.05, 1.1); f.play('squeak', { rate: 1.1 }); } },
    { secs: 7, in: 'lab', cam: [35, 1.5, 3.5], to: [32.8, 1.65, 3.25], look: [28.6, 1.7, 3.75], power: 15, line: 'The last one they built never stopped learning.',
      start: (f) => { f.dummy(0); f.cat = cat(PEN.x, PEN.z, -E); },
      every: (f, t) => { f.cat.yaw = -E + Math.PI * ease((t - 2.6) / 2); f.cat.jaw = 0.12 + 0.55 * ease((t - 5.2) / 1); if (f.once('call', t > 4.9)) f.play('cute_04', { rate: 0.45, vol: 0.9 }); } },
    black,
  ],

  power: [
    lampsOn,
    { secs: 4.6, in: 'lab', cam: [33.8, 1.6, 3.3], to: [33.3, 1.6, 3.25], look: [29.5, 1.6, 3.7], power: 7, start: (f) => { f.pen(true); f.cat = cat(PEN.x, PEN.z, E); },
      every: (f, t) => {
        const on = t < 1 || (t > 1.5 && t < 2.4) || t > 3; f.lamps = on ? 1 : 0; f.dark = !on;
        if (f.once('a', t > 1)) { f.cat.x = 30.5; f.cat.z = 3.4; f.cat.jaw = 0.75; f.play('switch', { rate: 0.5 }); }
        if (f.once('b', t > 2.4)) { f.play('sheet', { rate: 0.6, vol: 1.4 }); f.play('roar_02', { rate: 0.5, vol: 1.3 }); f.pen(false); f.cat = null; }
      }, line: 'The lock on the pen lets go for one second.' },
    { secs: 3, in: 'west', cam: [13.6, 1.15, 24.4], look: [14, 1.2, 15], power: 4, start: (f) => { f.lamps = 1; f.dark = false; f.cat = cat(14, 14.6, 0, { speed: 2 }); }, every: (f, t, dt) => { f.cat.z += dt * 1.7; if (f.once('s' + Math.floor(t / 0.6), true)) f.play('slam', { rate: 0.55, vol: 0.5 }); } },
    { secs: 0.5, in: 'west', cam: [13.6, 1.15, 24.4], look: [14, 1.2, 15], start: (f) => { f.lamps = 0; f.dark = true; f.cat = null; f.play('switch', { rate: 0.5 }); } },
    { secs: 4.4, in: 'west', cam: [13.6, 1.15, 24.4], to: [13.7, 1.1, 23.3], look: [14, 0.7, 19.6], power: 9, line: 'It is out. And there is a chair in the corridor that was not there before.', start: (f) => { f.lamps = 1; f.dark = false; f.cat = chair(14, 19.6, 0.35, 'SchoolChair_01'); }, every: (f, t) => { if (f.once('breath', t > 1.6)) f.play('breath', { rate: 0.55, vol: 0.9 }); } },
  ],

  // Dr. Wren's recordings
  tape2: [
    { secs: 5.6, vhs: true, in: 'lab', cam: [32.6, 2.5, 8.7], look: [34.2, 0.7, 4.9], power: 34, line: '“Day sixteen. Eleven chairs in here this morning. We own ten.”', start: (f) => { f.lamps = 1; f.pen(true); f.cat = chair(33.5, 5.5, 0.2, 'GreenChair_01'); f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { secs: 3.4, vhs: true, in: 'lab', cam: [32.6, 2.5, 8.7], look: [34.1, 1.1, 4.9], power: 34, line: '“I said good morning to all of them. One of them said it back.”', start: (f) => { f.cat = cat(33.5, 5.5, -0.28, { jaw: 0.3 }); f.play('noise', { rate: 1.2, vol: 0.7 }); f.play('cute_01', { rate: 0.45, vol: 0.7 }); } },
  ],
  tape4: [
    { secs: 3.6, vhs: true, in: 'lab', cam: [32.6, 2.5, 8.7], look: [34.2, 0.7, 4.9], power: 34, line: 'The last recording. Nobody is in the room.', start: (f) => { f.lamps = 1; f.pen(false); f.cat = null; f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { secs: 5.6, vhs: true, in: 'lab', cam: [32.55, 2.05, 8.75], look: [33.05, 2.03, 7.45], power: 9, line: '“This is Doctor Wren,” it says. “This is Doctor Wren. This is Doctor Wren.”', start: (f) => { f.cat = cat(33.15, 7.15, -0.36); f.play('noise', { rate: 1.3, vol: 0.8 }); },
      every: (f, t) => { f.cat.jaw = 0.12 + 0.6 * Math.abs(Math.sin(t * 6)) * (Math.sin(t * 2.2) > -0.4 ? 1 : 0); if (f.once('v' + Math.floor(t / 1.7), true)) f.play('cute_08', { rate: 0.4, vol: 0.7 }); } },
  ],

  opening: [
    { secs: 3.6, in: 'bay', cam: [40.2, 1.5, 6.35], to: [39.7, 1.47, 6.1], look: [39.05, 1.44, 5.9], power: 5, line: '“This is Doctor Wren. Open the loading bay. This is Doctor Wren.”', start: (f) => f.play('noise', { rate: 0.6, vol: 0.5 }) },
    { secs: 3.4, in: 'west', cam: [13.8, 1.5, 24.6], to: [13.85, 1.5, 23.6], look: [14, 1.6, 17.5], power: 7, line: 'Something answers, in the same voice.', start: (f) => { f.lamps = 1; f.cat = cat(14, 17.5, Math.PI); }, every: (f, t) => { f.cat.yaw = Math.PI * (1 - ease((t - 0.7) / 1.5)); f.cat.jaw = 0.12 + 0.6 * ease((t - 2.2) / 0.6); if (f.once('call', t > 0.4)) f.play('cute_01', { rate: 0.42 }); } },
    { secs: 1.05, in: 'west', cam: [13.85, 1.3, 23.6], look: [14, 1.5, 17.5], power: 10, start: (f) => { f.cat.speed = 4.4; f.cat.yaw = 0; f.cat.jaw = 0.8; f.play('roar_01', { rate: 0.5, vol: 1.3 }); }, every: (f, t, dt) => { f.cat.z += dt * 4.4; } },
    shutterMoves,
  ],

  outside: outside('It follows you as far as the door, and stops. It has never seen outside.', 1.5),
  // It caught you at least once, so it had a good look at you
  caught: [
    { secs: 5, cam: home(2.1, 1.75, 2.2), to: home(1.7, 1.6, 1.9), look: home(0, 0.65, 0), light: lampLight, line: 'Home. You put your keys on the table and sit down.', start: (f) => { f.lamps = 0; f.home(true); f.cat = chair(HOME.x - 0.95, HOME.z - 0.75, 0.9, 'painted_wooden_chair_01'); f.play('switch', { vol: 0.5 }); } },
    { secs: 4.6, cam: home(0.3, 1.25, 2), to: home(1.5, 1.2, 1.4), look: home(0.1, 0.5, 0), light: lampLight, line: 'Three chairs, the same as always.' },
    { secs: 4.2, cam: home(0.9, 1.15, 1.2), to: home(0.5, 1.1, 0.8), look: home(-0.95, 0.55, -0.75), light: lampLight, line: 'One. Two. Three.', every: (f, t) => { if (f.once('breath', t > 2.2)) f.play('breath', { rate: 0.5, vol: 1 }); } },
    { secs: 0.7, cam: home(0.5, 1.1, 0.8), look: home(-0.95, 0.55, -0.75), start: (f) => { f.dark = true; f.cat = null; f.play('switch', { rate: 0.6 }); } },
    { secs: 1.5, cam: home(0.75, 1.6, 0.95), look: home(-0.62, 1.78, -0.45), light: { ...lampLight, at: home(0.6, 2.3, 1), to: home(-0.8, 1.6, -0.6), power: 14 }, start: (f) => { f.dark = false; f.cat = cat(HOME.x - 0.95, HOME.z - 0.75, 0.87, { jaw: 1 }); f.play('jumpscare', { vol: 0.9 }); f.play('scream_01', { rate: 0.6 }); } },
  ],
  // It never touched you
  clean: [
    { secs: 5, vhs: true, in: 'lab', cam: [33.4, 1.9, 4.8], look: [27.4, 1.1, 3.4], power: 34, line: 'You were so busy counting chairs that nobody counted Subject 2543.', start: (f) => { f.lamps = 1; f.pen(false); f.other(OTHER.x, -40, 0); f.play('noise', { rate: 0.6, vol: 0.5 }); } },
    { secs: 4.6, in: 'bay', cam: [41.5, 1.45, -5.2], to: [41.5, 1.5, -4.6], look: [41.5, 1.25, 1], from: [41.5, 2.6], power: 30, line: 'It was never afraid of its neighbour. It was waiting for someone to open the door.', start: (f) => { f.shutter(0); f.other(41.5, -0.9, 0); f.play('monster_01', { rate: 0.45, vol: 0.9 }); } },
    { secs: 1, in: 'bay', cam: [41.5, 1.5, -4.6], look: [41.5, 1.25, 1], start: (f) => { f.dark = true; f.play('step1', { rate: 0.7, vol: 1 }); } },
  ],
};

// ---------- the toy shop: Conker, the squirrel that fetches ----------
const run = (f, dt, v) => { f.cat.z += dt * v; };
const shop = {
  // an old advertisement, and what is left of it
  intro: [
    { secs: 5.4, vhs: true, in: 'hall', cam: [18, 0.7, 24.3], to: [19.4, 1.0, 22.8], look: [21.4, 1.0, 18.6], power: 70, line: '“Down at Brindle’s in the Mill Street Mall, there’s a new friend to carry your bags!”', start: (f) => { f.lamps = 1; f.music(); f.cat = cat(21.4, 18.6, -0.4); f.play('noise', { rate: 1.2, vol: 0.4 }); } },
    { secs: 4.6, vhs: true, in: 'hall', cam: [20.4, 0.95, 21.1], to: [20.7, 1.0, 20.7], look: [21.4, 1.15, 18.6], power: 60, line: '“Lost your purse? Lost your little brother? Conker finds it. Conker fetches!”', start: (f) => { f.cat = cat(21.4, 18.6, -0.35, { act: 'sniff' }); f.play('bug_01', { rate: 1.2, vol: 0.5 }); } },
    { secs: 1.5, vhs: true, in: 'hall', cam: [20.7, 1.0, 20.7], look: [21.4, 1.15, 18.6], power: 44, every: (f, t) => { f.lamps = Math.sin(t * 40) > 0 ? 1 : 0.2; if (f.once('n', t > 0.2)) { f.music(false); f.play('noise', { rate: 0.5, vol: 0.8 }); } if (f.once('turn', t > 0.7)) f.cat.yaw = -0.33; } },
    { secs: 5, in: 'hall', cam: [18, 0.7, 24.3], to: [18.8, 0.9, 23.8], look: [21.4, 1.0, 18.6], power: 13, line: 'Forty years later the mall is still full of toys. Nobody ever came to buy the rest.', start: (f) => { f.lamps = 0; f.cat = null; f.play('squeak', { rate: 0.4, vol: 0.5 }); } },
    { secs: 4.4, in: 'theatre', cam: [2.6, 1.5, 10.6], to: [2.5, 1.2, 9.4], look: [2.2, 0.3, 3], power: 9, line: 'Purses. Gloves. One small shoe. All of it brought back, and nobody here to take it.', every: (f, t) => { if (f.once('e', t > 2.6)) f.play('eat_01', { rate: 0.8, vol: 0.8 }); } },
    { secs: 1, in: 'theatre', cam: [2.5, 1.2, 9.4], look: [2.2, 0.3, 3], start: (f) => { f.dark = true; f.play('bug_03', { rate: 0.8 }); f.play('slam', { rate: 0.5, vol: 0.5 }); } },
  ],

  power: [
    lampsOn,
    { secs: 5, in: 'lab', cam: [33.8, 1.6, 3.3], to: [33.3, 1.5, 3.25], look: [29.5, 1.2, 3.7], power: 9, line: 'The lamps blink. That is all he needs.', start: (f) => { f.pen(true); f.cat = cat(PEN.x, PEN.z, E); },
      every: (f, t) => {
        const on = t < 1.7 || (t > 2.1 && t < 3) || t > 3.5; f.lamps = on ? 1 : 0; f.dark = !on;
        if (f.once('a', t > 1.7)) { f.cat.x = 30.2; f.cat.z = 3.5; f.play('switch', { rate: 0.5 }); f.play('bug_03', { rate: 0.9 }); }
        if (f.once('b', t > 3)) { f.play('sheet', { rate: 0.7, vol: 1.3 }); f.play('scream_02', { rate: 0.95, vol: 1 }); f.pen(false); f.cat = null; }
      } },
    { secs: 1.7, in: 'west', cam: [13.7, 0.7, 23.8], look: [14.1, 0.7, 14], power: 8, start: (f) => { f.lamps = 1; f.dark = false; f.cat = cat(14.2, 14.2, 0, { speed: 7 }); f.play('bug_01', { rate: 1 }); }, every: (f, t, dt) => { if (f.cat.z < 22.6) run(f, dt, 7); if (f.once('s' + Math.floor(t / 0.19), true)) f.play('step2', { rate: 1.7, vol: 0.7 }); } },
    { secs: 4.6, in: 'hall', cam: [23.3, 1.4, 23.6], to: [23, 1.35, 23.2], look: [20.2, 0.9, 20.6], power: 9, line: 'He is out. Whatever you put down, he will have it.', start: (f) => { f.cat = cat(20.4, 20.4, -2.4, { act: 'sniff' }); f.play('eat_01', { rate: 0.8, vol: 0.9 }); }, every: (f, t) => { if (t > 2.6) { f.cat.act = null; f.cat.yaw = -2.4 + 3.2 * ease((t - 2.6) / 0.5); } if (f.once('c', t > 2.7)) f.play('bug_03', { rate: 0.8 }); } },
  ],
  // Miss Bell's recordings
  tape2: [
    { ...LAB, secs: 5.4, line: '“Day four. I locked my gloves in the safe. He brought them to me before lunch.”', start: (f) => { f.lamps = 1; f.pen(true); f.cat = cat(33.5, 5.5, -0.28); f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { ...LAB, secs: 4.4, line: '“They were not my gloves. They were still warm.”', start: (f) => { f.cat = cat(33.4, 5.9, -0.28, { act: 'sniff' }); f.play('noise', { rate: 1.2, vol: 0.7 }); f.play('eat_01', { rate: 0.75, vol: 0.8 }); } },
  ],
  tape4: [
    { ...LAB, secs: 3.8, line: 'The last recording. The glass box is open.', start: (f) => { f.lamps = 1; f.pen(false); f.cat = null; f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { ...LAB, secs: 1.6, start: (f) => { f.lamps = 0; f.dark = true; f.play('switch', { rate: 0.5 }); f.play('bug_01', { rate: 0.7 }); } },
    { secs: 5, vhs: true, in: 'lab', cam: [32.55, 1.05, 8.75], look: [33.2, 1.15, 7], power: 7, line: '“He has fetched me twice,” she says. “He is very pleased with himself.”', start: (f) => { f.lamps = 1; f.dark = false; f.cat = cat(33.3, 6.9, -0.36); f.play('noise', { rate: 1.3, vol: 0.8 }); f.play('bug_03', { rate: 0.6, vol: 0.9 }); } },
  ],
  opening: [
    { secs: 3.6, in: 'bay', cam: [40.2, 1.5, 6.35], to: [39.7, 1.47, 6.1], look: [39.05, 1.44, 5.9], power: 5, line: '“Open the loading bay. This is Miss Bell.”', start: (f) => f.play('noise', { rate: 0.6, vol: 0.5 }) },
    { secs: 3, in: 'west', cam: [13.8, 1.3, 24.6], to: [13.85, 1.3, 23.6], look: [14, 1, 17.5], power: 9, line: 'He knows that voice. He has brought it back before.', start: (f) => { f.lamps = 1; f.cat = cat(14, 17, Math.PI); }, every: (f, t) => { f.cat.yaw = Math.PI * (1 - ease((t - 1.2) / 0.5)); if (f.once('call', t > 1.2)) f.play('bug_01', { rate: 0.7 }); } },
    { secs: 0.95, in: 'west', cam: [13.85, 1.1, 23.6], look: [14, 0.9, 17.5], power: 10, start: (f) => { f.cat.speed = 6.5; f.cat.yaw = 0; f.play('scream_02', { rate: 0.9, vol: 1.2 }); }, every: (f, t, dt) => run(f, dt, 6.5) },
    shutterMoves,
  ],
  outside: outside('He stops where the street lamp begins.', 2.6),
  // He caught you at least once
  caught: [
    kitchen(4.6, 'Home. You turn out your pockets. Your keys are gone.', { start: (f) => { f.lamps = 0; f.home(true); f.cat = null; f.play('switch', { vol: 0.5 }); } }),
    kitchen(4.2, 'You must have dropped them in the shop.', { cam: home(0.3, 1.25, 2), to: home(1.2, 1.2, 1.5), every: (f, t) => { if (f.once('scratch', t > 2.4)) f.play('bug_01', { rate: 0.7, vol: 0.8 }); } }),
    off,
    kitchen(1.8, 'Something scratches at the door.', { start: (f) => { f.dark = true; f.play('squeak', { rate: 0.5 }); f.play('eat_01', { rate: 0.8 }); } }),
    { secs: 2.6, cam: home(1.75, 1.1, 1.75), to: home(1.45, 1, 1.5), look: home(0.2, 1.62, 0.25), light: { ...lampLight, at: home(1.6, 2.2, 2), to: home(0.2, 1.5, 0.3), power: 16 }, line: 'He always brings it back.', start: (f) => { f.dark = false; f.cat = cat(HOME.x + 0.15, HOME.z + 0.2, 0.8, { y: 0.75, size: 0.8, act: 'idle', rate: 1.6 }); f.play('jumpscare', { vol: 0.9 }); f.play('scream_02', { rate: 0.8 }); } },
  ],
  // He never touched you
  clean: [
    kitchen(4.8, 'Home. You had one of those once. A small one.', { start: (f) => { f.lamps = 0; f.home(true); f.cat = cat(HOME.x + 0.28, HOME.z + 0.12, 0.8, { y: 0.75, size: 0.17, act: 'still' }); f.play('switch', { vol: 0.5 }); } }),
    kitchen(4.4, 'You cannot remember putting it on the table.', { cam: home(1.05, 1.15, 1), to: home(0.8, 1.05, 0.75), look: home(0.28, 0.95, 0.12) }),
    { ...off, start: (f) => { f.dark = true; f.play('switch', { rate: 0.6 }); f.play('bug_03', { rate: 1.5, vol: 0.6 }); } },
    kitchen(3, 'And now it is not there.', { cam: home(0.8, 1.05, 0.75), to: home(0.8, 1.05, 0.75), look: home(0.28, 0.85, 0.12), start: (f) => { f.dark = false; f.cat = null; }, every: (f, t) => { if (f.once('c', t > 1.5)) f.play('bug_01', { rate: 1.4, vol: 0.9 }); } }),
  ],
};

// ---------- the children's home: Hush, the night nurse. The dormitory is measured from its own corner ----------
const DORM = { vhs: true, in: 'dorm', cam: [10.6, 1.55, 4.3], look: [3, 1.1, 3.9], power: 40 };
const nurse = {
  // the last night in the dormitory, seen from under a bed
  intro: [
    { secs: 4.6, in: 'dorm', cam: [10.4, 0.34, 1.5], to: [10.2, 0.34, 1.6], look: [3, 0.5, 4.2], power: 2.4, line: '“Lights out,” says Matron. “And not a sound, my dears.”', start: (f) => { f.lamps = 0; f.play('switch', { rate: 0.7 }); f.play('squeak', { rate: 0.5, vol: 0.4, delay: 1.5 }); } },
    { secs: 5.6, in: 'upper', cam: [25.6, 1.0, 1], to: [25, 1.0, 1], look: [10, 1.2, 1], power: 9, line: 'After eight, the night nurse makes her rounds. She was a present from the toy company.', start: (f) => { f.cat = cat(14, 1, E, { speed: 1.7 }); f.play('snore', { rate: 0.5, vol: 0.8 }); }, every: (f, t, dt) => { f.cat.x += dt * 1.5; if (f.once('s' + Math.floor(t / 0.7), true)) f.play('step1', { rate: 0.5, vol: 0.7 }); } },
    { secs: 5.4, in: 'dorm', cam: [10.2, 0.34, 1.6], look: [5, 0.5, 4.0], lookTo: [7.6, 0.45, 4], power: 6, line: 'She has no eyes. You only have to be quiet.', start: (f) => { f.cat = cat(3, 4, E, { speed: 1.5 }); }, every: (f, t, dt) => { if (t < 3.4) f.cat.x += dt * 1.4; else f.cat.speed = 0; if (f.once('s' + Math.floor(t / 0.75), t < 3.4)) f.play('step1', { rate: 0.5, vol: 0.9 }); } },
    { secs: 3.2, in: 'dorm', cam: [10.2, 0.34, 1.6], look: [7.6, 0.45, 4], lookTo: [7.8, 1.5, 3.9], power: 6, line: 'Little Tom had a cold.', every: (f, t) => { if (f.once('c', t > 0.6)) f.play('cough_01', { rate: 1.4, vol: 0.9 }); f.cat.yaw = E + 0.82 * ease((t - 1.1) / 0.6); if (f.once('m', t > 1.3)) f.play('troll_02', { rate: 0.5, vol: 0.9 }); } },
    { secs: 0.9, in: 'dorm', cam: [10.2, 0.34, 1.6], look: [7.8, 1.5, 3.9], start: (f) => { f.cat = null; f.dark = true; f.play('slam', { rate: 0.5, vol: 0.5 }); } },
    { secs: 5.2, in: 'lobby', cam: [24.6, 0.4, 32.6], to: [23.9, 0.5, 32.4], look: [21, 0.7, 29.4], power: 8, line: 'You are here for the clocks and the china. Twenty beds, still made. You may want to take off your shoes.', start: (f) => { f.dark = false; f.play('squeak', { rate: 0.45, vol: 0.5 }); } },
  ],

  power: [
    lampsOn,
    { secs: 5.2, in: 'lab', cam: [33.8, 1.6, 3.3], to: [33.3, 1.6, 3.25], look: [29.5, 1.5, 3.7], power: 8, line: 'A lock clicks. In this house, that is enough.', start: (f) => { f.pen(true); f.cat = cat(PEN.x, PEN.z, -E); },
      every: (f, t) => {
        if (f.once('click', t > 1.1)) f.play('switch', { rate: 0.6, vol: 1 }); f.cat && (f.cat.yaw = -E + Math.PI * ease((t - 1.5) / 0.9)); const on = t < 3 || t > 3.7; f.lamps = on ? 1 : 0; f.dark = !on;
        if (f.once('b', t > 3)) { f.play('troll_02', { rate: 0.5, vol: 1.3 }); f.play('sheet', { rate: 0.6, vol: 1.2 }); f.pen(false); f.cat = null; }
      } },
    { secs: 5, in: 'west', cam: [13.6, 1.3, 24.4], to: [13.6, 1.3, 24.9], look: [14, 1.3, 15], power: 7, line: 'It cannot see you. Do not let it hear you.', start: (f) => { f.lamps = 1; f.dark = false; f.cat = cat(14, 15.4, 0, { speed: 1.7 }); f.play('snore', { rate: 0.55, vol: 0.9 }); }, every: (f, t, dt) => { if (t < 3.2) run(f, dt, 1.7); else f.cat.speed = 0; if (f.once('s' + Math.floor(t / 0.7), t < 3.2)) f.play('step1', { rate: 0.5, vol: 0.8 }); } },
  ],
  // Matron's recordings
  tape2: [
    { ...DORM, secs: 5.4, cam: [8, 1.9, 6], look: [2.6, 0.8, 2], line: '“Night two. It sat with little Tom until he stopped coughing. How kind, I thought.”', start: (f) => { f.lamps = 1; f.cat = cat(3.9, 2.6, -2.4); f.play('noise', { rate: 0.5, vol: 0.5 }); f.play('cough_01', { rate: 1.4, vol: 0.5 }); } },
    { ...DORM, secs: 4.6, cam: [6.6, 1.6, 5], look: [3, 1.1, 2.2], line: '“Tom does not do anything loudly any more.”', start: (f) => { f.play('noise', { rate: 1.2, vol: 0.6 }); }, every: (f, t) => { f.cat.yaw = -2.4 + 3.3 * ease((t - 2.4) / 0.9); if (f.once('m', t > 2.4)) f.play('snore', { rate: 0.5, vol: 0.9 }); } },
  ],
  tape4: [
    { ...DORM, secs: 4, line: 'The last recording. All the beds are empty.', start: (f) => { f.lamps = 1; f.cat = null; f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { ...DORM, secs: 5.2, power: 14, line: '“I shall say this once, and loudly,” says Matron, and takes a breath.', start: (f) => { f.cat = cat(8.4, 4.1, E); f.play('noise', { rate: 1.3, vol: 0.8 }); f.play('troll_02', { rate: 0.5, vol: 0.9 }); } },
  ],
  opening: [
    { secs: 3.6, in: 'bay', cam: [40.2, 1.5, 6.35], to: [39.7, 1.47, 6.1], look: [39.05, 1.44, 5.9], power: 5, line: '“Open the loading bay. This is Matron Ashdown.”', start: (f) => f.play('noise', { rate: 0.6, vol: 0.7 }) },
    { secs: 3.6, in: 'west', cam: [13.8, 1.5, 24.6], to: [13.85, 1.5, 23.6], look: [14, 1.5, 17.5], power: 8, line: 'It is the loudest thing anybody has said here in years.', start: (f) => { f.lamps = 1; f.cat = cat(14, 18, Math.PI); }, every: (f, t) => { f.cat.yaw = Math.PI * (1 - ease((t - 1) / 1.2)); if (f.once('call', t > 1)) f.play('troll_02', { rate: 0.5 }); } },
    { secs: 1.3, in: 'west', cam: [13.85, 1.4, 23.6], look: [14, 1.4, 17.5], power: 10, start: (f) => { f.cat.speed = 4; f.cat.yaw = 0; f.play('troll_02', { rate: 0.42, vol: 1.3 }); }, every: (f, t, dt) => run(f, dt, 3.6) },
    shutterMoves,
  ],
  outside: outside('It stops in the doorway, and listens to you breathe.', 1.5),
  // It caught you at least once
  caught: [
    kitchen(4.6, 'Home. You close the door without a sound.', { start: (f) => { f.lamps = 0; f.home(true); f.cat = null; } }),
    kitchen(4.4, 'You put your keys down one at a time. Nobody told you to.', { cam: home(0.3, 1.25, 2), to: home(1.2, 1.2, 1.5) }),
    kitchen(3.4, 'Then you cough.', { cam: home(1.2, 1.2, 1.5), to: home(1.2, 1.2, 1.5), every: (f, t) => { if (f.once('cough', t > 1.2)) f.play('cough_01', { rate: 0.9 }); } }),
    { ...off, secs: 1.6, start: (f) => { f.dark = true; f.play('switch', { rate: 0.6 }); f.play('snore', { rate: 0.5, vol: 1 }); } },
    { secs: 2.4, cam: home(1, 1.6, 1.15), look: home(-0.75, 1.5, -0.55), light: { ...lampLight, at: home(0.8, 2.3, 1.1), to: home(-0.9, 1.3, -0.7), power: 15 }, start: (f) => { f.dark = false; f.cat = cat(HOME.x - 0.95, HOME.z - 0.75, 0.87, { act: 'attack', rate: 0.9 }); f.play('jumpscare', { vol: 0.9 }); f.play('troll_02', { rate: 0.5, vol: 1.2 }); } },
  ],
  // It never touched you
  clean: [
    kitchen(4.6, 'Home. It is quiet here. You have never noticed how quiet.', { start: (f) => { f.lamps = 0; f.home(true); f.cat = null; f.play('switch', { vol: 0.5 }); } }),
    { secs: 5, in: 'bay', cam: [41.5, 1.45, -5.2], to: [41.5, 1.5, -4.6], look: [41.5, 1.35, 1], from: [41.5, 2.6], power: 30, line: 'It never touched you. But it knows what your footsteps sound like.', start: (f) => { f.shutter(0); f.cat = cat(41.5, -0.6, Math.PI); f.play('snore', { rate: 0.5, vol: 0.9 }); } },
    { secs: 1.6, in: 'bay', cam: [41.5, 1.5, -4.6], look: [41.5, 1.25, 1], start: (f) => { f.dark = true; f.cat = null; f.play('step1', { rate: 0.5, vol: 1 }); }, every: (f, t) => { if (f.once('two', t > 0.8)) f.play('step1', { rate: 0.5, vol: 1.2 }); } },
  ],
};
for (const [id, o] of Object.entries({ works, shop, home: nurse })) o.doctor = doctor(id);
// ---------- Little Wrenfield: a look round before it starts ----------
const town = {
  intro: [
    { secs: 4.6, cam: [34.5, 1.7, 44.6], to: [37.5, 1.9, 44.2], look: [48, 2, 41], power: 9, line: 'Little Wrenfield. A whole town, under one roof.', start: (f) => { f.lamps = 1; f.music(); } },
    { secs: 4.4, cam: [34.8, 1.5, 17.6], to: [31, 1.7, 16.4], look: [20, 1.6, 9], power: 16, line: 'The company built it so that children could try the toys.' },
    { secs: 4.2, cam: [51.6, 1.4, 66.4], to: [51.6, 1.5, 68.4], look: [51.6, 1.3, 80], power: 3, line: 'Nobody remembers building this part.', start: (f) => { f.music(false); f.play('noise', { vol: 0.3, rate: 0.5 }); } },
    { secs: 2.6, cam: [45, 1.6, 15], to: [44.6, 1.6, 13.4], look: [44.5, 1.8, 2], power: 14, line: 'There is one way out.', start: (f) => f.play('metalslam', { vol: 0.8, rate: 0.6 }) },
  ],
};
export const SCENES = { town, works, shop, home: nurse };
export const smooth = ease;
