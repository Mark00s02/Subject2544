// 2544, 2543 and the shop dummies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { lit, lightAt } from './light.js';
import * as M from './map.js';

const V = THREE.Vector3, SHELLS = 8;

// Plush: the same skin drawn several times, each a little further out, keeping only the hairs that reach that far.
const noise = { value: (() => { const n = 32, d = new Uint8Array(n ** 3).map(() => Math.random() * 256), t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return t; })() };
const open = { value: 0 };   // how far the mouth is open
// The mouth: a crescent between two curves on the front of the head. Same sums as mouthTop/mouthLow below.
const MOUTH = 'uniform float uOpen; float mouth(vec3 p) { float t = -.105 + 1.15 * p.x * p.x, l = t - (.062 + .2 * uOpen) * (1. - pow(p.x / .345, 2.)); return p.z < .05 || abs(p.x) > .345 ? 0. : smoothstep(0., .022, t - p.y) * smoothstep(0., .022, p.y - l); }';
const mouthTop = (x) => -0.105 + 1.15 * x * x, mouthLow = (x) => mouthTop(x) - (0.062 + 0.2 * open.value) * (1 - (x / 0.345) ** 2);

function plush(own, { density, length, body, skull = false }) {
  return Array.from({ length: SHELLS }, (_, i) => {
    const h = i / (SHELLS - 1);
    const extra = (s) => {
      Object.assign(s.uniforms, { uOpen: open, uN: noise, uH: { value: h }, uLen: { value: length }, uDen: { value: density } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uH, uLen; varying vec3 vP; varying vec3 vN0; ${skull ? MOUTH : ''}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN0 = normal; transformed += normal * uLen * uH;' + (skull ? ' transformed -= vec3(0., -.02, .17) * mouth(position);' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uH, uDen; varying vec3 vP; varying vec3 vN0; ${skull ? MOUTH : ''}
        precision highp sampler3D; uniform sampler3D uN; float n3(vec3 p) { return texture(uN, p / 32.).r; }`)
        .replace('#include <map_fragment>', `
          vec3 q = vP * uDen; float clump = n3(vP * uDen * .16);
          float strand = n3(q) * .65 + n3(q * 2.1) * .35;
          ${skull ? 'float gap = mouth(vP); if (uH > 0. && gap > .02) discard;' : ''}
          if (uH > 0. && strand < .22 + uH * .55 - clump * .12) discard;
          ${body ? 'float along = -vP.z * .62; float front = smoothstep(.15, .75, vN0.y) * smoothstep(5.3, 4.2, -vP.z) * smoothstep(1.9, 2.7, -vP.z) * (1. - smoothstep(.55, .95, abs(vP.x + 1.22)));'
    : 'float along = vP.y * 4. + abs(vP.x) * 2.; float front = smoothstep(-.02, -.16, vP.y) * smoothstep(.05, .2, vP.z);'}
          float stripe = smoothstep(.1, .5, sin(along * 6.3 + n3(vP * ${body ? '1.3' : '6.'}) * 3.4)) * (1. - front);
          vec3 fur = mix(vec3(.34, .135, .045), vec3(.075, .032, .016), stripe * .9); fur = mix(fur, vec3(.40, .32, .21), front);
          float dirt = n3(vP * ${body ? '.9' : '3.6'} + 4.); fur *= mix(.28, 1.1, smoothstep(.25, .7, dirt));
          diffuseColor.rgb = fur * (.35 + .75 * uH) * (.8 + .4 * strand);
          ${skull ? `float sock = min(length((vP - vec3(-.165, .12, .33)) * vec3(1., .85, .6)), length((vP - vec3(.175, .085, .33)) * vec3(1., .85, .6)));
          diffuseColor.rgb *= smoothstep(.075, .19, sock); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .004, .004), gap);` : ''}`);
    };
    extra.key = `plush${body}${skull}`;
    return lit(new THREE.MeshLambertMaterial(), own, extra);
  });
}

function catHead(own) {
  const g = new THREE.Group(), std = (o) => lit(new THREE.MeshStandardMaterial(o), own);
  const face = plush(own, { density: 170, length: 0.026, body: false, skull: true }), fur = plush(own, { density: 170, length: 0.026, body: false });
  const furry = (geo, at, mats) => mats.forEach((m, i) => { const o = new THREE.Mesh(geo, m); o.position.copy(at); o.castShadow = i === 0; o.userData.layer = i; g.add(o); });
  const R = [0.448, 0.392, 0.4], skull = new THREE.SphereGeometry(1, 56, 42); skull.rotateX(Math.PI / 2); skull.scale(...R); // pole to the front: more detail in the face
  { const p = skull.attributes.position, v = new V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const x of [-0.165, 0.175]) { const d = Math.hypot(v.x - x, (v.y - 0.1) * 0.85); if (v.z > 0) v.z -= 0.055 * Math.exp(-((d / 0.085) ** 2)); } if (v.z > 0) v.z += 0.05 * Math.exp(-((v.x / 0.14) ** 2) - (((v.y + 0.02) / 0.09) ** 2)); p.setXYZ(i, v.x, v.y, v.z); } skull.computeVertexNormals(); }
  furry(skull, new V(), face);
  for (const k of [-1, 1]) { const e = new THREE.ConeGeometry(0.14, k > 0 ? 0.34 : 0.27, 24, 8); e.scale(1, 1, 0.4); e.rotateZ(-k * (k > 0 ? 0.3 : 0.62)); furry(e, new V(k * 0.29, k > 0 ? 0.4 : 0.36, -0.04), fur); }
  const front = (x, y) => R[2] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2));
  // long, uneven teeth, more of them than a cat should have
  const ivory = [std({ color: '#b7a67c', roughness: 0.35 }), std({ color: '#8f7a4e', roughness: 0.4 })], teeth = [];
  for (let i = 0; i < 19; i++) for (const up of [true, false]) {
    const x = (i / 18 - 0.5) * 0.6 + (up ? 0 : 0.012), big = 1 - (x / 0.36) ** 2, l = (0.05 + (i * 7 + up * 3) % 5 * 0.009) * (0.45 + big * 0.75);
    const c = new THREE.ConeGeometry(0.0135, l, 7); c.translate(0, -l * 0.42, 0); if (!up) c.rotateX(Math.PI);
    const t = new THREE.Mesh(c, ivory[(i * 5 + up) % 3 ? 0 : 1]); t.rotation.set(up ? 0.12 : -0.12, x * 1.6, (i % 3 - 1) * 0.1); g.add(t); teeth.push({ t, x, up });
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), std({ color: '#1d0d0c', roughness: 0.22 })); nose.scale.set(1.35, 0.8, 0.7); nose.position.set(0, 0.0, 0.475); g.add(nose);
  // glass eyes with pinprick pupils; one was sewn back on by somebody in a hurry
  g.eyes = [];
  const white = std({ color: '#cbbd94', roughness: 0.1 }), black = new THREE.MeshStandardMaterial({ color: '#020202', roughness: 0.05 }), shine = new THREE.MeshBasicMaterial({ color: '#fff0c8' });
  for (const [x, y, r, pin] of [[-0.165, 0.115, 0.072, 0.17], [0.175, 0.083, 0.06, 0.24]]) {
    const e = new THREE.Group(); e.position.set(x, y, front(x, y) - 0.035);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), white));
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, 20, 8, 0, 6.3, 0, pin), black); p.rotation.x = Math.PI / 2; e.add(p);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), shine); s.position.set(r * 0.3, r * 0.4, r * 0.88); e.add(s);
    g.add(e); g.eyes.push(e);
  }
  const thread = new THREE.MeshStandardMaterial({ color: '#0d0907', roughness: 1 });
  for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.065, 5), thread); w.position.set(0.12 + i * 0.028, 0.008 - Math.abs(i - 2) * -0.006, front(0.17, 0.01) + 0.03); w.rotation.z = (i % 2 ? 0.25 : -0.3); g.add(w); }
  g.gape = (v) => { open.value = v; for (const { t, x, up } of teeth) { const y = up ? mouthTop(x) + 0.004 : mouthLow(x) - 0.004; t.position.set(x, y, front(x, y) - 0.012); } };
  g.gape(0.1); g.mouth = 0.1;
  return g;
}

export async function loadCreatures(scene) {
  const L = new GLTFLoader(), [cg, dg, og] = await Promise.all(['copycat', 'dummy', 'darsh'].map((n) => L.loadAsync(`assets/chars/${n}.glb`)));

  // ---- 2544 ----
  const own = { value: new V() }, root = new THREE.Group(), body = cg.scene; root.add(body); scene.add(root);
  let skin; body.traverse((o) => { if (o.isSkinnedMesh) skin = o; });
  skin.geometry.computeVertexNormals();
  const mats = plush(own, { density: 68, length: 0.1, body: true });
  skin.material = mats[0]; skin.castShadow = true; skin.frustumCulled = false;
  for (const m of mats.slice(1)) { const s = new THREE.SkinnedMesh(skin.geometry, m); s.bind(skin.skeleton, skin.bindMatrix); s.frustumCulled = false; s.userData.layer = mats.indexOf(m); s.position.copy(skin.position); s.quaternion.copy(skin.quaternion); s.scale.copy(skin.scale); skin.parent.add(s); }
  body.scale.multiplyScalar(0.375);
  const mixer = new THREE.AnimationMixer(body), acts = {};
  for (const clip of cg.animations) {
    // keep it walking on the spot: take the drift out of the hips
    for (const t of clip.tracks) if (/Hips\.position$/.test(t.name)) { const n = t.times.length, a = t.values; for (let k = 0; k < 3; k++) { const d = a[(n - 1) * 3 + k] - a[k]; for (let i = 0; i < n; i++) a[i * 3 + k] -= d * t.times[i] / t.times[n - 1]; } }
    acts[clip.name] = mixer.clipAction(clip);
  }
  acts.idle.play(); mixer.setTime(0.5); root.updateMatrixWorld(true);
  const floor = new THREE.Box3(); skin.computeBoundingBox(); floor.copy(skin.boundingBox).applyMatrix4(skin.matrixWorld);
  body.position.y -= floor.min.y; const mid = floor.getCenter(new V()); body.position.x -= mid.x; body.position.z -= mid.z; root.updateMatrixWorld(true);
  const bone = skin.skeleton.bones.find((b) => /Head$/.test(b.name)), hp = bone.getWorldPosition(new V());
  const head = catHead(own); head.position.copy(hp).add(new V(0, 0.16, 0.16)); head.scale.setScalar(1.12); scene.add(head); bone.attach(head);
  const neck = skin.skeleton.bones.find((b) => /Neck$/.test(b.name)), collar = new THREE.Group(), np = neck.getWorldPosition(new V());
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 10, 36), lit(new THREE.MeshStandardMaterial({ color: '#7d1d16', roughness: 0.5 }), own)); band.rotation.x = Math.PI / 2 - 0.5; collar.add(band);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 14), lit(new THREE.MeshStandardMaterial({ color: '#5d4a22', roughness: 0.42, metalness: 0.5 }), own)); bell.position.set(0, -0.23, 0.33); collar.add(bell);
  collar.position.copy(np).add(new V(0, -0.02, 0.08)); scene.add(collar); neck.attach(collar);
  let now = 'idle';
  const cat = {
    root, head, own,
    // fewer layers of fur when it is far away
    detail(d) { const step = d < 4.5 ? 1 : d < 9 ? 2 : 4; if (step !== this.step) { this.step = step; root.traverse((o) => { if (o.userData.layer) o.visible = o.userData.layer % step === 1 % step || o.userData.layer === SHELLS - 1; }); } },
    act(name, speed = 1, fade = 0.25) { const a = acts[name]; a.timeScale = speed; if (now === name) return; acts[now].fadeOut(fade); a.reset().fadeIn(fade).play(); now = name; },
    update(dt, jaw) { mixer.update(dt); if (Math.abs(jaw - head.mouth) > 0.002) { head.mouth += (jaw - head.mouth) * Math.min(1, dt * 12); head.gape(head.mouth); } },
  };

  // ---- dummies ----
  dg.scene.traverse((m) => { if (m.isMesh) m.geometry.computeVertexNormals(); });
  const dummies = M.DUMMIES.map(([x, z], i) => {
    const o = cloneRig(dg.scene), b = { value: new V() }, mix = new THREE.AnimationMixer(o);
    o.traverse((m) => { if (m.isMesh) { const joint = /Joint/.test(m.material.name); m.material = lit(new THREE.MeshStandardMaterial({ color: joint ? '#2b2622' : ['#75664d', '#65563f', '#7d705a'][i % 3], roughness: joint ? 0.8 : 0.42 }), b); m.castShadow = true; m.frustumCulled = false; } });
    const a = mix.clipAction(dg.animations.find((c) => c.name === 'Zombie_Walk_Fwd_Loop')); a.play(); mix.setTime(i * 0.37);
    if (i % 2) o.scale.set(0.96, 1.06, 0.96); o.position.set(x, 0, z); scene.add(o);
    return { o, mix, own: b };
  });

  // ---- 2543, who does not move ----
  const other = og.scene, ob = { value: new V(...lightAt(M.OTHER.x, 1, M.OTHER.z)) }, om = new THREE.AnimationMixer(other);
  other.traverse((m) => { if (m.isMesh) { m.material = lit(new THREE.MeshStandardMaterial({ map: m.material.map, roughness: 0.55 }), ob); m.castShadow = true; m.frustumCulled = false; } });
  om.clipAction(og.animations[0]).play(); om.setTime(0.1); other.scale.multiplyScalar(0.33); other.updateMatrixWorld(true);
  const bb = new THREE.Box3(); other.traverse((m) => { if (m.isSkinnedMesh) { m.computeBoundingBox(); bb.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
  const holder = new THREE.Group(); holder.add(other); other.position.y -= bb.min.y; holder.position.set(M.OTHER.x, 0, M.OTHER.z); holder.rotation.y = -Math.PI / 2; scene.add(holder);
  return { cat, dummies, other: { mix: om, o: holder } };
}
