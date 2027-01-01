// The building you are in: where walls are, what is in the way, how to get somewhere.
// One grid cell is one metre. No Three.js here, so the tests can run it.
import { SIZE, SHAPE } from './sizes.js';
import { MAPS, UP, RISE } from './maps.js';

export { MAPS, UP, RISE };
export const DOOR_HIGH = 2.45;
export let id, W, H, ROOMS, DOORS, PROPS, HIDES, TAPE_SPOTS, FAKES, DUMMIES, CAMS, LAMPS, NOTES, SPOTS, PICS, MURALS, SIGNS, CLOCKS, ALARMS, AT, STAIRS, EXIT, EXITS, GLASS, START, PEN, OTHER, FAR, CALL, BOX, DESK, FUSE, CRATE, INTERCOM, STORY, NEST, BOXES, STARTS, LAIRS, CROWD, solids;
let cells, near, free, from;

export function load(name) {
  ({ id, W, H, ROOMS, DOORS, PROPS, TAPE_SPOTS, FAKES, DUMMIES, CAMS, LAMPS, NOTES, SPOTS, PICS, MURALS, SIGNS, CLOCKS, ALARMS, AT, STAIRS, EXIT, GLASS, START, PEN, OTHER, FAR, CALL, BOX, DESK, FUSE, CRATE, INTERCOM, STORY, NEST, BOXES, STARTS, LAIRS, crowd: CROWD } = MAPS[name]);
  EXITS = MAPS[name].EXITS || [EXIT]; cells = new Array(W * H).fill(null); free = new Uint8Array(W * H); from = new Int32Array(W * H);
  for (const [room, r] of Object.entries(ROOMS)) for (let z = r.at[1]; z <= r.at[3]; z++) for (let x = r.at[0]; x <= r.at[2]; x++) if (!(r.stair && x === STAIRS.x + 2 && (z % UP) - STAIRS.z > 1)) cells[z * W + x] = { room, high: r.high }; // a wall between the two flights
  for (const r of Object.values(ROOMS)) for (const [a, c, d, e] of r.walls || []) for (let z = c; z <= e; z++) for (let x = a; x <= d; x++) cells[(r.at[1] + z) * W + r.at[0] + x] = null; // pillars and walls inside a room
  for (const [x0, z0, x1, z1, room] of DOORS) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells[z * W + x] = { room, high: DOOR_HIGH, door: true };
  HIDES = PROPS.filter((q) => q.id === 'GothicCabinet_01').map((q) => { const a = q.turn * Math.PI / 180; return { x: q.x, z: q.z, yaw: a, outX: q.x + Math.sin(a) * 1.05, outZ: q.z + Math.cos(a) * 1.05 }; });
  world.penOpen = world.exitOpen = false; furnish(); buildPaths();
}
const at = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? null : cells[z * W + x];
export const cell = at;
export const roomAt = (x, z) => at(Math.floor(x), Math.floor(z))?.room ?? null;
export const roomName = (o) => ROOMS[roomAt(o.x, o.z)]?.name;

// ---------- floors ----------
export const level = (z) => (STAIRS && z >= UP ? 1 : 0);
export const over = (z, ref) => z + (level(ref) - level(z)) * UP; // the same spot, one floor up or down
const inStairs = (x, z) => { if (!STAIRS) return false; const v = z - level(z) * UP - STAIRS.z; return x >= STAIRS.x && x < STAIRS.x + 5 && v >= 0 && v < 8; };
// Both on the stairs, in different copies: b's z as a sees it
export const beside = (ax, az, bx, bz) => (level(az) !== level(bz) && inStairs(ax, az) && inStairs(bx, bz) ? over(bz, az) : bz);
// How high the ground is here, measured from the floor of this storey
export function ground(x, z) {
  if (!inStairs(x, z)) return 0; const k = Math.max(0, Math.min(1, (z - level(z) * UP - STAIRS.z - 2) / 4));
  return RISE / 2 * (x > STAIRS.x + 2.5 ? 1 - k : 1 + k) - level(z) * RISE;
}
// Crossing the landing is what changes the floor
export function hop(o) {
  if (!inStairs(o.x, o.z) || o.z - level(o.z) * UP > STAIRS.z + 2) return; const u = o.x - STAIRS.x;
  if (level(o.z) ? u > 2.7 : u < 2.3) o.z += level(o.z) ? -UP : UP;
}
// Where to draw something for somebody who looks from x, z
export const view = (x, z, o) => { const vz = beside(x, z, o.x, o.z); return { x: o.x, y: ground(o.x, vz), z: vz }; };

// ---------- collision ----------
function furnish() {
  solids = [];
  for (const q of PROPS) {
    const s = SIZE[q.id], a = q.turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
    const top = q.y + s[4] * q.s;
    if (q.y > 0.4 || top < 0.24 || q.id === 'football' || /^(shutter|pipe)_/.test(q.id)) continue; // flat on the wall: nothing to walk into
    for (const r of SHAPE[q.id] || [[s[0], s[2], s[3], s[5]]]) solids.push(box(q, [r[0], 0, r[1], r[2], 0, r[3]], c, n)); // a slide is not a block: walk round it and under it
  }
  for (const l of LAMPS) if (l.kind !== 'e' && ROOMS[roomAt(l.x, l.z)].light?.[2] === 0) solids.push({ x0: l.x - 0.15, x1: l.x + 0.15, z0: l.z - 0.15, z1: l.z + 0.15 }); // lamp posts
  if (GLASS) solids.push({ x0: GLASS.x - 0.06, x1: GLASS.x + 0.06, z0: GLASS.z0, z1: GLASS.z1, glass: true }, { x0: GLASS.x0, x1: GLASS.x, z0: GLASS.z1 - 0.06, z1: GLASS.z1 + 0.06, pen: true });
  near = Array.from({ length: W * H }, () => []);
  for (const s of solids) for (let z = Math.max(0, Math.floor(s.z0 - 0.6)); z <= Math.min(H - 1, Math.floor(s.z1 + 0.6)); z++) for (let x = Math.max(0, Math.floor(s.x0 - 0.6)); x <= Math.min(W - 1, Math.floor(s.x1 + 0.6)); x++) near[z * W + x].push(s);
}
function box(q, s, c, n) {
  const xs = [], zs = [];
  for (const x of [s[0], s[3]]) for (const z of [s[2], s[5]]) { xs.push(q.x + (x * c + z * n) * q.s); zs.push(q.z + (-x * n + z * c) * q.s); }
  const k = 0.06; // props are rarely square to their box
  return { x0: Math.min(...xs) + k, x1: Math.max(...xs) - k, z0: Math.min(...zs) + k, z1: Math.max(...zs) - k };
}
export const world = { penOpen: false, exitOpen: false };
const wall = (x, z) => {
  if (at(x, z)) return false;
  return !(world.exitOpen && z >= 0 && z < H && EXITS.some((e) => (e.south ? z >= e.z : z < e.z) && Math.abs(x + 0.5 - e.x) < e.w / 2));
};
const active = (s) => !(s.pen && world.penOpen);

// Push a circle out of walls and furniture
export function collide(o, r) {
  for (let pass = 0; pass < 2; pass++) {
    const cx = Math.floor(o.x), cz = Math.floor(o.z);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) if (wall(x, z)) push(o, r, x, z, x + 1, z + 1);
    for (const s of near[cz * W + cx] || []) if (active(s)) push(o, r, s.x0, s.z0, s.x1, s.z1);
  }
}
function push(o, r, x0, z0, x1, z1) {
  const px = Math.max(x0, Math.min(o.x, x1)), pz = Math.max(z0, Math.min(o.z, z1)), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
  if (d >= r) return;
  if (d > 1e-6) { o.x = px + dx / d * r; o.z = pz + dz / d * r; return; }
  const out = [o.x - x0, x1 - o.x, o.z - z0, z1 - o.z], m = Math.min(...out), i = out.indexOf(m);
  if (i === 0) o.x = x0 - r; else if (i === 1) o.x = x1 + r; else if (i === 2) o.z = z0 - r; else o.z = z1 + r;
}

// Can you see from a to b? Walls block, furniture does not.
// Can somebody at x, z put a hand on o? Not through a wall: looks at the spot just in front of it
export const reach = (x, z, o) => { const d = Math.hypot(o.x - x, o.z - z), k = d > 0.4 ? 0.4 / d : 1; return sees(x, z, o.x + (x - o.x) * k, o.z + (z - o.z) * k); };
export function sees(ax, az, bx, bz) {
  bz = beside(ax, az, bx, bz);
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.2);
  for (let i = 1; i < n; i++) if (!at(Math.floor(ax + (bx - ax) * i / n), Math.floor(az + (bz - az) * i / n))) return false;
  return true;
}

// ---------- path finding (breadth first; every step costs the same) ----------
export function buildPaths() {
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    let ok = !!at(x, z);
    if (ok) for (const s of near[z * W + x]) if (active(s) && s.x0 < x + 0.82 && s.x1 > x + 0.18 && s.z0 < z + 0.82 && s.z1 > z + 0.18) ok = false;
    // each half of the stairs is walked in the copy it belongs to
    if (ok && inStairs(x, z) && (z >= UP ? x > STAIRS.x + 2 : x < STAIRS.x + 2)) ok = false;
    free[z * W + x] = ok ? 1 : 0;
  }
}
export const walkable = (x, z) => !!free[Math.floor(z) * W + Math.floor(x)];
export function nearestFree(x, z) {
  let best = null, bd = 1e9;
  const cx = Math.floor(x), cz = Math.floor(z);
  for (let j = Math.max(0, cz - 3); j <= Math.min(H - 1, cz + 3); j++) for (let i = Math.max(0, cx - 3); i <= Math.min(W - 1, cx + 3); i++) if (free[j * W + i]) {
    const d = Math.hypot(i + 0.5 - x, j + 0.5 - z) + (sees(x, z, i + 0.5, j + 0.5) ? 0 : 5);
    if (d < bd) { bd = d; best = j * W + i; }
  }
  return best;
}
export function path(ax, az, bx, bz) {
  const a = nearestFree(ax, az), b = nearestFree(bx, bz);
  if (a == null || b == null) return null;
  from.fill(-1); from[b] = b;
  const q = [b];
  for (let i = 0; i < q.length && from[a] < 0; i++) {
    const c = q[i], x = c % W, z = c / W | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz, k = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || !free[k] || from[k] >= 0) continue;
      if (dx && dz && (!free[z * W + nx] || !free[nz * W + x])) continue;
      from[k] = c; q.push(k);
    }
    if (STAIRS && x === STAIRS.x + 2 && inStairs(x, z)) { const k = c + (z >= UP ? -UP : UP) * W; if (free[k] && from[k] < 0) { from[k] = c; q.push(k); } } // the landing is one place in two copies
  }
  if (from[a] < 0) return null;
  const out = [];
  for (let c = a; c !== b; c = from[c]) out.push([from[c] % W + 0.5, (from[c] / W | 0) + 0.5]);
  return out;
}

load('works');
