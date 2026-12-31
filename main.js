import * as THREE from 'three';
import * as M from './map.js';
import * as G from './game.js';
import * as A from './audio.js';
import { groups, lightAt } from './light.js';
import { loadProps, build } from './world.js';
import { loadCreatures } from './creatures.js';
import { SCENES, smooth } from './scenes.js';

const $ = (id) => document.getElementById(id), V = THREE.Vector3;
const TEST = new URLSearchParams(location.search).has('test');
const set = Object.assign({ mouse: 1, vol: 0.8, bright: 1 }, JSON.parse(localStorage.getItem('subject2544') || '{}'));

// ---------- picture ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#020303'); scene.fog = new THREE.FogExp2('#020303', 0.045);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 45); scene.add(camera);
const sky = new THREE.HemisphereLight('#7f93a0', '#2a211b', 0.09); scene.add(sky);
const torch = new THREE.SpotLight('#ffe2b4', 0, 24, 0.5, 0.65, 1.5);
torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = 0.15; torch.shadow.camera.far = 20; torch.shadow.bias = -0.0015; torch.shadow.normalBias = 0.02; scene.add(torch, torch.target);
const spill = new THREE.PointLight('#ffdcae', 0, 5, 1.6); scene.add(spill);

const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
const post = new THREE.ShaderMaterial({
  uniforms: { map: { value: target.texture }, time: { value: 0 }, bright: { value: 1 }, cam: { value: 0 }, fear: { value: 0 }, fade: { value: 1 }, res: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float time, bright, cam, fear, fade; uniform vec2 res;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main() {
      vec2 p = u, c = u - .5; float r = dot(c, c);
      p = .5 + c * (1. + r * (.06 * cam + .05 * fear) - .02 * cam);
      p.x += cam * (step(.985, h(vec2(floor(u.y * 90.), floor(time * 14.)))) * .012 + sin(u.y * 700.) * .0004);
      float s = (.0012 + .004 * fear + .0012 * cam) * (.4 + r * 4.);
      vec3 a = vec3(texture2D(map, p + c * s).r, texture2D(map, p).g, texture2D(map, p - c * s).b);
      // a little glow round bright things
      vec3 g = vec3(0.); for (int i = 0; i < 6; i++) { float t = float(i) * 1.047; g += max(texture2D(map, p + vec2(cos(t), sin(t) * 1.7) * .008).rgb - .8, 0.); } a += min(g * .05, .4);
      a = film(a * 1.15 * bright); a = pow(a, vec3(1. / 2.2));
      float l = dot(a, vec3(.3, .59, .11)); a = mix(a, mix(vec3(l), a, .86), 1.);
      if (cam > .5) { a = vec3(l * 1.25 + .035) * vec3(.80, 1., .86); a *= .86 + .14 * sin(u.y * res.y * 1.6); }
      a += (h(u * res + fract(time) * 91.) - .5) * (.055 + .06 * cam) * (1.1 - l * .6);
      a *= 1. - r * (1.15 + fear * .9); gl_FragColor = vec4(a * fade, 1.);
    }`, depthTest: false, depthWrite: false,
});
const screen = new THREE.Scene(), screenCam = new THREE.Camera(); screen.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), { frustumCulled: false }));

let sharp = 0.8;
function size() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  target.setSize(Math.max(2, Math.round(w * sharp)), Math.max(2, Math.round(h * sharp))); post.uniforms.res.value.set(target.width, target.height); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', size); size();
function draw() { renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(screen, screenCam); }

// dust in the torch beam
const dust = (() => {
  const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (Math.random() - 0.5) * 7;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { at: { value: new V() }, dir: { value: new V() }, on: { value: 0 }, t: { value: 0 } },
    vertexShader: `uniform vec3 at, dir; uniform float on, t; varying float a; void main() { vec3 q = position + vec3(sin(t * .13 + position.y * 3.), t * -.03, cos(t * .11 + position.x * 3.)) * .35; q = mod(q - at + 3.5, 7.) - 3.5; float d = length(q); a = on * smoothstep(.86, .97, dot(q / d, dir)) * smoothstep(3.5, 2., d) * smoothstep(.3, .8, d); vec4 v = viewMatrix * vec4(q + at, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 5. / -v.z; }`,
    fragmentShader: 'varying float a; void main() { gl_FragColor = vec4(vec3(.5, .42, .3) * a * .5 * smoothstep(.5, .1, length(gl_PointCoord - .5)), 1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); return o;
})();

// ---------- state ----------
let g = G.newGame(), W, C, tapes = [], mode = 'menu', camNo = 0, bob = 0, eye = 1.62, dark = 0, scare = null, fear = 0, last = performance.now(), lineEnd = 0, goalText = '', goalAt = 0, lampKick = 0, roll = 0, twitch = 0, prop = null, film = null, soon = null;
const keys = new Set(), input = { forward: 0, side: 0, run: false, crouch: false };
const loops = {};
const show = (id, on) => { $(id).hidden = !on; };
const say = (text, secs = 6) => { $('line').textContent = text; lineEnd = performance.now() + secs * 1000; };

function lineUpTapes() { for (const t of tapes) scene.remove(t); tapes = g.tapes.map((t) => { const o = W.makeTape(t); o.visible = !t.got; return o; }); }
function fresh() {
  g = G.newGame(); lineUpTapes(); film = soon = null; played.clear(); $('line').textContent = '';
  W.shutter.position.y = 1.5; goalText = ''; camNo = 0; scare = null; dark = 0; post.uniforms.fade.value = 0;
  loops.box?.stop(); loops.box = null; loops.motor?.stop(); loops.motor = null;
}

// ---------- cutscenes ----------
const played = new Set();
function cut(names, after) {
  const shots = names.flatMap((n) => SCENES[n]), done = new Set(), box = {};
  names.forEach((n) => played.add(n)); keys.clear(); soon = null;
  for (const k of ['drone', 'heart', 'chase']) loops[k]?.vol(0);
  film = {
    shots, i: -1, t: 0, age: 0, after, cat: null, lamps: null, dark: false, W, C, g,
    play: (n, o = {}) => A.play(n, o), once: (k, when) => { k += film.i; if (!when || done.has(k)) return false; done.add(k); return true; },
    music: (on = true) => { box.m?.stop(); box.m = on ? A.play('musicbox', { loop: true, vol: 0.45, rate: 0.8 }) : null; },
    doors: (a) => { W.doors[0].rotation.y = a; W.doors[1].rotation.y = -a; W.haze.visible = a > 0.01; W.chain.visible = a < 0.01; },
    pen: (on) => { for (const p of W.pen) p.visible = on; }, shutter: (k) => { W.shutter.position.y = 1.5 + k * 2.75; }, home: (on) => { W.home.visible = on; },
    dummy: (i, x, z, yaw) => { const d = g.dummies[i]; if (x === undefined) { [d.x, d.z] = d.home; d.yaw = i * 1.7; } else Object.assign(d, { x, z, yaw }); },
    other: (x, z, turn) => { C.other.o.position.set(x, 0, z); C.other.o.rotation.y = turn; },
  };
  mode = 'scene'; document.body.classList.add('film'); show('hud', true); show('slats', false); show('cam', false); $('prompt').replaceChildren(); $('prompt').dataset.t = ''; nextShot();
}
function nextShot() {
  if (++film.i >= film.shots.length) { endFilm(); return; }
  const s = film.shots[film.i]; film.t = 0; $('line').textContent = s.line || ''; s.start?.(film);
}
// Also how a scene is skipped, so everything it moved is put back here
function endFilm() {
  const f = film; f.music(false); f.doors(0); f.pen(!g.power); f.home(false); f.shutter(g.opening ? g.shutter : 0); f.other(M.OTHER.x, M.OTHER.z, -Math.PI / 2); if (!g.power) f.dummy(0);
  film = null; document.body.classList.remove('film'); $('line').textContent = ''; mode = 'play'; keys.clear(); torch.intensity = 0; fear = 0; post.uniforms.fade.value = 0; f.after?.();
}
function filmLook(dt) {
  film.t += dt; film.age += dt; if (film.t >= film.shots[film.i].secs) { nextShot(); if (!film) return false; }
  const s = film.shots[film.i], k = smooth(film.t / s.secs), mix = (a, b) => new V(...a).lerp(new V(...(b || a)), k), at = mix(s.cam, s.to), look = mix(s.look, s.lookTo); s.every?.(film, film.t, dt);
  const sway = s.vhs ? 0 : 0.006, a = film.age; camera.position.copy(at); camera.lookAt(look.x + Math.sin(a * 1.1) * sway * 3, look.y + Math.sin(a * 1.7) * sway * 2, look.z); camera.rotateZ(Math.sin(a * 0.8) * sway);
  if (camera.fov !== 55) { camera.fov = 55; camera.updateProjectionMatrix(); }
  const l = s.light; torch.position.copy(l ? new V(...l.at) : at.clone().add(new V(0.15, 0.25, 0))); torch.target.position.copy(l ? new V(...l.to) : look); torch.angle = l?.wide || 0.55; torch.color.set(s.vhs ? '#dff5e4' : '#ffe2b4');
  torch.intensity = film.dark ? 0 : l ? l.power : s.power ?? 12; spill.intensity = film.dark || !l ? 0 : 1.2; spill.position.copy(torch.position); post.uniforms.cam.value = s.vhs ? 1 : 0; dust.material.uniforms.on.value = 0;
  A.listen(camera.position.x, camera.position.y, camera.position.z, look.x - at.x, look.z - at.z);
  return s;
}

// ---------- menus ----------
function toMenu(first) { mode = 'menu'; show('menu', true); show('hud', false); show('slats', false); $('play').textContent = first ? 'Go in' : 'Carry on'; $('restart').hidden = first; $('blurb').textContent = first ? 'The toy that says what you say.' : 'Paused. It is waiting too.'; if (!first) A.sleep(); }
function go() {
  A.wake(); A.volume(set.vol); show('menu', false); show('end', false); show('hud', true); mode = film ? 'scene' : 'play'; keys.clear(); last = performance.now(); startLoops();
  if (!TEST) $('view').requestPointerLock()?.catch?.(() => {});
}
function startLoops() {
  if (loops.amb) return;
  loops.amb = A.play('amb', { loop: true, vol: 0.35 }); loops.drone = A.play('drone1', { loop: true, vol: 0, rate: 0.7 }); loops.heart = A.play('heart', { loop: true, vol: 0 }); loops.chase = A.play('drone2', { loop: true, vol: 0, rate: 1.15 });
}
const begin = () => { if (film) endFilm(); fresh(); go(); cut(['intro'], () => A.play('switch', { vol: 0.5 })); };
$('play').onclick = () => { if ($('restart').hidden) begin(); else go(); };
$('restart').onclick = begin;
$('setup').onclick = () => show('settings', $('settings').hidden);
for (const [id, k] of [['sMouse', 'mouse'], ['sVol', 'vol'], ['sBright', 'bright']]) { $(id).value = set[k]; $(id).oninput = () => { set[k] = +$(id).value; localStorage.setItem('subject2544', JSON.stringify(set)); A.volume(set.vol); }; }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && (mode === 'scene' || mode === 'play' && !g.over)) toMenu(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'scene' || mode === 'play' && !g.over)) { document.exitPointerLock?.(); toMenu(false); } });
$('view').addEventListener('click', () => { if (['play', 'read', 'scene'].includes(mode) && !document.pointerLockElement) $('view').requestPointerLock()?.catch?.(() => {}); });
addEventListener('mousemove', (e) => {
  if (mode !== 'play' || g.over || g.you.cams || (!document.pointerLockElement && !TEST)) return;
  const y = g.you, k = 0.0021 * set.mouse; y.yaw -= e.movementX * k; y.pitch = Math.max(-1.4, Math.min(1.4, y.pitch - e.movementY * k));
  if (y.hide) { const m = y.hide.yaw + Math.PI; y.yaw = Math.max(m - 0.7, Math.min(m + 0.7, y.yaw)); y.pitch = Math.max(-0.4, Math.min(0.4, y.pitch)); }
});
addEventListener('keydown', (e) => {
  if (mode === 'menu' || mode === 'end') return;
  if (['Tab', 'Space', 'ControlLeft'].includes(e.code) || (e.ctrlKey && e.code !== 'KeyR')) e.preventDefault();
  if (e.repeat) return;
  if (mode === 'scene') { if (['Space', 'Enter', 'KeyE'].includes(e.code) && film.age > 0.5) endFilm(); return; }
  keys.add(e.code);
  if (mode === 'read') { if (['KeyE', 'Space', 'Enter'].includes(e.code)) { show('paper', false); mode = 'play'; A.play('switch', { vol: 0.2, rate: 1.6 }); } return; }
  if (g.over) return;
  if (e.code === 'KeyF' && !g.you.cams) { g.you.torch = !g.you.torch; A.play('switch', { vol: 0.5 }); }
  if (g.you.cams && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { camNo = (camNo + (e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : M.CAMS.length - 1)) % M.CAMS.length; A.play('noise', { vol: 0.25, rate: 1.4 }); }
  if (e.code === 'KeyE') { if (g.you.cams && twitch > performance.now()) return; G.use(g); }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

// ---------- what just happened ----------
const steps = ['step1', 'step2', 'step3'], calls = ['cute_01', 'cute_04', 'cute_08'];
const any = (l) => l[Math.random() * l.length | 0];
function react(e) {
  const c = g.cat, at = { x: c.x, z: c.z };
  if (e.type === 'step') {
    const n = any(steps); A.play(n, { vol: e.crouch ? 0.1 : e.run ? 0.6 : 0.32, rate: 0.85 + Math.random() * 0.2 });
    // It copies your footsteps, half a second late
    if (['roam', 'search'].includes(c.mode) && Math.hypot(c.x - g.you.x, c.z - g.you.z) < 16 && !e.crouch) A.play(n, { ...at, y: 0.1, vol: 1.1, rate: 0.72, delay: 0.5, reach: 4 });
  } else if (e.type === 'tape') { tapes.forEach((o, i) => { o.visible = !g.tapes[i].got; }); A.play('switch', { vol: 0.8, rate: 0.7 }); A.play('noise', { vol: 0.3, rate: 0.5, delay: 0.2 }); say(e.line, 7); if (e.left === 2) soon = 'chair'; if (e.left === 0) soon = 'wren'; if (g.power && e.left < 3) setTimeout(() => A.play(any(calls), { ...at, vol: 1.6, rate: 0.5, reach: 8 }), 4500); }
  else if (e.type === 'note') { const n = M.NOTES[e.note]; $('paper').querySelector('h2').textContent = n.title; $('paper').querySelector('p').textContent = n.text; show('paper', true); mode = 'read'; keys.clear(); A.play('switch', { vol: 0.2, rate: 2 }); }
  else if (e.type === 'door') A.play('door', { vol: 0.7, rate: 0.8 });
  else if (e.type === 'power') {
    cut(['power'], () => { lampKick = 0.6; loops.box = A.play('musicbox', { x: 23, z: 19.4, loop: true, vol: 0.8, rate: 0.82, reach: 3 }); say('The cameras are in Security, next to Reception.', 6); });
  } else if (e.type === 'camsOn') { twitch = performance.now() + 250; A.play('noise', { vol: 0.4 }); } else if (e.type === 'camsOff') A.play('switch', { vol: 0.4 });
  else if (e.type === 'nope') A.play('switch', { vol: 0.3, rate: 0.6 });
  else if (e.type === 'burst') { A.play('roar_02', { ...at, vol: 2.5, rate: 0.62, reach: 6 }); A.play('scream_01', { ...at, vol: 1.2, rate: 0.55, reach: 6 }); A.play('sheet', { ...at, vol: 1.4 }); fear = 1; }
  else if (e.type === 'chase') A.play('roar_01', { ...at, vol: 2, rate: 0.55, reach: 6 });
  else if (e.type === 'lost') A.play(any(calls), { ...at, vol: 1.2, rate: 0.48, reach: 6 });
  else if (e.type === 'grab') { A.play('squeak', { vol: 1, rate: 0.7 }); A.play('jumpscare', { vol: 0.35, rate: 1.5 }); fear = 0.8; }
  else if (e.type === 'caughtMoving') A.play('squeak', { x: e.x, z: e.z, vol: 0.9, rate: 1.1 });
  else if (e.type === 'tired') A.play('tired', { vol: 0.5 });
  else if (e.type === 'opening') { A.play('metalslam', { x: 41.5, z: 2.5, vol: 1.4 }); loops.motor = A.play('machine', { x: 41.5, z: 2.5, loop: true, vol: 1.6, rate: 0.6, reach: 7 }); if (!played.has('opening')) cut(['opening'], () => A.play('roar_01', { x: g.cat.x, z: g.cat.z, vol: 2, rate: 0.55, reach: 12 })); }
  else if (e.type === 'open') { loops.motor?.stop(); loops.motor = null; A.play('slam', { x: 41.5, z: 2.5, vol: 2, reach: 8 }); }
  else if (e.type === 'dead') startScare();
  else if (e.type === 'out') { for (const k of ['box', 'motor']) { loops[k]?.stop(); loops[k] = null; } cut(['outside', g.deaths ? 'home' : 'other'], () => finish(true)); }
}
function startScare() {
  scare = { t: 0 }; const y = g.you, a = y.cams || y.hide ? y.yaw : Math.atan2(-(g.cat.x - y.x), -(g.cat.z - y.z));
  y.cams = false; y.yaw = a; A.play('jumpscare', { vol: 0.9 }); A.play('scream_01', { vol: 0.9, rate: 0.6 }); A.play('roar_03', { vol: 1, rate: 0.5 }); show('hud', false); show('slats', false);
}
function finish(won) {
  mode = 'end'; document.exitPointerLock?.(); show('hud', false); show('slats', false); show('end', true);
  const m = Math.floor(g.time / 60), s = Math.floor(g.time % 60), [h, p, b] = [$('end').querySelector('h2'), $('end').querySelector('p'), $('end').querySelector('button')];
  h.textContent = won ? (g.deaths ? 'It came home with you' : 'You got out. So did 2543') : any(['It has your voice now', 'One chair too many', 'It copied you']);
  p.textContent = won ? `${m} min ${s} s, caught ${g.deaths} ${g.deaths === 1 ? 'time' : 'times'}.\n\n${g.deaths ? 'It got a good look at you. This ends differently if it never catches you.' : 'It never got a good look at you. This ends differently if it does.'}` : g.deaths % 2 ? 'If it saw you climb into a cabinet, the cabinet will not help. Break its line of sight first.' : 'The cameras show what it really is. Check a room before you walk in.';
  b.textContent = won ? 'Go back in' : 'Try again'; for (const k of ['box', 'motor']) if (won || k === 'motor') { loops[k]?.stop(); loops[k] = null; }
  loops.chase?.vol(0); loops.heart?.vol(0);
  b.onclick = () => { if (won) { begin(); return; } G.retry(g); W.shutter.position.y = 1.5; scare = null; go(); }; b.focus();
}

// ---------- every frame ----------
const flick = { a: 1, next: 0 };
function lamps(now, dt) {
  lampKick = Math.max(0, lampKick - dt);
  const on = film?.lamps ?? (g.power ? (lampKick > 0 ? (Math.random() < 0.25 + (3.2 - lampKick) * 0.22 ? 1 : 0.05) : 1) : 0);
  if (now > flick.next) { flick.a = Math.random() < 0.72 ? 1 : Math.random() * 0.35; flick.next = now + (flick.a === 1 ? 100 + Math.random() * 1600 : 40 + Math.random() * 90); }
  const near = Math.hypot(g.cat.x - g.you.x, g.cat.z - g.you.z), upset = !film && g.power && ['chase', 'burst', 'search'].includes(g.cat.mode) && near < 14 ? 0.65 + Math.random() * 0.35 : 1;
  const m = on * upset * 1.05, f = on * flick.a * upset * 1.05, e = 0.62 + (g.opening ? Math.sin(now * 0.006) * 0.4 : 0);
  groups.uE.value.setRGB(0.95, 0.16, 0.06).multiplyScalar(e * (g.power ? 0.55 : 1)); groups.uM.value.setRGB(0.86, 0.95, 0.72).multiplyScalar(m); groups.uF.value.setRGB(0.80, 0.98, 0.80).multiplyScalar(f);
  W.glow.e.color.setRGB(3.2, 0.42, 0.14).multiplyScalar(e); W.glow.m.color.setRGB(2.6, 2.9, 2.2).multiplyScalar(on * upset + 0.02); W.glow.f.color.setRGB(2.4, 2.9, 2.4).multiplyScalar(on * flick.a * upset + 0.02);
  W.led.material.color.set(!g.power ? '#250b08' : G.tapesLeft(g) ? '#ff3a1e' : '#4dff6a'); W.tapeMat.color.setScalar(1).setRGB(1.6, 0.3, 0.08).multiplyScalar(0.4 + 0.6 * (Math.sin(now * 0.004) > 0));
}
const bake = (u, x, z, y = 1.2) => { const l = lightAt(x, y, z); u.value.lerp(new V(l[0], l[1], l[2]), 0.25); };

function creatures(now, dt) {
  const y = g.you, { cat } = C, real = y.cams; let c = film ? film.cat : g.cat, jaw = c?.jaw ?? 0.12;
  if (prop) prop.visible = false;
  if (!c) { cat.root.visible = false; prop = null; c = g.cat; } else {
  prop = c.fake && !scare ? W.fakes[c.fake.id] : null;
  cat.root.visible = !prop || real;
  cat.root.position.set(c.x, 0, c.z); cat.root.rotation.y = c.yaw;
  bake(cat.own, c.x, c.z);
  if (prop) {
    prop.visible = !real; const l = lightAt(c.x, 0.5, c.z); W.fakeBake.value.set(l[0], l[1], l[2]);
    const breath = Math.sin(now * 0.0017), s = c.fake.s || 1, uneasy = Math.max(0, c.gaze - 1.4) * 0.012;
    prop.position.set(c.x + (Math.random() - 0.5) * uneasy, 0, c.z + (Math.random() - 0.5) * uneasy); prop.rotation.y = c.yaw + (Math.random() - 0.5) * uneasy * 1.5;
    prop.scale.set(s * (1 + breath * 0.012), s * (1 + breath * 0.02), s * (1 + breath * 0.012));
    cat.act('idle', 0.6, 0);
  } else if (scare) { cat.act('idle', 2.4, 0.05); jaw = 1; }
  else if (c.mode === 'burst') { cat.act('Right Punch', 0.8, 0.1); jaw = 0.9; const k = Math.min(1, c.t * 3.2); cat.root.scale.set(k, k, k); }
  else if (c.speed > 0.2) { cat.act('Giant Run', c.speed / 3.1); jaw = c.jaw ?? (c.mode === 'chase' ? 0.65 : 0.12); }
  else cat.act('idle', 0.8);
  if (c.mode !== 'burst') cat.root.scale.setScalar(1);
  cat.update(dt, jaw);
  }

  g.dummies.forEach((d, i) => { const v = C.dummies[i]; v.o.position.set(d.x, 0, d.z); v.o.rotation.y = d.yaw; if (d.moving) v.mix.update(dt * 1.25); bake(v.own, d.x, d.z); v.o.visible = Math.hypot(d.x - camera.position.x, d.z - camera.position.z) < 22; });
  if (Math.hypot(M.OTHER.x - camera.position.x, M.OTHER.z - camera.position.z) < 16) C.other.mix.update(dt * 0.5);
}

// its eyes stay on you
function stare() {
  const cat = C.cat, y = g.you, real = y.cams, hp = cat.head.getWorldPosition(new V()), to = real || scare || film ? camera.position : new V(y.x, eye, y.z);
  if (hp.distanceTo(to) < 12 && !prop) for (const e of cat.head.eyes) { const q = cat.head.worldToLocal(to.clone()).sub(e.position); e.rotation.set(Math.max(-0.5, Math.min(0.5, -Math.atan2(q.y, q.z))), Math.max(-0.7, Math.min(0.7, Math.atan2(q.x, q.z))), 0); }
}

function look(now, dt) {
  if (film) { if (mode !== 'scene') dt = 0; if (filmLook(dt)) return; }
  const y = g.you, k = Math.min(1, dt * 9);
  post.uniforms.cam.value = y.cams ? 1 : 0; show('cam', y.cams);
  if (mode === 'menu' && !loops.amb) { // title: look along the play hall
    camera.position.set(17.2, 1.35, 23.2); camera.rotation.set(0.02, -0.86 + Math.sin(now * 0.0002) * 0.05, 0, 'YXZ'); torch.intensity = 26; torch.position.copy(camera.position); torch.target.position.set(24.5, 0.9 + Math.sin(now * 0.0005) * 0.2, 18); spill.intensity = 0; return;
  }
  if (y.cams && !scare) {
    const c = M.CAMS[camNo]; camera.position.set(c.x, c.y, c.z); camera.lookAt(c.to[0] + Math.sin(now * 0.0004) * 0.8, c.to[1], c.to[2]); camera.fov = 78; camera.updateProjectionMatrix();
    torch.position.copy(camera.position); torch.target.position.set(...c.to); torch.intensity = 22; torch.angle = 0.75; torch.color.set('#dff5e4'); spill.intensity = 0; $('camName').textContent = c.name; dust.material.uniforms.on.value = 0; return;
  }
  torch.angle = 0.5; torch.color.set('#ffe2b4'); if (camera.fov !== 70) { camera.fov = 70; camera.updateProjectionMatrix(); }
  if (scare) {
    scare.t += dt; const s = scare.t, d = Math.max(0.92, 1.9 - s * 3.4), f = new V(-Math.sin(y.yaw), 0, -Math.cos(y.yaw));
    const px = y.hide ? y.hide.x + Math.sin(y.hide.yaw) * 0.6 : y.x, pz = y.hide ? y.hide.z + Math.cos(y.hide.yaw) * 0.6 : y.z;
    const root = C.cat.root; root.position.set(0, 0, 0); root.rotation.y = y.yaw; root.updateMatrixWorld(true); const h = C.cat.head.getWorldPosition(new V());
    camera.position.set(px, h.y - 0.1, pz); root.position.set(px + f.x * d - h.x, 0, pz + f.z * d - h.z); root.updateMatrixWorld(true);
    const shake = 0.05 * Math.exp(-s * 0.6); camera.lookAt(px + f.x + (Math.random() - 0.5) * shake, h.y - 0.07 + (Math.random() - 0.5) * shake, pz + f.z + (Math.random() - 0.5) * shake); camera.rotateZ(Math.sin(s * 34) * 0.05);
    torch.position.copy(camera.position).add(new V(0.15, 0.3, 0)); torch.target.position.set(px + f.x, h.y, pz + f.z); torch.intensity = 5 + Math.random() * 3; spill.intensity = 0.5; spill.position.copy(camera.position); fear = 1; post.uniforms.fade.value = s > 1.35 ? 0 : 1;
    if (s > 1.9 && mode === 'play') finish(false);
    return;
  }
  const want = y.hide ? 1.45 : y.crouch ? 0.95 : 1.62; eye += (want - eye) * k;
  const v = Math.hypot(input.forward, input.side) > 0.1 && !y.hide ? (input.run && !y.tired && !y.crouch ? 1 : 0.5) : 0; bob += dt * (v > 0.6 ? 11.2 : 8.4) * (v ? 1 : 0);
  const up = Math.sin(bob * 2) * 0.022 * v, side = Math.cos(bob) * 0.02 * v; roll += (-input.side * 0.012 - roll) * k;
  const hx = y.hide ? y.hide.x + Math.sin(y.hide.yaw) * 0.6 : y.x, hz = y.hide ? y.hide.z + Math.cos(y.hide.yaw) * 0.6 : y.z;
  camera.position.set(hx + Math.cos(y.yaw) * side, eye + up, hz - Math.sin(y.yaw) * side); camera.rotation.set(y.pitch, y.yaw, roll + (Math.random() - 0.5) * fear * 0.006, 'YXZ');
  // the torch lags behind your eyes a little
  const fwd = camera.getWorldDirection(new V()), right = new V(Math.cos(y.yaw), 0, -Math.sin(y.yaw));
  torch.position.copy(camera.position).addScaledVector(right, 0.2).add(new V(0, -0.2, 0));
  const goal = camera.position.clone().addScaledVector(fwd, 6); torch.target.position.lerp(goal, Math.min(1, dt * 13)); if (torch.target.position.distanceTo(goal) > 5) torch.target.position.copy(goal);
  const near = Math.hypot(g.cat.x - y.x, g.cat.z - y.z), bad = g.power && !g.cat.fake && near < 9 && Math.random() < 0.09 ? 0.25 : 1, on = y.torch && !y.hide ? 1 : 0;
  torch.intensity += (on * bad * 46 - torch.intensity) * Math.min(1, dt * 30); spill.intensity = on * 0.35; spill.position.copy(camera.position).addScaledVector(fwd, 0.6);
  const d = dust.material.uniforms; d.at.value.copy(camera.position); d.dir.value.copy(torch.target.position).sub(torch.position).normalize(); d.on.value = on; d.t.value = now * 0.001;
}

function hud(now) {
  const y = g.you, t = mode === 'play' ? G.target(g) : null, p = $('prompt'), text = t && !y.cams ? t.label : '';
  if (p.dataset.t !== text) { p.dataset.t = text; p.replaceChildren(); if (text) { if (!/^(The |Voice)/.test(text)) { const k = document.createElement('kbd'); k.textContent = 'E'; p.append(k); } p.append(text); } }
  const o = G.objective(g); if (o !== goalText) { goalText = o; goalAt = now; $('goal').textContent = o; }
  if (soon && now > lineEnd && !y.hide && !y.cams && !g.opening && !['chase', 'burst', 'search'].includes(g.cat.mode)) { cut([soon]); return; } $('goal').style.opacity = now - goalAt < 9000 || keys.has('Tab') || g.opening ? 1 : 0.35;
  if (now > lineEnd) $('line').textContent = '';
  $('breath').style.opacity = y.breath < 0.98 ? 0.8 : 0; $('breath').firstChild.style.width = `${y.breath * 100}%`; $('breath').firstChild.style.background = y.tired ? '#c2432a' : '';
  show('slats', !!y.hide && !scare); show('dot', !y.cams && !y.hide); show('goal', !y.cams);
}
function sound(dt) {
  const y = g.you, c = g.cat, d = Math.hypot(c.x - y.x, c.z - y.z), hunt = c.mode === 'chase' || c.mode === 'burst', near = g.power ? Math.max(0, 1 - d / 13) : 0;
  A.listen(camera.position.x, camera.position.y, camera.position.z, -Math.sin(y.yaw), -Math.cos(y.yaw));
  dark -= dt; if (dark > 0) return; dark = 0.2;
  fear = Math.max(hunt ? 0.45 : 0, fear * 0.86); loops.drone?.vol(near * 0.5); loops.heart?.vol(near * (y.hide ? 1.4 : 0.8)); loops.heart?.rate(hunt ? 1.6 : 1); loops.chase?.vol(hunt ? 0.55 : 0); loops.box?.dull();
  if (g.power && c.speed && Math.random() < 0.02) A.play(any(calls), { x: c.x, z: c.z, vol: 1.3, rate: 0.45 + Math.random() * 0.15, reach: 5 });
  if (c.fake && d < 5 && Math.random() < 0.06) A.play('breath', { x: c.x, z: c.z, vol: 0.7, rate: 0.6, reach: 2 });
}
let catStep = 0;
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  if (mode === 'play') {
    input.forward = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')); input.side = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft'));
    input.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); input.crouch = keys.has('KeyC') || keys.has('ControlLeft');
    G.step(g, dt, input); for (const e of g.events.splice(0)) react(e);
    if (g.cat.step - catStep > (g.cat.mode === 'chase' ? 1.5 : 1.1) || g.cat.step < catStep) { catStep = g.cat.step; A.play('slam', { x: g.cat.x, z: g.cat.z, y: 0, vol: g.cat.mode === 'chase' ? 1.4 : 0.55, rate: 0.55, reach: 4 }); }
    if (g.opening) W.shutter.position.y = 1.5 + g.shutter * 2.75 + (g.shutter < 1 ? Math.random() * 0.006 : 0); sound(dt); hud(now);
  }
  if (['play', 'menu', 'read', 'scene'].includes(mode)) {
    // a scene moves the actors first, so nothing shows up one frame late
    const live = mode === 'play' || mode === 'scene' ? dt : 0; if (film) look(now, dt); lamps(now, dt); creatures(now, live); if (!film) look(now, dt); stare();
    if (mode === 'end') return;
    const from = film?.shots[film.i].from || [camera.position.x, camera.position.z], actor = film?.cat || g.cat; W.cull(...from);
    C.cat.detail(camera.position.distanceTo(C.cat.root.position)); if (!scare && !W.home.visible && !W.seen.has(M.roomAt(actor.x, actor.z))) C.cat.root.visible = false; g.dummies.forEach((d, i) => { if (!W.seen.has(M.roomAt(d.x, d.z))) C.dummies[i].o.visible = false; });
    const u = post.uniforms; u.time.value = now * 0.001 % 100; u.bright.value = set.bright; u.fear.value = fear; if (!scare) u.fade.value = Math.min(1, u.fade.value + dt * 0.8); draw(); pace(raw);
  }
}
// Keep it smooth: draw fewer pixels when the PC falls behind
let sum = 0, count = 0;
function pace(raw) { if (raw > 0.25) return; sum += raw; if (++count < 45) return; const ms = sum / count * 1000; sum = count = 0; const was = sharp; if (ms > 21) sharp = Math.max(0.45, sharp - 0.07); else if (ms < 17.2) sharp = Math.min(1, sharp + 0.02); if (Math.abs(was - sharp) > 0.001) size(); }

try {
  const [props] = await Promise.all([loadProps(), A.load().catch((e) => console.warn('No sound:', e.message))]);
  $('play').textContent = 'Waking it up'; W = await build(scene, props); C = await loadCreatures(scene); lineUpTapes();
  for (const f of Object.values(W.fakes)) f.visible = true; lamps(0, 0); look(0, 0.016); renderer.compile(scene, camera); draw(); for (const f of Object.values(W.fakes)) f.visible = false;
  toMenu(true); $('play').disabled = false; renderer.setAnimationLoop(frame);
  if (TEST) window.T = { get g() { return g; }, G, M, C, W, camera, renderer, scene, go, set: (f) => f(g), get mode() { return mode; }, get film() { return film; }, cut, get sharp() { return sharp; }, cam: (n) => { camNo = n; } };
} catch (e) { console.error(e); $('play').textContent = 'Could not load'; $('blurb').textContent = `Something is missing: ${e.message}`; }
