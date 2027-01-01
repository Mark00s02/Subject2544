// 2544, 2543 and the shop dummies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { lit, lightAt } from './light.js';
import * as M from './map.js';
import { glint, nametag } from './art.js';

export const SUITS = ['#8f6a08', '#1f4a6e', '#6c706e', '#33562a', '#43305e'], INK = ['#f0b94a', '#7fbfe8', '#eef0ea', '#a3d676', '#c3a5ee'];

const V = THREE.Vector3, SHELLS = 8;

// Plush: the same skin drawn several times, each a little further out, keeping only the hairs that reach that far.
const noise = { value: (() => { const n = 32, d = new Uint8Array(n ** 3).map(() => Math.random() * 256), t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return t; })() };
const open = { value: 0 };   // how far the jaw is swung, in radians
const JAW = [0, -0.17325, -0.077], swing = (v) => -0.2 + v * 0.62;   // the hinge, and jaw 0..1 to an angle
const fur = { value: null };   // a photo of real tiger fur, set when loading

// `head`: the face model carries what each point is in its colours: r inside the mouth, g nose, b moves with the jaw
function plush(own, { density, length, head = false }) {
  return Array.from({ length: SHELLS }, (_, i) => {
    const h = i / (SHELLS - 1);
    const extra = (s) => {
      Object.assign(s.uniforms, { uOpen: open, uFur: fur, uN: noise, uH: { value: h }, uLen: { value: length }, uDen: { value: density } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uH, uLen, uOpen; varying vec3 vP; varying vec3 vN0; ${head ? 'attribute vec4 color; varying vec3 vPart;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position; vN0 = normal; transformed += normal * uLen * uH;${head ? `
          vPart = color.rgb; { float a = uOpen * color.b, c = cos(a), n = sin(a); vec3 j = vec3(${JAW}), q = transformed - j; transformed = j + vec3(q.x, c * q.y - n * q.z, n * q.y + c * q.z); }` : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uH, uDen; uniform sampler2D uFur; varying vec3 vP; varying vec3 vN0; ${head ? 'varying vec3 vPart;' : ''}
        precision highp sampler3D; uniform sampler3D uN; float n3(vec3 p) { return texture(uN, p / 32.).r; }`)
        .replace('#include <map_fragment>', `
          vec3 q = vP * uDen; float clump = n3(vP * uDen * .16);
          float strand = n3(q) * .65 + n3(q * 2.1) * .35;
          ${head ? 'float bare = max(smoothstep(.25, .6, vPart.r), smoothstep(.45, .7, vPart.g)); bare = max(bare, 1. - smoothstep(.066, .1, length(vec3(abs(vP.x) - .166, vP.y - .174, vP.z - .16)))); if (uH > 0. && bare > .1 + uH * .5) discard;' : ''}
          if (uH > 0. && strand < .22 + uH * .55 - clump * .12) discard;
          // the photo has the spine running along its middle, so it is laid along the back and down the nose
          ${head ? 'vec2 at = vec2((vP.y - vP.z * .8) * .95, .47 + vP.x * .8); float front = smoothstep(-.1, -.2, vP.y) * smoothstep(.12, .3, vP.z);'
    : 'float side = vP.x + 1.22; vec2 at = vec2(vP.z * .28, .47 + side * .24 + vP.y * sign(side) * .1); float front = smoothstep(.15, .75, vN0.y) * smoothstep(5.3, 4.2, -vP.z) * smoothstep(1.9, 2.7, -vP.z) * (1. - smoothstep(.55, .95, abs(side)));'}
          vec3 coat = texture2D(uFur, at).rgb; coat = mix(vec3(dot(coat, vec3(.4, .5, .1))), coat, .8) * .62;
          coat = mix(coat, vec3(.40, .32, .21), front * .75);
          float dirt = n3(vP * ${head ? '3.6' : '.9'} + 4.); coat *= mix(.28, 1.1, smoothstep(.25, .7, dirt));
          diffuseColor.rgb = coat * (.35 + .75 * uH) * (.8 + .4 * strand);
          ${head ? 'if (uH == 0.) diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.03, .011, .01), max(smoothstep(.45, .7, vPart.g), bare * step(vPart.r, .2))), vec3(.11, .014, .012) * (.6 + .5 * clump), smoothstep(.25, .6, vPart.r));' : ''}`);
    };
    extra.key = `plush${head}`;
    return lit(new THREE.MeshLambertMaterial(), own, extra);
  });
}

// The head: a downloaded tiger, with the teeth of a downloaded human skull
function catHead(own, model) {
  const g = new THREE.Group(), jaw = new THREE.Group(), part = Object.fromEntries(model.children.map((m) => [m.name, m]));
  const dress = (m, o) => { m.material = lit(new THREE.MeshStandardMaterial({ map: m.material.map, ...o }), own); m.castShadow = true; return m; };
  plush(own, { density: 170, length: 0.022, head: true }).forEach((m, i) => { const o = new THREE.Mesh(part.face.geometry, m); o.castShadow = i === 0; o.userData.layer = i; g.add(o); });
  g.eyes = [part.eye0, part.eye1].map((e) => { e.scale.setScalar(1.42); e.position.z += 0.012; return dress(e, { roughness: 0.08 }); });
  jaw.position.set(...JAW); part.lower.position.set(...JAW).negate(); jaw.add(dress(part.lower, { color: '#d9c9a0', roughness: 0.3 }));
  g.add(...g.eyes, dress(part.upper, { color: '#d9c9a0', roughness: 0.3 }), jaw);
  g.collar = new THREE.Group(); g.collar.add(dress(part.collar, { color: '#a3261b', roughness: 0.55 }), dress(part.bell, { color: '#8a6a2c', roughness: 0.4, metalness: 0.5 }));
  g.gape = (v) => { open.value = jaw.rotation.x = swing(v); };
  g.gape(0.1); g.mouth = 0.1;
  return g;
}

// The other two came with everything they need: skin, bones and movements
const BEASTS = { squirrel: { size: 0.6, head: 'Head', pace: 5.2, slowest: 0.5 }, hush: { size: 0.95, head: 'mixamorigHead', pace: 1.7, slowest: 0.8 }, wren: { size: 1.08, head: 'mixamorigHead', pace: 1.5, slowest: 0.8 } };
async function loadBeast(scene, kind) {
  const how = BEASTS[kind], file = await new GLTFLoader().loadAsync(`assets/chars/${kind}.glb`), own = { value: new V() }, root = new THREE.Group(), body = file.scene, mixer = new THREE.AnimationMixer(body), acts = {}; root.add(body); body.scale.multiplyScalar(how.size);
  body.traverse((m) => { if (!m.isMesh) return; const { map, normalMap, roughness, color, name } = m.material, hairy = name === 'face'; m.material = lit(new THREE.MeshStandardMaterial({ map, normalMap, roughness, color, alphaTest: hairy ? 0.4 : 0, side: hairy ? THREE.DoubleSide : THREE.FrontSide }), own); if (name === 'gown') { normalMap.repeat.set(7, 7); normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping; } m.castShadow = true; m.frustumCulled = false; });
  for (const clip of file.animations) acts[clip.name] = mixer.clipAction(clip);
  acts.idle.play(); mixer.setTime(0.1); root.updateMatrixWorld(true); const low = new THREE.Box3(); body.traverse((m) => { if (m.isSkinnedMesh) { m.computeBoundingBox(); low.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); body.position.y -= low.min.y;
  const head = body.getObjectByName(how.head); head.eyes = []; root.visible = false; scene.add(root); let now = 'idle';
  return { root, head, own, pace: how.pace, slowest: how.slowest, detail() {},
    act(name, speed = 1, fade = 0.2) { const a = acts[name] || acts.idle; a.timeScale = speed; if (now === name) return; (acts[now] || acts.idle).fadeOut(fade); a.reset().fadeIn(fade).play(); now = name; }, update(dt) { mixer.update(dt); } };
}

export async function loadCreatures(scene) {
  const L = new GLTFLoader(), [cg, dg, og, hg, wg, fg] = await Promise.all(['copycat', 'dummy', 'darsh', 'head', 'crew', '../props/vintage_flashlight'].map((n) => L.loadAsync(`assets/chars/${n}.glb`)));
  fur.value = await new THREE.TextureLoader().loadAsync('assets/tex/tiger_fur.webp'); fur.value.colorSpace = THREE.SRGBColorSpace; fur.value.wrapS = fur.value.wrapT = THREE.MirroredRepeatWrapping; fur.value.anisotropy = 4;

  // ---- 2544 ----
  const own = { value: new V() }, root = new THREE.Group(), body = cg.scene; root.add(body); scene.add(root);
  let skin; body.traverse((o) => { if (o.isSkinnedMesh) skin = o; });
  skin.geometry.computeVertexNormals();
  const mats = plush(own, { density: 68, length: 0.1 });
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
  const head = catHead(own, hg.scene); head.position.copy(hp).add(new V(0, 0.16, 0.16)); head.scale.setScalar(1.12); scene.add(head); bone.attach(head);
  // the body came with a head of its own: drop what sits inside the new one, or it shows in the open mouth
  root.updateMatrixWorld(true); {
    const at = head.localToWorld(new V(0, -0.12, 0.12)), v = new V(), g = skin.geometry, ix = g.index.array;
    const inside = Uint8Array.from({ length: g.attributes.position.count }, (_, i) => skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).distanceTo(at) < 0.46);
    const keep = []; for (let i = 0; i < ix.length; i += 3) if (!(inside[ix[i]] && inside[ix[i + 1]] && inside[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    g.setIndex(keep);
  }
  const neck = skin.skeleton.bones.find((b) => /Neck$/.test(b.name)), collar = head.collar, np = neck.getWorldPosition(new V());
  head.collar.children[0].rotation.x = 0.5; head.collar.children[1].position.set(0, -0.24, 0.4);
  collar.position.copy(np).add(new V(0, -0.2, 0.08)); scene.add(collar); neck.attach(collar);
  let now = 'idle';
  const cat = {
    root, head, own, pace: 3.1, slowest: 0,
    // fewer layers of fur when it is far away
    detail(d) { const step = d < 4.5 ? 1 : d < 9 ? 2 : 4; if (step !== this.step) { this.step = step; root.traverse((o) => { if (o.userData.layer) o.visible = o.userData.layer % step === 1 % step || o.userData.layer === SHELLS - 1; }); } },
    act(name, speed = 1, fade = 0.25) { name = { run: 'Giant Run', attack: 'Right Punch' }[name] || (acts[name] ? name : 'idle'); const a = acts[name]; a.timeScale = speed; if (now === name) return; acts[now].fadeOut(fade); a.reset().fadeIn(fade).play(); now = name; },
    update(dt, jaw) { mixer.update(dt); if (Math.abs(jaw - head.mouth) > 0.002) { head.mouth += (jaw - head.mouth) * Math.min(1, dt * 12); head.gape(head.mouth); } },
  };

  // ---- dummies ----
  dg.scene.traverse((m) => { if (m.isMesh) m.geometry.computeVertexNormals(); });
  const doll = (i) => {
    const o = cloneRig(dg.scene), b = { value: new V() }, mix = new THREE.AnimationMixer(o);
    o.traverse((m) => { if (m.isMesh) { const joint = /Joint/.test(m.material.name); m.material = lit(new THREE.MeshStandardMaterial({ color: joint ? '#2b2622' : ['#75664d', '#65563f', '#7d705a'][i % 3], roughness: joint ? 0.8 : 0.42 }), b); m.castShadow = true; m.frustumCulled = false; } });
    const a = mix.clipAction(dg.animations.find((c) => c.name === 'Zombie_Walk_Fwd_Loop')); a.play(); mix.setTime(i * 0.37);
    if (i % 2) o.scale.set(0.96, 1.06, 0.96); scene.add(o);
    return { o, mix, own: b, seat: -1 };
  }, dummies = Array.from({ length: Math.max(...Object.values(M.MAPS).map((m) => m.DUMMIES.length)) }, (_, i) => doll(i));

  // ---- 2543, who does not move ----
  const other = og.scene, ob = { value: new V() }, om = new THREE.AnimationMixer(other);
  other.traverse((m) => { if (m.isMesh) { m.material = lit(new THREE.MeshStandardMaterial({ map: m.material.map, roughness: 0.55 }), ob); m.castShadow = true; m.frustumCulled = false; } });
  om.clipAction(og.animations[0]).play(); om.setTime(0.1); other.scale.multiplyScalar(0.33); other.updateMatrixWorld(true);
  const bb = new THREE.Box3(); other.traverse((m) => { if (m.isSkinnedMesh) { m.computeBoundingBox(); bb.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
  const holder = new THREE.Group(); holder.add(other); other.position.y -= bb.min.y; scene.add(holder);
  // ---- the crew: one hazard suit, five colours ----
  const cloth = await new THREE.TextureLoader().loadAsync('assets/tex/coverall_n.webp'); cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.repeat.set(2.2, 2.2); cloth.anisotropy = 4;
  const beam = glint(), suit = (i) => {
    const color = SUITS[i % SUITS.length]; let ink = INK[i % INK.length]; const cloths = [];
    const o = new THREE.Group(), body = cloneRig(wg.scene), b = { value: new V() }, mix = new THREE.AnimationMixer(body), acts = {}; o.add(body); body.scale.multiplyScalar(0.93);
    body.traverse((m) => { if (m.isMesh) { m.material = lit(new THREE.MeshStandardMaterial({ map: m.material.map, color, roughness: 0.7, normalMap: cloth, normalScale: new THREE.Vector2(3.2, 3.2) }), b); cloths.push(m.material); m.castShadow = true; m.frustumCulled = false; } });
    for (const c of wg.animations) acts[c.name] = mix.clipAction(c); acts.Down.setLoop(THREE.LoopOnce).clampWhenFinished = true; acts.Idle.play();
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); scene.add(tag);
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: beam, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, color: '#ffe2b4' })); lamp.scale.setScalar(0.16); lamp.position.z = -0.17;
    const held = new THREE.Group(), stick = fg.scene.clone(), hand = body.getObjectByName('handR'); stick.traverse((m) => { if (m.isMesh) { m.material = lit(m.material.clone(), b); m.castShadow = true; } }); stick.rotation.y = Math.PI; stick.position.y = -0.07; held.add(stick, lamp); o.add(held);
    o.traverse((m) => { m.frustumCulled = false; }); tag.frustumCulled = false; o.visible = tag.visible = false; scene.add(o); // drawn once while loading, wherever they stand
    let is = 'Idle', named = '';
    return { o, tag, lamp, held, own: b, walked: 0, seat: i,
      // the big game: this body is somebody else now
      wear(seat) { this.seat = seat; this.at = null; this.speed = 0; ink = INK[seat % INK.length]; named = ''; for (const m of cloths) m.color.set(SUITS[seat % SUITS.length]); },
      hold(pitch) { o.updateMatrixWorld(true); hand.getWorldPosition(held.position); o.worldToLocal(held.position); held.position.y -= 0.07; held.rotation.x = Math.max(-0.7, Math.min(0.7, pitch)); },
      name(text) { if (text === named) return; named = text; tag.material.map?.dispose(); tag.material.map = nametag(text, ink); tag.material.needsUpdate = true; },
      act(name, speed) { acts[name].timeScale = speed; if (name === is) return; acts[is].fadeOut(0.2); acts[name].reset().fadeIn(0.2).play(); is = name; }, update: (dt) => mix.update(dt) };
  }, crew = SUITS.map((_, i) => suit(i));
  const wren = await loadBeast(scene, 'wren'), cats = { copycat: cat, wren };
  return { cat, cats, wren, dummies, crew, more(n) { while (crew.length < n) crew.push(suit(crew.length)); while (dummies.length < n) dummies.push(doll(dummies.length)); },
    async fetch(kind) { cats[kind] ||= await loadBeast(scene, kind); }, use(kind) { for (const c of Object.values(cats)) c.root.visible = false; this.cat = cats[kind]; },
    other: { mix: om, o: holder, home() { holder.visible = M.STORY.beast === 'copycat'; holder.position.set(M.OTHER.x, 0, M.OTHER.z); holder.rotation.y = -Math.PI / 2; ob.value.set(...lightAt(M.OTHER.x, 1, M.OTHER.z)); } } };
}
