// Pre-calculated lamp light. Every wall, floor and prop stores how much it gets from three groups of
// lamps (emergency, mains, failing), so a lit building costs nothing to draw and can still flicker.
import * as THREE from 'three';
import { LAMPS, ROOMS, sees, cell, roomAt } from './map.js';

export const groups = { uE: { value: new THREE.Color() }, uM: { value: new THREE.Color() }, uF: { value: new THREE.Color() } };
const ch = { e: 0, m: 1, f: 2 };

let ambient = {};
// once per building
export function relight() {
  ambient = {};
  for (const [id, r] of Object.entries(ROOMS)) {
    const [x0, z0, x1, z1] = r.at, area = (x1 - x0 + 1) * (z1 - z0 + 1), a = [0, 0, 0];
    for (const l of LAMPS) if (roomAt(l.x, l.z) === id) a[ch[l.kind]] += l.power * 2.6 / area;
    ambient[id] = a;
  }
}

export function lightAt(x, y, z, nx = 0, ny = 0, nz = 0) {
  const flat = !nx && !ny && !nz;
  const px = x + nx * 0.12, pz = z + nz * 0.12, room = cell(Math.floor(px), Math.floor(pz))?.room;
  const out = room ? [...ambient[room]] : [0, 0, 0];
  for (const l of LAMPS) {
    const dx = l.x - px, dy = l.y - y, dz = l.z - pz, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 130) continue;
    const d = Math.sqrt(d2) || 1e-3;
    const facing = flat ? 0.6 : Math.max(0, (dx * nx + dy * ny + dz * nz) / d * 0.85 + 0.15);
    if (facing <= 0 || !sees(px, pz, l.x, l.z)) continue;
    const fade = Math.max(0, 1 - d2 / 130);
    out[ch[l.kind]] += l.power * facing * 3.2 / (1.4 + d2) * fade;
  }
  return out;
}

// Teach a standard material to use the stored light. `own` = one value for the whole object (things that move).
export function lit(mat, own = null, extra = null) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, groups, own ? { uBake: own } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${own ? 'uniform vec3 uBake;' : 'attribute vec3 bake;'}\nvarying vec3 vBake;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBake = ${own ? 'uBake' : 'bake'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake; uniform vec3 uE, uM, uF;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float shade = 0.72 + 0.28 * dot(normal, up);
          totalEmissiveRadiance += diffuseColor.rgb * shade * (vBake.x * uE + vBake.y * uM + vBake.z * uF); }`);
    extra?.(s);
  };
  mat.customProgramCacheKey = () => `lit${own ? 'own' : ''}${extra ? extra.key : ''}`;
  return mat;
}
