// Turns the map into a building you can look at.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as M from './map.js';
import { SIZE } from './sizes.js';
import { lightAt, lit } from './light.js';
import * as art from './art.js';
import { HOME } from './scenes.js';
import { KINDS, lift, scale } from './loot.js';

const V = THREE.Vector3;
const texLoader = new THREE.TextureLoader();
const texCache = {};
function tex(name, kind) {
  const k = `${name}_${kind}`;
  if (!texCache[k]) { const t = texCache[k] = texLoader.load(`assets/tex/${k}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (kind === 'd') t.colorSpace = THREE.SRGBColorSpace; }
  return texCache[k];
}
const surf = {};
const surface = (name) => surf[name] ||= lit(new THREE.MeshStandardMaterial({ map: tex(name, 'd'), normalMap: tex(name, 'n'), roughnessMap: tex(name, 'r'), metalness: 0, vertexColors: true }));

// Collects quads, each cut into small pieces so stored light has somewhere to live
class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.b = []; this.i = []; }
  // o + a*s + b*t, s,t in 0..1
  add(o, a, b, n, nu, nv, uv, color) {
    const base = this.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = Array.isArray(uv.rows) ? uv.rows[j] : j / nv;
      const x = o.x + a.x * s + b.x * t, y = o.y + a.y * s + b.y * t, z = o.z + a.z * s + b.z * t;
      this.p.push(x, y, z); this.n.push(n.x, n.y, n.z); this.u.push(...uv.at(x, y, z)); this.c.push(...color(x, y, z)); this.b.push(...lightAt(x, y, z, n.x, n.y, n.z));
      if (i < nu && j < nv) { const q = base + j * (nu + 1) + i; this.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['bake', this.b, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

function rooms(scene) {
  const sets = {};
  const get = (room, part) => (sets[room] ||= { floor: new Quads(), wall: new Quads(), low: new Quads(), upper: new Quads(), ceil: new Quads() })[part];
  const col = (hex) => new THREE.Color(hex);
  const look = Object.fromEntries(Object.entries(M.ROOMS).map(([k, r]) => [k, { dado: col(r.dado), top: col(r.top), ground: r.ground && col(r.ground) }]));
  const isOpen = (x, z) => !!M.cell(Math.floor(x), Math.floor(z));
  // floors go dark along the walls
  const floorTone = (x, y, z) => { let k = 1; for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) if (!isOpen(x + dx, z + dz)) k -= 0.13; k = Math.max(0.42, k); return [k, k, k]; };
  const flat = { at: (x, y, z) => [x / 2, -z / 2] };
  for (let z = 0; z < M.H; z++) for (let x = 0; x < M.W; x++) {
    const c = M.cell(x, z); if (!c) continue;
    if (M.ROOMS[c.room].stair && !c.door) { stairCell(c, x, z); continue; } const tint = look[c.room].ground, panel = M.ROOMS[c.room].ceilTile;
    get(c.room, 'floor').add(new V(x, 0, z + 1), new V(1, 0, 0), new V(0, 0, -1), new V(0, 1, 0), 2, 2, flat, tint ? (a, b, d) => { const [k] = floorTone(a, b, d); return [tint.r * k, tint.g * k, tint.b * k]; } : floorTone);
    get(c.room, 'ceil').add(new V(x, c.high, z), new V(1, 0, 0), new V(0, 0, 1), new V(0, -1, 0), 2, 2, panel ? { at: (a, b, d) => [a / panel, -d / panel] } : flat, (a, b, d) => floorTone(a, b, d).map((k) => k * 0.8));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = M.cell(x + dx, z + dz), from = o ? o.high : 0;
      if (o && o.high >= c.high) continue;
      if (!o && M.EXITS.some((e) => dz === (e.south ? 1 : -1) && (e.south ? z + 1 === e.z : z === e.z) && Math.abs(x + 0.5 - e.x) < e.w / 2)) { // shutter goes here
        wallPiece(c, x, z, dx, dz, 3, c.high); continue;
      }
      wallPiece(c, x, z, dx, dz, from, c.high);
    }
  }
  // The stairwell is built twice, once per floor, so that both floors can stay flat
  function stairCell(c, x, z) {
    const S = M.STAIRS, up = M.level(z), base = -up * M.RISE, east = x > S.x + 2, v = z - up * M.UP - S.z, foot = base + (v < 2 ? M.RISE / 2 : east ? 0 : M.RISE), X = new V(1, 0, 0);
    get(c.room, 'ceil').add(new V(x, c.high, z), X, new V(0, 0, 1), new V(0, -1, 0), 1, 1, flat, floorTone);
    if (v < 2 || v > 5) get(c.room, 'floor').add(new V(x, foot, z + 1), X, new V(0, 0, -1), new V(0, 1, 0), 2, 2, flat, floorTone);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = M.cell(x + dx, z + dz); if (o && !o.door) continue; wallPiece(c, x, z, dx, dz, o ? M.DOOR_HIGH : base, c.high, base);
      if (!o && M.cell(x + dx, M.over(z, up ? 0 : M.UP) + dz)?.door) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, M.DOOR_HIGH), new THREE.MeshBasicMaterial({ color: '#000' })); m.position.set(x + 0.5 + dx * 0.49, foot + M.DOOR_HIGH / 2, z + 0.5 + dz * 0.49); m.rotation.y = Math.atan2(-dx, -dz); m.userData.room = c.room; scene.add(m); } // the doorway of the other floor: dark from here
    }
  }
  for (const k of M.STAIRS ? ['stair', 'stairUp'] : []) for (const east of [true, false]) for (let i = 0; i < 10; i++) {
    const S = M.STAIRS, up = k === 'stairUp', base = up ? -M.RISE : 0, d = east ? -1 : 1, x = S.x + (east ? 3 : 0), z = S.z + (up ? M.UP : 0) + (east ? 6 - i * 0.4 : 2 + i * 0.4), rise = M.RISE / 20, y = base + (east ? 0 : M.RISE / 2) + i * rise, X = new V(2, 0, 0), tone = () => [0.95, 0.95, 0.95];
    get(k, 'floor').add(new V(x, y + rise, east ? z : z + 0.4), X, new V(0, 0, -0.4), new V(0, 1, 0), 4, 1, flat, (px, py, pz) => { const q = Math.abs(pz - z) < 0.01 ? 1 : 0.7; return [q, q, q]; });
    get(k, 'floor').add(new V(east ? x : x + 2, y, z), new V(east ? 2 : -2, 0, 0), new V(0, rise, 0), new V(0, 0, -d), 4, 1, { at: (px, py) => [px / 2, py / 2] }, () => [0.6, 0.6, 0.6]);
  }
  function wallPiece(c, x, z, dx, dz, y0, y1, base = 0, part = 'wall') {
    if (part === 'wall' && M.ROOMS[c.room].low && y0 < base + 1.1) { wallPiece(c, x, z, dx, dz, y0, base + 1.1, base, 'low'); y0 = base + 1.1; } // panelling below the rail
    if (part === 'wall' && M.ROOMS[c.room].upper && y1 > 3.2) { wallPiece(c, x, z, dx, dz, Math.max(y0, 3.2), y1, base, 'upper'); y1 = 3.2; if (y0 >= y1) return; } // storeys with windows above the street
    const n = new V(-dx, 0, -dz), a = new V(-n.z, 0, n.x).multiplyScalar(-1); // left to right as seen from inside
    const cx = x + 0.5 + dx * 0.5, cz = z + 0.5 + dz * 0.5, o = new V(cx - a.x / 2, y0, cz - a.z / 2);
    const tile = part === 'upper' ? 16 : M.ROOMS[c.room].wall === 'painted_brick' ? 1.5 : 2.4, foot = part === 'upper' ? 1.8 : base, L = look[c.room], levels = [0, 0.12, 0.5, 1.099, 1.101, 1.7, 2.3, c.high - base - 0.25].map((y) => y + base).filter((y) => y > y0 && y < y1);
    const rows = [y0, ...levels, y1].map((y) => (y - y0) / (y1 - y0));
    get(c.room, part).add(o, a, new V(0, y1 - y0, 0), n, 2, rows.length - 1, { rows, at: (px, y, pz) => [(dx ? M.STAIRS ? pz % M.UP : pz : px) / tile, (y - foot) / tile] },
      (px, y) => { const k0 = y > c.high - 0.05 ? 0.62 : 1; y -= base; const k = (y < 0.06 ? 0.45 : y < 0.3 ? 0.75 : 1) * k0, q = part === 'low' || y < 1.1 && !M.ROOMS[c.room].low ? L.dado : L.top; return [q.r * k, q.g * k, q.b * k]; });
  }
  for (const [id, s] of Object.entries(sets)) {
    const r = M.ROOMS[id];
    for (const m of [s.floor.mesh(surface(r.floor)), s.wall.mesh(surface(r.wall)), ...(r.low ? [s.low.mesh(surface(r.low))] : []), ...(r.upper ? [s.upper.mesh(surface(r.upper))] : []), s.ceil.mesh(surface(r.ceil || 'concrete_floor_worn_001'))]) { m.userData.room = id; scene.add(m); }
  }
}

// ---------- furniture ----------
const loader = new GLTFLoader(), out = {};
// The models of one building. What an earlier one already used is not fetched again
export async function loadProps(id) {
  const { PROPS, FAKES, crowd } = M.MAPS[id];
  const ids = [...new Set([...PROPS, ...FAKES].map((p) => p.id).concat(Object.values(M.MAPS[id].ROOMS).flatMap((r) => r.light ? r.light[0] : []), 'vintage_flashlight', 'painted_wooden_chair_01', 'wall_clock', 'fire_alarm', 'industrial_wall_lamp', crowd ? ['taser', 'beartrap', 'portal_gun', 'spikes'] : ['round_wooden_table_01', 'tea_set_01', 'Shelf_01', 'portable_cassette_player', 'security_camera_01', ...Object.keys(KINDS)]))].filter((id) => !out[id]);
  await Promise.all(ids.map(async (id) => {
    const g = await loader.loadAsync(`assets/props/${id}.glb`); g.scene.updateMatrixWorld(true);
    const parts = []; g.scene.traverse((m) => { if (m.isMesh) parts.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat: m.material }); });
    for (const p of parts) { p.geo.morphAttributes = {}; if (p.mat.map) p.mat.map.anisotropy = 4; } // some models carry shape keys nobody uses
    out[id] = parts;
  }));
  // pieces cut from downloaded models: tube lamp, shutter, intercom, chain, padlock, keys, door
  if (out.sheet) return out;
  await Promise.all(['Chango', 'Barlow', 'Reenie'].map((f) => document.fonts.load(`20px ${f}`)));
  const f = await loader.loadAsync('assets/props/fittings.glb'); f.scene.updateMatrixWorld(true);
  for (const o of f.scene.children) { out[o.name] = []; o.traverse((m) => { if (m.isMesh) out[o.name].push({ geo: m.geometry, mat: m.material }); }); }
  return out;
}
const place = (q) => new THREE.Matrix4().compose(new V(q.x, q.y || 0, q.z), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), (q.turn || 0) * Math.PI / 180), new V(1, 1, 1).multiplyScalar(q.s || 1));

// Whatever is not on the floor is set down on what is really under it: a shelf, a table top, earth in a planter. Measured, because nobody gets forty heights right by hand
const ON_WALL = /^(power_box|fancy_picture|ornate_mirror|shutter_|korean_public|airduct|overhead_crane|pipe_)/;
function settle(props) {
  const ray = new THREE.Raycaster(), down = new V(0, -1, 0), skin = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), small = [-0.06, 0, -0.06, 0.06, 0.1, 0.06];
  const loose = [...M.PROPS.filter((q) => q.y > 0.02 && !ON_WALL.test(q.id)).map((q) => ({ x: q.x, z: q.z, y: q.y, box: SIZE[q.id].map((v) => v * q.s), turn: q.turn, q, set: (y) => { q.y = y; } })), ...[...M.TAPE_SPOTS, ...M.NOTES].map((q) => ({ ...q, box: small, turn: 0, set: (y) => { q.y = y; } })), ...M.SPOTS.map((q) => ({ x: q[0], z: q[1], y: q[2], box: small, turn: 0, set: (y) => { q[2] = y; } }))];
  for (const o of loose.filter((l) => l.y > 0.02).sort((a, b) => a.y - b.y)) {
    const under = M.PROPS.filter((q) => q !== o.q && !ON_WALL.test(q.id) && Math.hypot(q.x - o.x, q.z - o.z) < 4 && (q.y || 0) < o.y).flatMap((q) => props[q.id].map((part) => { const m = new THREE.Mesh(part.geo, skin); m.matrixWorld.copy(place(q)); return m; }));
    const a = o.turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), b = o.box, foot = o.y + b[1], steps = o.q?.id === 'mall_tree' ? [0.5] : [0.12, 0.5, 0.88]; let gap = foot; ray.far = foot + 0.05; // a tree stands on its trunk
    for (const u of steps) for (const v of steps) { const x = b[0] + (b[3] - b[0]) * u, z = b[2] + (b[5] - b[2]) * v; if (o.q?.id === 'mall_tree') ray.set(new V(o.x, foot + 0.05, o.z), down); else ray.set(new V(o.x + x * c + z * n, foot + 0.05, o.z - x * n + z * c), down); const hit = ray.intersectObjects(under, false)[0]; if (hit) gap = Math.min(gap, hit.distance - 0.05); }
    o.set(o.y - gap);
  }
}
function furniture(scene, props, glow) {
  const wall = (l) => { const to = [[0, 1], [0, -1], [1, 0], [-1, 0]], at = ([x, z]) => M.cell(Math.floor(l.x + x * 0.3), Math.floor(l.z + z * 0.3)); return to.find((d) => !at(d)) || to.find((d) => at(d).door) || to[1]; }; // or over a doorway
  const lamp = (l) => { const at = M.ROOMS[M.roomAt(l.x, l.z)]; if (l.kind !== 'e' && at.light) return { id: at.light[0], s: at.light[1], x: l.x, z: l.z, y: at.light[2] ?? at.high, glow: l.kind }; if (l.kind !== 'e') return { id: 'tube', x: l.x, z: l.z, y: at.high - 0.03, glow: l.kind }; const [dx, dz] = wall(l); return { id: 'industrial_wall_lamp', x: dx ? Math.round(l.x) : l.x, z: dz ? Math.round(l.z) : l.z, y: l.y, turn: Math.atan2(-dx, -dz) * 180 / Math.PI, glow: 'e' }; };
  const extra = [
    ...M.CLOCKS.map((c) => ({ id: 'wall_clock', s: 1.2, ...c })), ...M.ALARMS.map((a) => ({ id: 'fire_alarm', y: 1.5, ...a })),
    ...M.LAMPS.map(lamp),
    ...M.CAMS.map((c) => { const a = Math.atan2(c.to[0] - c.x, c.to[2] - c.z), x = Math.sin(a), z = Math.cos(a); let d = 0; while (d < 1 && M.roomAt(c.x - x * (d + 0.3), c.z - z * (d + 0.3))) d += 0.01; const up = d > 0.5; if (up) d = 0; return { id: 'security_camera_01', x: c.x - x * d, z: c.z - z * d, y: up ? M.cell(Math.floor(c.x), Math.floor(c.z)).high - 0.26 : c.y - 0.1, turn: a * 180 / Math.PI }; }), // back until its bracket is on the wall, or up to the ceiling
  ];
  const sets = {};
  for (const q of [...M.PROPS, ...extra]) (sets[`${q.id}|${q.glow ? M.roomAt(q.x + Math.sin((q.turn || 0) * Math.PI / 180) * 0.2, q.z + Math.cos((q.turn || 0) * Math.PI / 180) * 0.2) : M.roomAt(q.x, q.z)}|${q.glow || ''}`] ||= []).push(q);
  const own = {};
  for (const [k, list] of Object.entries(sets)) {
    const [id, room, lit_] = k.split('|');
    for (const [i, part] of props[id].entries()) {
      const mat = lit_ && /glass|^lamps/.test(part.mat.name) ? glow[lit_] : own[`${id}${i}`] ||= lit(part.mat.clone());
      const geo = part.geo.clone();
      geo.setAttribute('bake', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((q) => lightAt(q.x, (q.y || 0) + 0.5, q.z))), 3));
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((q, j) => m.setMatrixAt(j, place(q)));
      m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.room = room; scene.add(m);
    }
  }
  scene.add(blobs(M.PROPS.filter((q) => (q.y || 0) < 0.2 && SIZE[q.id][4] * q.s > 0.2)));
}
// Soft dark patches where things meet the floor
const blobMat = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 6, 32, 32, 32);
  q.addColorStop(0, 'rgba(0,0,0,.8)'); q.addColorStop(0.55, 'rgba(0,0,0,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
};
export function blobs(list) {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, blobMat(), list.length);
  list.forEach((q, i) => {
    const s = SIZE[q.id], k = q.s || 1, a = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), (q.turn || 0) * Math.PI / 180);
    const mid = new V((s[0] + s[3]) / 2 * k, 0, (s[2] + s[5]) / 2 * k).applyQuaternion(a);
    m.setMatrixAt(i, new THREE.Matrix4().compose(new V(q.x + mid.x, 0.006 + i % 7 * 0.0006, q.z + mid.z), a, new V((s[3] - s[0]) * k * 1.45 + 0.1, 1, (s[5] - s[2]) * k * 1.45 + 0.1)));
  });
  m.computeBoundingSphere(); m.renderOrder = 1; return m;
}

// ---------- fittings ----------
// fog with a lamp somewhere in it
const fog = (w, h, y0, k) => { const g = new THREE.PlaneGeometry(w, h, 12, 12), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const v = k * (0.16 + 0.84 * Math.exp(-(((p.getX(i) + 0.35) / (w * 0.34)) ** 2) - (((p.getY(i) - y0) / (h * 0.42)) ** 2))); c.push(v * 0.5, v * 0.62, v * 0.7); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); };
// Builds the current building into one group. `gone` takes it away again, off the graphics card too. What the next one shares is sent anew
export function build(world, props) {
  const scene = new THREE.Group(); world.add(scene);
  const W = { root: scene, gone() { world.remove(scene); scene.traverse((m) => { m.geometry?.dispose(); m.dispose?.(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) m.material?.[k]?.dispose(); }); }, glow: { e: new THREE.MeshBasicMaterial({ map: props.industrial_wall_lamp.find((p) => /glass/.test(p.mat.name)).mat.map }), m: new THREE.MeshBasicMaterial(), f: new THREE.MeshBasicMaterial() } };
  rooms(scene); settle(props); furniture(scene, props, W.glow);
  const box = (w, h, d, x, y, z, mat, turn = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const own = (x, y, z) => ({ value: new V(...lightAt(x, y, z)) });
  const std = (o, x, y, z) => lit(new THREE.MeshStandardMaterial(o), own(x, y, z));

  const steel = { color: '#8c8f8a', roughness: 0.35, metalness: 0.6 };
  // one downloaded fitting, lit for the place it hangs in
  const fit = (name, x, y, z, turn = 0, look = null) => { const g = new THREE.Group(), o = own(x + Math.sin(turn) * 0.3, y, z + Math.cos(turn) * 0.3); for (const p of props[name]) { const m = new THREE.Mesh(p.geo, lit(look ? new THREE.MeshStandardMaterial(look) : p.mat.clone(), o)); m.castShadow = m.receiveShadow = true; g.add(m); } g.position.set(x, y, z); g.rotation.y = turn; scene.add(g); return g; };
  const worn = { map: tex('wood_cabinet_worn_long', 'd'), normalMap: tex('wood_cabinet_worn_long', 'n'), roughnessMap: tex('wood_cabinet_worn_long', 'r') };

  // door frames, and a sign over each door
  const names = {};
  for (const [x0, z0, x1, z1, room] of M.DOORS) {
    const across = x1 - x0 + 1 === 2 && M.cell(x0 - 1, z0) === null, h = M.DOOR_HIGH; // `across`: you walk along z
    const cx = (x0 + x1 + 1) / 2, cz = (z0 + z1 + 1) / 2, deep = across ? z1 - z0 + 1 : x1 - x0 + 1, mat = std({ ...worn, color: '#8a7462' }, cx, 1.4, cz);
    for (const e of [-1, 1]) {
      const off = e * (deep / 2);
      for (const k of [-0.95, 0.95]) across ? box(0.1, h, 0.1, cx + k, h / 2, cz + off, mat) : box(0.1, h, 0.1, cx + off, h / 2, cz + k, mat);
      across ? box(2, 0.1, 0.1, cx, h - 0.05, cz + off, mat) : box(0.1, 0.1, 2, cx + off, h - 0.05, cz, mat);
      const bx = across ? cx : cx + e * (deep / 2 + 0.3), bz = across ? cz + e * (deep / 2 + 0.3) : cz;
      const here = M.roomAt(bx, bz), leads = M.roomAt(across ? cx : cx - e * (deep / 2 + 0.3), across ? cz - e * (deep / 2 + 0.3) : cz);
      if (leads && (M.ROOMS[here]?.way || here === 'lobby' || here === 'hall') && !M.ROOMS[leads].way) {
        const t = names[leads] ||= art.sign(M.ROOMS[leads].name);
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.225), std({ map: t, roughness: 0.7 }, bx, 2.5, bz));
        s.position.set(across ? cx : cx + e * (deep / 2 + 0.06), h + 0.14, across ? cz + e * (deep / 2 + 0.06) : cz); s.rotation.y = across ? (e > 0 ? 0 : Math.PI) : e * Math.PI / 2; scene.add(s);
      }
    }
  }

  // front doors, chained
  const fx = M.START.x; if (M.CROWD) { W.haze = new THREE.Group(); W.chain = new THREE.Group(); W.doors = [W.haze, W.chain]; } else {
  W.doors = [-1, 1].map((k) => { const h = new THREE.Group(); h.position.set(fx + k * 1.501, 0, 35.96); for (const n of [0.375, 1.125]) { const d = fit('door', fx, 1.4, 35.5, 0, { ...worn, color: '#a8604a' }); d.position.set(-k * n, 0, 0); h.add(d); } scene.add(h); return h; });
  W.haze = fog(3, 2.5, 0.35, 0.75); W.haze.position.set(fx, 1.25, 35.99); W.haze.rotation.y = Math.PI; W.haze.visible = false; scene.add(W.haze);
  W.chain = new THREE.Group(); W.chain.add(fit('chain', fx, 1.27, 35.87, Math.PI, steel), fit('chain', fx, 1.12, 35.86, Math.PI, steel), fit('padlock', fx, 0.94, 35.85, Math.PI, steel)); scene.add(W.chain); }

  // roller shutter: the sheet runs behind the wall above the opening
  for (const p of [...props.sheet, ...props.rails]) p.mat.color.set('#8f8373');
  W.shutters = M.EXITS.map((e) => { const k = e.south ? -1 : 1, turn = e.south ? Math.PI : 0; fit('rails', e.x, 0, e.z + 0.01 * k, turn); const night = fog(5, 3.4, 0.2, 0.7); night.position.set(e.x, 1.6, e.z - 2.3 * k); night.rotation.y = turn; scene.add(night); if (e.south) { const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex('garage_floor', 'd'), roughness: 1, emissive: '#1c252c' })); f.position.set(e.x, -0.002, e.z + 1.5); scene.add(f); } return fit('sheet', e.x, 1.5, e.z - 0.05 * k, turn); }); [W.shutter] = W.shutters;
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(14, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex('garage_floor', 'd'), roughness: 1, emissive: '#1c252c' })); yard.position.set(M.EXIT.x, -0.002, -2.5); scene.add(yard);
  // the outside wall, only ever seen in the ending
  const brick = new THREE.MeshStandardMaterial({ map: tex('damaged_plaster', 'd'), normalMap: tex('damaged_plaster', 'n'), roughness: 1 });
  for (const k of [-4.5, 4.5]) box(6, 6, 0.1, M.EXIT.x + k, 3, 1.9, brick); box(3, 3, 0.1, M.EXIT.x, 4.5, 1.9, brick);

  // intercom
  fit('intercom', M.INTERCOM.x, M.INTERCOM.y, M.INTERCOM.z, -Math.PI / 2);
  W.led = new THREE.Mesh(props.led[0].geo, new THREE.MeshBasicMaterial({ map: props.led[0].mat.map })); W.led.position.set(M.INTERCOM.x + 0.004, M.INTERCOM.y, M.INTERCOM.z); W.led.rotation.y = -Math.PI / 2; scene.add(W.led);

  // the pen
  W.pen = []; if (M.GLASS) {
  const gm = new THREE.MeshStandardMaterial({ color: '#24312e', transparent: true, opacity: 0.2, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const G = M.GLASS, pane = (w, x, z, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.7), gm); m.position.set(x, 1.5, z); m.rotation.y = turn; m.renderOrder = 3; scene.add(m); return m; };
  pane(G.z1 - G.z0, G.x, (G.z0 + G.z1) / 2, Math.PI / 2); W.pen = [pane(G.x - G.x0, (G.x + G.x0) / 2, G.z1, 0)];
  const bar = std({ color: '#5d6660', map: tex('rusty_metal_sheet', 'd'), normalMap: tex('rusty_metal_sheet', 'n'), roughness: 0.5, metalness: 0.4 }, G.x - 0.5, 1.5, 6);
  for (const z of [G.z0 + 0.04, (G.z0 + G.z1) / 2, G.z1]) box(0.09, 3.2, 0.09, G.x, 1.6, z, bar);
  box(0.09, 0.16, G.z1 - G.z0, G.x, 0.08, (G.z0 + G.z1) / 2, bar); box(G.x - G.x0, 0.09, 0.09, (G.x + G.x0) / 2, 2.9, G.z1, bar); for (const x of [G.x0 + 0.05, G.x0 + 2.75]) W.pen.push(box(0.07, 2.9, 0.07, x, 1.45, G.z1, bar)); }
  // the breakers of the big game: a light on each, red until it is on
  W.breakers = (M.BOXES || []).map((b) => { const m = new THREE.Mesh(props.led[0].geo, new THREE.MeshBasicMaterial({ map: props.led[0].mat.map, fog: false })), a = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([x, z]) => !M.roomAt(b.x - x * 0.5, b.z - z * 0.5)) || [0, 1]; m.scale.setScalar(2.2); m.position.set(b.x + a[0] * 0.12, b.y + 0.52, b.z + a[1] * 0.12); m.rotation.y = Math.atan2(a[0], a[1]); scene.add(m); return m; });

  // pictures. x, z, turn, which, width
  const P = art.posters(), ratio = [1, 587 / 468, 574 / 432, 1178 / 948];
  for (const [x, z, turn, i, w, y = 1.75] of M.PICS) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * ratio[i]), std({ map: P[i], color: '#cbbb98', roughness: 0.75 }, x + Math.sin(turn * Math.PI / 180) * 0.2, y, z + Math.cos(turn * Math.PI / 180) * 0.2));
    m.position.set(x, y, z); m.rotation.set(0, turn * Math.PI / 180, (x * 7 + z * 3) % 1 * 0.05 - 0.025, 'YXZ'); m.receiveShadow = true; scene.add(m);
  }
  const wallCats = art.mural();
  const mural = (x, y, z, turn, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 314 / 878), std({ map: wallCats, color: '#ead9ae', transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }, x + Math.sin(turn) * 0.3, y, z + Math.cos(turn) * 0.3)); m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); };
  for (const [x, z, y, turn, w] of M.MURALS) mural(x, y, z, turn * Math.PI / 180, w);
  for (const [x, z, y, turn, text] of M.SIGNS) { const a = turn * Math.PI / 180, m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), std({ map: art.sign(text), roughness: 0.7 }, x + Math.sin(a) * 0.3, y, z + Math.cos(a) * 0.3)); m.position.set(x, y, z); m.rotation.y = a; scene.add(m); }

  const ch = art.chalk();
  for (const q of M.PROPS.filter((p) => p.id === 'standing_chalkboard_01')) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95), std({ map: ch, transparent: true, roughness: 1 }, q.x, 1, q.z)); const a = q.turn * Math.PI / 180; m.position.set(q.x + Math.sin(a) * 0.2, 0.92, q.z + Math.cos(a) * 0.2); m.rotation.set(-0.22, a, 0, 'YXZ'); scene.add(m); }

  // framed photos
  for (const [x, z, turn, w, y] of M.MAPS[M.id].PHOTOS || []) {
    const a = turn * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a), h = w * 0.75, pic = texLoader.load('assets/art/group.webp'); pic.colorSpace = THREE.SRGBColorSpace; pic.anisotropy = 4;
    box(w + 0.16, h + 0.16, 0.05, x, y, z, std({ ...worn, color: '#a8825c' }, x + nx * 0.3, y, z + nz * 0.3), a); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: pic, color: '#7d7d7d', roughness: 1 }, x + nx * 0.3, y, z + nz * 0.3)); m.position.set(x + nx * 0.03, y, z + nz * 0.03); m.rotation.y = a; scene.add(m);
  }

  // notes and tapes
  const nt = art.note();
  for (const n of M.NOTES) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.308).rotateX(-Math.PI / 2), std({ map: nt, roughness: 0.9 }, n.x, n.y + 0.3, n.z)); m.position.set(n.x, n.y + 0.012, n.z); m.rotation.y = n.turn * Math.PI / 180; scene.add(m); }
  W.tapeMat = new THREE.MeshBasicMaterial({ color: '#ff5a2a' });
  W.makeTape = (t) => {
    const g = new THREE.Group(); for (const p of props.portable_cassette_player) { const m = new THREE.Mesh(p.geo, lit(p.mat.clone(), own(t.x, t.y + 0.3, t.z))); m.castShadow = true; g.add(m); }
    const l = new THREE.Mesh(props.led[0].geo, W.tapeMat); l.scale.setScalar(0.3); l.position.set(0.091, 0.05, 0.032); g.add(l);
    g.scale.setScalar(1.5); g.position.set(t.x, t.y + 0.05, t.z); g.rotation.set(-Math.PI / 2 + 0.15, 0, t.x * 5 % 1.2 - 0.6, 'YXZ'); scene.add(g); return g;
  };
  // things worth selling. Untouched ones catch the light now and then; tagged ones left on the floor carry a tag
  const tagPic = texLoader.load('assets/art/tag.webp'); tagPic.colorSpace = THREE.SRGBColorSpace; const tagGeo = new THREE.PlaneGeometry(0.07, 0.153);
  const glint = art.glint();
  // old torches with good batteries
  W.makeCell = (c) => { const g = new THREE.Group(), o = own(c.x, c.y + 0.2, c.z); for (const p of props.vintage_flashlight) { const m = new THREE.Mesh(p.geo, lit(p.mat.clone(), o)); m.castShadow = m.receiveShadow = true; g.add(m); } g.position.set(c.x, c.y, c.z); g.rotation.y = c.turn * Math.PI / 180; g.scale.setScalar(1.15); scene.add(g); return g; };
  // a weapon or a trap. `put` moves it and lights it for the new place
  W.makeGear = (id, s = 1) => { const g = new THREE.Group(), body = new THREE.Group(), o = { value: new V() }; g.add(body); for (const p of props[id]) { const m = new THREE.Mesh(p.geo, lit(p.mat.clone(), o)); m.name = p.mat.name; m.castShadow = m.receiveShadow = true; body.add(m); } body.scale.setScalar(s); g.visible = false; scene.add(g); let was = '';
    return { g, body, put(x, y, z) { g.position.set(x, y, z); const k = `${x.toFixed(1)},${z.toFixed(1)}`; if (k !== was) { was = k; o.value.set(...lightAt(x, y + 0.4, z)); } } }; };
  W.makeLoot = (l) => {
    const g = new THREE.Group(), o = own(l.x, l.y + 0.3, l.z), k = scale(l.kind), body = new THREE.Group(); body.scale.setScalar(k); body.position.y = lift(l.kind); g.add(body);
    for (const p of props[l.kind]) { const m = new THREE.Mesh(p.geo, lit(p.mat.clone(), o)); m.castShadow = m.receiveShadow = true; body.add(m); }
    const s = SIZE[l.kind], tag = new THREE.Mesh(tagGeo, lit(new THREE.MeshStandardMaterial({ map: tagPic, transparent: true, alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide }), o)); tag.position.set((s[0] + s[3]) / 2 * k, 0.1, s[5] * k + 0.03); tag.rotation.set(-0.35, 0, 0.3); g.add(tag);
    const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); star.position.set((s[0] + s[3]) / 2 * k, (s[4] - s[1]) * k * 0.8, s[5] * k); g.add(star);
    g.rotation.y = l.turn * Math.PI / 180; scene.add(g);
    const seed = (l.x * 7 + l.z * 3) % 4; let was = '';
    return { g, show(now, eye) {
      const d = Math.hypot(eye.x - l.x, eye.z - l.z); g.visible = l.at === 'here' && d < 14 && W.seen.has(M.roomAt(l.x, l.z)); if (!g.visible) return;
      const key = `${l.x},${l.z},${l.y}`; if (key !== was) { was = key; g.position.set(l.x, l.y, l.z); const b = lightAt(l.x, l.y + 0.3, l.z); o.value.set(b[0], b[1], b[2]); } tag.visible = !!l.tagged;
      const t = (now * 0.001 + seed) % 3.6, a = t < 0.5 ? Math.sin(t / 0.5 * Math.PI) : 0; star.visible = a > 0 && d < 9; star.scale.setScalar(0.05 + a * (0.1 + d * 0.012)); star.material.opacity = a * 0.7; star.material.rotation = t * 0.8;
    } };
  };
  if (M.CRATE) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.22), std({ map: art.sign('Sale crate'), roughness: 0.7 }, M.CRATE.x, 1.5, 2.3)); s.position.set(M.CRATE.x - 0.22, 1.5, 2.03); scene.add(s); }
  // everything else fixed belongs to the room it is in
  const by = {}; for (const m of scene.children) { if (!m.isMesh) continue; const r = m.userData.room || (m.isInstancedMesh ? null : M.roomAt(m.position.x, m.position.z)); if (r) (by[r] ||= []).push(m); }
  for (const p of W.pen) by.lab.splice(by.lab.indexOf(p), 1);
  // Draw only the rooms you can look into from here: rays across the plan, inside the camera's view. half: how far to
  // each side of `yaw` the picture reaches, in radians. Math.PI = look all round
  W.seen = new Set(Object.keys(M.ROOMS));
  W.cull = (x, z, yaw = 0, half = Math.PI) => {
    const seen = new Set([M.roomAt(x, z)]), n = Math.ceil(half * 172);
    for (let i = 0; i <= n; i++) { const a = yaw + half * (2 * i / n - 1), dx = -Math.sin(a) * 0.3, dz = -Math.cos(a) * 0.3; let px = x, pz = z; for (let k = 0; k < 130; k++) { px += dx; pz += dz; const r = M.roomAt(px, pz); if (!r) break; seen.add(r); } }
    for (const [r, list] of Object.entries(by)) { const on = seen.has(r); if (on !== W.seen.has(r)) for (const m of list) m.visible = on; }
    W.seen = seen;
  };
  // the piece of furniture that is not furniture
  W.fakeBake = { value: new V() }; W.fakes = {};
  for (const f of [...M.FAKES, { id: 'painted_wooden_chair_01' }]) if (!W.fakes[f.id]) { const g = new THREE.Group(); for (const p of props[f.id]) { const m = new THREE.Mesh(p.geo, lit(p.mat.clone(), W.fakeBake)); m.castShadow = m.receiveShadow = true; g.add(m); } g.visible = false; scene.add(g); W.fakes[f.id] = g; }

  // your kitchen, far away from the building
  W.home = new THREE.Group(); W.home.position.set(HOME.x, 0, HOME.z); W.home.visible = false; scene.add(W.home); if (M.CROWD) return W;
  const put = (id, x, z, turn, y = 0, s = 1) => { for (const p of props[id]) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; m.applyMatrix4(place({ x, z, turn, y, s })); W.home.add(m); } };
  const side = (geo, name, color, x, y, z, turn, rx) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(name, 'd'), color, roughness: 0.9 })); const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.5, u.getY(i) * 1.5); m.position.set(x, y, z); m.rotation.set(rx, turn, 0); m.receiveShadow = true; W.home.add(m); };
  side(new THREE.PlaneGeometry(6, 6), 'wood_floor_worn', '#9a7a60', 0, 0, 0, 0, -Math.PI / 2); side(new THREE.PlaneGeometry(6, 3), 'decrepit_wallpaper', '#b9c0a0', 0, 1.5, -2.2, 0, 0); side(new THREE.PlaneGeometry(6, 3), 'decrepit_wallpaper', '#b9c0a0', -2.2, 1.5, 0, Math.PI / 2, 0);
  put('round_wooden_table_01', 0, 0, 0, 0, 0.75); put('painted_wooden_chair_01', 0.95, -0.5, -65); put('painted_wooden_chair_01', -0.2, 1.05, 172); put('painted_wooden_chair_01', 0.3, -1.1, -8); put('tea_set_01', -0.1, -0.05, 30, 0.75, 0.6); put('wall_clock', 0.4, -2.17, 0, 1.9, 1.1); put('Shelf_01', -1.5, -2.05, 0);
  const keys = new THREE.Mesh(props.keys[0].geo, new THREE.MeshStandardMaterial(steel)); keys.position.set(0.2, 0.757, 0.3); keys.rotation.y = 0.6; W.home.add(keys);
  return W;
}
