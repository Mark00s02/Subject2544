// Cutscenes. Each one is a list of shots; main.js plays them. Plain data and small functions, so the tests can check them.
//   secs   how long           cam, to    camera path          look, lookTo   what it points at
//   line   subtitle           vhs        old recording look   light          { at, to, power } instead of a torch at the camera
//   from   where to look for visible rooms, when the camera itself is outside the building
//   start(f)                  once       every(f, t)          each frame, t in seconds
// f is the stage: f.cat (the monster, null = not there), f.lamps (0..1), f.dark (true = no light at all), f.play(sound), f.W, f.C, f.g
//   in     which room it happens in. Positions are those of the toy works; main.js moves them to where that room is in other buildings
const PEN = { x: 28.6, z: 4 }, OTHER = { x: 27.2, z: 3.2 };

const cat = (x, z, yaw, more = {}) => ({ x, z, yaw, mode: 'film', speed: 0, gaze: 0, t: 0, jaw: 0.12, fake: null, ...more });
const chair = (x, z, turn, id) => cat(x, z, turn, { fake: { id } });
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const E = Math.PI / 2;
export const HOME = { x: 60, z: 60 };
const home = (x, y, z) => [HOME.x + x, y, HOME.z + z];
const lampLight = { at: home(0.3, 2.5, 0.2), to: home(0, 0, 0), power: 34, wide: 0.95 };

export const SCENES = {
  intro: [
    { secs: 5.5, in: 'lobby', cam: [21.3, 1.25, 31.2], to: [21.9, 1.35, 32], look: [23, 1.25, 36], power: 3, line: 'Brindle & Sons, toymakers. Shut since 1986. You are here to tag what will sell.',
      start: (f) => { f.lamps = 0; f.doors(1.25); f.play('squeak', { rate: 0.5, vol: 0.7 }); } },
    { secs: 3.2, in: 'lobby', cam: [23, 1.5, 32.6], look: [23, 1.3, 36], power: 6, line: 'The doors lock behind you. They told you that was normal.',
      every: (f, t) => { f.doors(1.25 * (1 - ease(t / 0.45))); if (f.once('slam', t > 0.4)) { f.play('metalslam'); f.play('slam', { rate: 0.6 }); } if (f.once('chain', t > 1.1)) f.play('sheet', { rate: 1.4, vol: 0.5 }); } },
    { secs: 6.5, in: 'hall', cam: [20.2, 0.8, 18], to: [20.9, 1.05, 18.5], look: [17.6, 0.75, 15.5], lookTo: [25.6, 2.1, 14], power: 26, line: 'Their last toy was Copycat. It said back whatever you said to it.', start: (f) => { f.doors(0); f.music(); } },
    { secs: 2.6, in: 'hall', cam: [23.3, 1.4, 23.6], look: [19.9, 1.1, 21.9], power: 22 },
    { secs: 1.3, in: 'hall', cam: [23.3, 1.4, 23.6], look: [19.9, 1.1, 21.9], power: 22, start: (f) => { f.dummy(0, 22.2, 23.05, 1.1); f.play('squeak', { rate: 1.1 }); } },
    { secs: 7, in: 'lab', cam: [35, 1.5, 3.5], to: [32.8, 1.65, 3.25], look: [28.6, 1.7, 3.75], power: 15, line: 'The last one they built never stopped learning.',
      start: (f) => { f.dummy(0); f.cat = cat(PEN.x, PEN.z, -E); },
      every: (f, t) => { f.cat.yaw = -E + Math.PI * ease((t - 2.6) / 2); f.cat.jaw = 0.12 + 0.55 * ease((t - 5.2) / 1); if (f.once('call', t > 4.9)) f.play('cute_04', { rate: 0.45, vol: 0.9 }); } },
    { secs: 0.9, in: 'lobby', cam: [23, 1.62, 34.3], look: [23, 1.62, 28], start: (f) => { f.cat = null; f.dark = true; f.music(false); f.play('slam', { rate: 0.5, vol: 0.5 }); } },
  ],

  power: [
    { secs: 2.4, in: 'north', cam: [14.2, 1.7, 10.95], to: [15, 1.7, 10.95], look: [34, 1.7, 11], power: 1, start: (f) => { f.lamps = 0; f.play('metalslam', { vol: 0.8 }); }, every: (f, t) => { f.lamps = t > 1.6 ? 1 : Math.sin(t * 47) > 0.55 ? 0.9 : 0; } },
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
  chair: [
    { secs: 5.6, vhs: true, in: 'lab', cam: [32.6, 2.5, 8.7], look: [34.2, 0.7, 4.9], power: 34, line: '“Day sixteen. Eleven chairs in here this morning. We own ten.”', start: (f) => { f.lamps = 1; f.pen(true); f.cat = chair(33.5, 5.5, 0.2, 'GreenChair_01'); f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { secs: 3.4, vhs: true, in: 'lab', cam: [32.6, 2.5, 8.7], look: [34.1, 1.1, 4.9], power: 34, line: '“I said good morning to all of them. One of them said it back.”', start: (f) => { f.cat = cat(33.5, 5.5, -0.28, { jaw: 0.3 }); f.play('noise', { rate: 1.2, vol: 0.7 }); f.play('cute_01', { rate: 0.45, vol: 0.7 }); } },
  ],
  wren: [
    { secs: 3.6, vhs: true, in: 'lab', cam: [32.6, 2.5, 8.7], look: [34.2, 0.7, 4.9], power: 34, line: 'The last recording. Nobody is in the room.', start: (f) => { f.lamps = 1; f.pen(false); f.cat = null; f.play('noise', { rate: 0.5, vol: 0.5 }); } },
    { secs: 5.6, vhs: true, in: 'lab', cam: [32.55, 2.05, 8.75], look: [33.05, 2.03, 7.45], power: 9, line: '“This is Doctor Wren,” it says. “This is Doctor Wren. This is Doctor Wren.”', start: (f) => { f.cat = cat(33.15, 7.15, -0.36); f.play('noise', { rate: 1.3, vol: 0.8 }); },
      every: (f, t) => { f.cat.jaw = 0.12 + 0.6 * Math.abs(Math.sin(t * 6)) * (Math.sin(t * 2.2) > -0.4 ? 1 : 0); if (f.once('v' + Math.floor(t / 1.7), true)) f.play('cute_08', { rate: 0.4, vol: 0.7 }); } },
  ],

  opening: [
    { secs: 3.6, in: 'bay', cam: [40.2, 1.5, 6.35], to: [39.7, 1.47, 6.1], look: [39.05, 1.44, 5.9], power: 5, line: '“This is Doctor Wren. Open the loading bay. This is Doctor Wren.”', start: (f) => f.play('noise', { rate: 0.6, vol: 0.5 }) },
    { secs: 3.4, in: 'west', cam: [13.8, 1.5, 24.6], to: [13.85, 1.5, 23.6], look: [14, 1.6, 17.5], power: 7, line: 'Something answers, in the same voice.', start: (f) => { f.lamps = 1; f.cat = cat(14, 17.5, Math.PI); }, every: (f, t) => { f.cat.yaw = Math.PI * (1 - ease((t - 0.7) / 1.5)); f.cat.jaw = 0.12 + 0.6 * ease((t - 2.2) / 0.6); if (f.once('call', t > 0.4)) f.play('cute_01', { rate: 0.42 }); } },
    { secs: 1.05, in: 'west', cam: [13.85, 1.3, 23.6], look: [14, 1.5, 17.5], power: 10, start: (f) => { f.cat.speed = 4.4; f.cat.yaw = 0; f.cat.jaw = 0.8; f.play('roar_01', { rate: 0.5, vol: 1.3 }); }, every: (f, t, dt) => { f.cat.z += dt * 4.4; } },
    { secs: 2.2, in: 'bay', cam: [41.9, 0.9, 7], look: [41.5, 1.2, 2], power: 12, start: (f) => { f.cat = null; f.play('machine', { rate: 0.6, vol: 1.2 }); f.play('metalslam', { vol: 0.8 }); }, every: (f, t) => f.shutter(t / 2.2 * 0.05) },
  ],

  outside: [
    { secs: 5.6, in: 'bay', cam: [41.1, 1.5, -1.4], to: [41.2, 1.6, -4.4], look: [41.5, 1.5, 4], from: [41.5, 2.6], power: 40, line: 'It follows you as far as the door, and stops. It has never seen outside.', start: (f) => { f.lamps = 1; f.shutter(1); f.cat = cat(41.5, 7.4, Math.PI, { speed: 1.5 }); }, every: (f, t, dt) => { if (f.cat.z > 3.1) f.cat.z -= dt * 1.5; else f.cat.speed = 0; } },
    { secs: 3, in: 'bay', cam: [41.2, 1.6, -4.4], look: [41.5, 1.5, 4], from: [41.5, 2.6], power: 40, line: 'The shutter comes down.', every: (f, t) => { f.shutter(1 - ease(t / 0.9)); if (f.once('slam', t > 0.85)) { f.cat = null; f.play('metalslam'); f.play('slam', { rate: 0.5 }); } } },
  ],
  // It caught you at least once, so it had a good look at you
  home: [
    { secs: 5, cam: home(2.1, 1.75, 2.2), to: home(1.7, 1.6, 1.9), look: home(0, 0.65, 0), light: lampLight, line: 'Home. You put your keys on the table and sit down.', start: (f) => { f.lamps = 0; f.home(true); f.cat = chair(HOME.x - 0.95, HOME.z - 0.75, 0.9, 'painted_wooden_chair_01'); f.play('switch', { vol: 0.5 }); } },
    { secs: 4.6, cam: home(0.3, 1.25, 2), to: home(1.5, 1.2, 1.4), look: home(0.1, 0.5, 0), light: lampLight, line: 'Three chairs, the same as always.' },
    { secs: 4.2, cam: home(0.9, 1.15, 1.2), to: home(0.5, 1.1, 0.8), look: home(-0.95, 0.55, -0.75), light: lampLight, line: 'One. Two. Three.', every: (f, t) => { if (f.once('breath', t > 2.2)) f.play('breath', { rate: 0.5, vol: 1 }); } },
    { secs: 0.7, cam: home(0.5, 1.1, 0.8), look: home(-0.95, 0.55, -0.75), start: (f) => { f.dark = true; f.cat = null; f.play('switch', { rate: 0.6 }); } },
    { secs: 1.5, cam: home(0.75, 1.6, 0.95), look: home(-0.62, 1.78, -0.45), light: { ...lampLight, at: home(0.6, 2.3, 1), to: home(-0.8, 1.6, -0.6), power: 14 }, start: (f) => { f.dark = false; f.cat = cat(HOME.x - 0.95, HOME.z - 0.75, 0.87, { jaw: 1 }); f.play('jumpscare', { vol: 0.9 }); f.play('scream_01', { rate: 0.6 }); } },
  ],
  // It never touched you
  other: [
    { secs: 5, vhs: true, in: 'lab', cam: [33.4, 1.9, 4.8], look: [27.4, 1.1, 3.4], power: 34, line: 'You were so busy counting chairs that nobody counted Subject 2543.', start: (f) => { f.lamps = 1; f.pen(false); f.other(OTHER.x, -40, 0); f.play('noise', { rate: 0.6, vol: 0.5 }); } },
    { secs: 4.6, in: 'bay', cam: [41.5, 1.45, -5.2], to: [41.5, 1.5, -4.6], look: [41.5, 1.25, 1], from: [41.5, 2.6], power: 30, line: 'It was never afraid of its neighbour. It was waiting for someone to open the door.', start: (f) => { f.shutter(0); f.other(41.5, -0.9, 0); f.play('monster_01', { rate: 0.45, vol: 0.9 }); } },
    { secs: 1, in: 'bay', cam: [41.5, 1.5, -4.6], look: [41.5, 1.25, 1], start: (f) => { f.dark = true; f.play('step1', { rate: 0.7, vol: 1 }); } },
  ],
};
export const smooth = ease;
