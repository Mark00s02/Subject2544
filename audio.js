// Sound. Things in the world are placed in 3D and go dull when a wall is in the way.
import { sees } from './map.js';

const NAMES = ['amb', 'drone1', 'drone2', 'heart', 'heartfast', 'jumpscare', 'tired', 'step1', 'step2', 'step3', 'musicbox', 'roar_01', 'roar_02', 'roar_03', 'scream_01', 'monster_01', 'monster_03', 'cute_01', 'cute_04', 'cute_08', 'breath', 'machine', 'switch', 'slam', 'door', 'metalslam', 'squeak', 'sheet', 'noise'];
const buf = {};
let ctx, master, ear = { x: 0, z: 0 };

export async function load() {
  ctx = new AudioContext(); master = ctx.createGain();
  const squash = ctx.createDynamicsCompressor(); master.connect(squash); squash.connect(ctx.destination);
  await Promise.all(NAMES.map(async (n) => { buf[n] = await ctx.decodeAudioData(await (await fetch(`assets/snd/${n}.ogg`)).arrayBuffer()); }));
}
export const wake = () => ctx?.resume();
export const sleep = () => ctx?.suspend();
export const volume = (v) => { if (master) master.gain.value = v; };

export function listen(x, y, z, fx, fz) {
  if (!ctx) return;
  ear = { x, z };
  const l = ctx.listener;
  if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; } else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
}
export function play(name, { x, z, y = 1.2, vol = 1, rate = 1, loop = false, delay = 0, reach = 3 } = {}) {
  if (!ctx) return null;
  const s = ctx.createBufferSource(); s.buffer = buf[name]; s.loop = loop; s.playbackRate.value = rate;
  const gain = ctx.createGain(); gain.gain.value = vol; s.connect(gain);
  let pan = null, low = null;
  if (x !== undefined) {
    low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = sees(x, z, ear.x, ear.z) ? 16000 : 750;
    pan = ctx.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = reach; pan.rolloffFactor = 1.6;
    pan.positionX.value = x; pan.positionY.value = y; pan.positionZ.value = z;
    gain.connect(low); low.connect(pan); pan.connect(master);
  } else gain.connect(master);
  s.start(ctx.currentTime + delay);
  return {
    vol: (v) => gain.gain.setTargetAtTime(v, ctx.currentTime, 0.4), rate: (r) => { s.playbackRate.value = r; }, stop: () => { try { s.stop(); } catch { /* already over */ } },
    dull: () => low && low.frequency.setTargetAtTime(sees(x, z, ear.x, ear.z) ? 16000 : 750, ctx.currentTime, 0.15),
  };
}
export const context = () => ctx, output = () => master;
