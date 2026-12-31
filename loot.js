// The things worth selling: what they are, what they fetch, and where they can lie.
import { SIZE } from './sizes.js';

// name, lowest and highest price in pounds, scale, big = only fits on the floor
export const KINDS = {
  vintage_pocket_watch: ['pocket watch', 120, 300, 1.9], seadogs_compass: ["ship's compass", 130, 280, 1.5], antique_ceramic_vase_01: ['china vase', 150, 400, 0.8],
  mantel_clock_01: ['mantel clock', 100, 220], Camera_01: ['old camera', 100, 260], vintage_telephone_wall_clock: ['telephone clock', 120, 260, 0.7], vintage_oil_lamp: ['oil lamp', 80, 170, 0.6],
  brass_goblets: ['brass goblets', 60, 120, 0.8], chess_set: ['chess set', 70, 150, 0.7], vintage_binocular: ['binoculars', 60, 130], cigarette_case: ['cigarette case', 50, 110], brass_vase_04: ['brass jug', 40, 80, 1.3], jug_01: ['painted jug', 30, 90],
  CashRegister_01: ['cash register', 150, 320, 0.8, true], bronze_whale_statue: ['bronze whale', 110, 240, 0.45, true], vintage_radio_transceiver: ['army radio', 90, 200, 1, true], brass_candleholders: ['brass candlesticks', 90, 160, 0.7, true],
};
export const name = (k) => KINDS[k][0], scale = (k) => KINDS[k][3] || 1;
export const lift = (k) => -SIZE[k][1] * scale(k); // so that it stands on the surface
// x, z, height of the surface
export const SPOTS = [
  [26, 33.8, 0.56], [28.3, 34.2, 0], [26.22, 20.4, 0.81], [24.4, 16.3, 0], [19.2, 16.9, 0], [28.6, 19.4, 0], [3.6, 24.6, 0.89], [8, 28.8, 0.89], [8.9, 31.25, 0.96],
  [10.6, 13.4, 0.63], [2.5, 15.2, 0], [37.2, 26.6, 0.88], [40.8, 26.5, 0.88], [42.9, 22.8, 0], [35, 31.5, 0.87], [36.2, 19.35, 0.34], [42.6, 19.1, 0], [42.7, 13.5, 0.87],
  [33.4, 33.5, 0], [15.75, 2.75, 0.83], [18.2, 5, 0.83], [23.5, 3.2, 0.66], [16, 8.3, 0], [30.2, 2.7, 0], [35.2, 8.3, 0], [43.3, 2.6, 0], [14.3, 23.4, 0], [28.6, 10.6, 0], [32.4, 22, 0], [19.6, 27.6, 0],
];
export function deal(rand, crew) {
  const pick = (l) => l.splice(Math.floor(rand() * l.length), 1)[0], spots = [...SPOTS], list = []; let kinds = [];
  for (let n = 9 + crew * 3; n > 0; n--) {
    if (!kinds.length) kinds = Object.keys(KINDS);
    const kind = pick(kinds), [, lo, hi, , big] = KINDS[kind], fit = spots.filter((s) => !big || !s[2]); if (!fit.length) { n++; continue; }
    const s = fit[Math.floor(rand() * fit.length)]; spots.splice(spots.indexOf(s), 1);
    list.push({ kind, x: s[0], z: s[1], y: s[2], turn: Math.round((rand() - 0.5) * 80), value: Math.round((lo + rand() * (hi - lo)) / 5) * 5, at: 'here' }); // at: here, crate, or the seat of whoever carries it
  }
  return list;
}
