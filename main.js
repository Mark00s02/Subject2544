import * as THREE from 'three';
import * as M from './map.js';
import * as G from './game.js';
import * as A from './audio.js';
import { groups, lightAt, relight } from './light.js';
import { loadProps, build } from './world.js';
import { loadCreatures, SUITS, INK } from './creatures.js';
import { glint } from './art.js';
import * as N from './net.js';
import * as Talk from './voice.js';
import { KINDS, name as lootName } from './loot.js';
import { SCENES, smooth } from './scenes.js';
import { draw as drawPlan } from './floorplan.js';
import * as Big from './crowd.js';
import { GAMES, LOW, HIGH, lit as litSwitch } from './breakers.js';

const $ = (id) => document.getElementById(id), V = THREE.Vector3;
const TEST = new URLSearchParams(location.search).has('test');
const { net } = N, set = { mouse: 1, vol: 0.8, music: 1, calls: 1, bright: 1, name: '', map: 'works', talk: 'near', mode: 'job', count: 3 };
// Some browsers block saved data: then the settings only last until the page closes
try { Object.assign(set, JSON.parse(localStorage.getItem('subject2544') || '{}')); } catch (e) { console.warn('Settings not read:', e.message); }

const save = () => { try { localStorage.setItem('subject2544', JSON.stringify(set)); } catch (e) { console.warn('Settings not saved:', e.message); } }, vols = () => A.volume(set.vol, set.music, set.calls); if (!Object.hasOwn(M.MAPS, set.map) || M.MAPS[set.map].crowd) set.map = 'works'; if (!Object.hasOwn(Big.MODES, set.mode)) set.mode = 'job';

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
let g, W, C, busyMap = false, starting = false, tapes = [], loot = [], cells = [], mode = 'menu', watching = null, tally = null, bob = 0, eye = 1.62, dark = 0, scare = null, fear = 0, last = performance.now(), lineEnd = 0, goalText = '', goalAt = 0, lampKick = 0, roll = 0, twitch = 0, prop = null, film = null, soon = null;
const mine = (e) => e.who === undefined || e.who === g.you.seat, named = (seat) => G.who(g, seat)?.name || 'Somebody';
// Through whose eyes: yours, or a friend's while you are down or already out
function eyesOf() { const y = g.you; if (!g.coop || scare || film || y.lost || !(y.down || y.out)) return (watching = null) || y; const up = G.active(g); if (!up.includes(watching)) watching = up[0] || null; return watching || y; }
const keys = new Set(), input = { forward: 0, side: 0, run: false, crouch: false, use: false };
const loops = {};
const show = (id, on) => { $(id).hidden = !on; };
const say = (text, secs = 6) => { $('line').textContent = text; lineEnd = performance.now() + secs * 1000; };

function lineUpTapes() { for (const t of tapes) t.removeFromParent(); tapes = g.tapes.map((t) => { const o = W.makeTape(t); o.visible = !t.got; return o; }); }
function fresh(rand, crew, you) {
  if (M.CROWD) { g = Big.newCrowd(rand || Math.random, crew || [{ seat: 0, name: 'You' }], you || 0, { foes: crew && net.mode === 'people' ? 'people' : 'ai', count: net.count }); g.coop = !!crew; } else g = G.newGame(rand, crew, you); input.crouch = false; $('camHelp').textContent = M.CROWD ? 'A / D: switch mannequin. E: possess. Q: exit.' : 'A and D change camera. E leaves.'; lineUpTapes(); for (const l of loot) l.g.removeFromParent(); loot = g.loot.map(W.makeLoot); for (const o of cells) o.removeFromParent(); cells = g.cells.map(W.makeCell); lineUpGear(); film = soon = watching = tally = null; played.clear(); $('line').textContent = '';
  for (const s of W.shutters) s.position.y = 1.5; goalText = ''; scare = null; dark = 0; post.uniforms.fade.value = 0;
  loops.box?.stop(); loops.box = null; loops.motor?.stop(); loops.motor = null; $('list').hidden = true;
}

// ---------- the loading screen ----------
let tipTimer = 0, done = 0;
THREE.DefaultLoadingManager.onProgress = (_, n, all) => { done = Math.max(done, n / Math.max(all, 60)); $('bar').firstElementChild.style.transform = `scaleX(${done * 0.9})`; };
function loading(id) {
  clearInterval(tipTimer); if (!id) { show('load', false); return; } const { STORY: T, name } = M.MAPS[id], tips = [T.blurb, ...T.tips, 'Your torch runs down. Old torches have good batteries in them.', 'Crouching is silent. Running is not. C once to go down, C again to get up.', ...(M.MAPS[id].crowd ? [] : ['Put the power on early. Somebody does not like people working in his dark.', 'Only what is in the sale crate, or on you when you get out, is sold.'])]; let i = 0;
  done = 0; $('bar').firstElementChild.style.transform = 'scaleX(0)'; $('load').style.backgroundImage = `url(assets/art/load_${id}.webp)`; $('load').querySelector('h2').textContent = name; $('loadWhat').textContent = 'Carrying the furniture in'; const tip = () => { $('loadTip').textContent = tips[i++ % tips.length]; }; tip(); tipTimer = setInterval(tip, 5000); show('load', true);
}

// ---------- buildings ----------
// Whatever can appear in front of you is drawn once now, not the first time you see it
function warm() {
  if (M.CROWD) C.more(12); const all = [...Object.values(W.fakes), ...(M.CROWD ? Object.values(C.cats).map((c) => c.root) : []), ...C.crew.flatMap((c) => [c.o, c.tag])]; C.crew[0].name('x'); for (const f of all) f.visible = true; lamps(0, 0); look(0, 0.016); renderer.compile(scene, camera); draw(); for (const f of all) f.visible = false;
}
async function swap(id) {
  if (W && M.id === id) return; const { beast } = M.MAPS[id].STORY, props = await loadProps(id); if (C) for (const b of M.MAPS[id].crowd ? Object.keys(Big.BEASTS) : [beast]) await C.fetch(b); $('loadWhat').textContent = 'Switching the lamps off'; $('bar').firstElementChild.style.transform = 'scaleX(0.95)'; await new Promise((ok) => setTimeout(ok, 40)); // let the page say that it is loading
  W?.gone(); M.load(id); relight(); W = build(scene, props); if (C) { C.use(beast); C.other.home(); fresh(); warm(); }
}
let queue = Promise.resolve();
const useMap = (id) => { queue = queue.then(async () => { if (M.id === id && W) return; busyMap = true; drawMenus(); loading(id); try { await swap(id); } finally { busyMap = false; drawMenus(); loading(); } }); const now = queue; queue = queue.catch((e) => { console.error(e); $('note').textContent = $('blurb').textContent = `That building did not load: ${e.message}`; }); return now; };

// ---------- cutscenes ----------
const played = new Set();
function cut(names, after) {
  const shots = names.flatMap((n) => SCENES[M.id][n]), away = () => M.AT[film.shots[film.i].in] || [0, 0], done = new Set(), box = {}; film?.music(false); // one scene can cut off another
  names.forEach((n) => played.add(n)); keys.clear(); soon = null;
  for (const k of ['drone', 'heart', 'chase']) loops[k]?.vol(0); if (g.rules) for (const c of Object.values(C.cats)) c.root.visible = false;
  film = {
    shots, i: -1, t: 0, age: 0, after, cat: null, wren: null, lamps: null, dark: false, W, C, g,
    play: (n, o = {}) => A.play(n, o), once: (k, when) => { k += film.i; if (!when || done.has(k)) return false; done.add(k); return true; },
    music: (on = true) => { box.m?.stop(); box.m = on ? A.play('musicbox', { loop: true, vol: 0.45, rate: 0.8 }) : null; },
    doors: (a) => { W.doors[0].rotation.y = a; W.doors[1].rotation.y = -a; W.haze.visible = a > 0.01; W.chain.visible = a < 0.01; },
    pen: (on) => { for (const p of W.pen) p.visible = on; }, shutter: (k) => { W.shutter.position.y = 1.5 + k * 2.75; }, home: (on) => { W.home.visible = on; },
    dummy: (i, x, z, yaw) => { const d = g.dummies[i]; if (x === undefined) { [d.x, d.z] = d.home; d.yaw = i * 1.7; } else Object.assign(d, { x: x + away()[0], z: z + away()[1], yaw }); },
    other: (x, z, turn) => { C.other.o.position.set(x + away()[0], 0, z + away()[1]); C.other.o.rotation.y = turn; },
  };
  if (g.coop && g.host) { g.hold = shots.reduce((n, x) => n + x.secs, 1); g.quiet = -1.5; } // it waits until everybody has seen it
  if (g.coop) show('paper', false); show('plan', false);
  mode = mode === 'menu' && g.coop ? 'menu' : 'scene'; document.body.classList.add('film'); show('hud', true); show('slats', false); show('cam', false); $('prompt').replaceChildren(); $('prompt').dataset.t = ''; nextShot();
}
function nextShot() {
  if (++film.i >= film.shots.length) { endFilm(); return; }
  const s = film.shots[film.i]; film.t = 0; $('line').textContent = s.line || ''; s.start?.(film);
}
// Also how a scene is skipped, so everything it moved is put back here
function endFilm() {
  const f = film; f.music(false); f.doors(0); f.pen(!g.power); f.home(false); f.shutter(g.opening ? g.shutter : 0); C.other.home(); if (!g.power) f.dummy(0);
  film = null; document.body.classList.remove('film'); $('line').textContent = ''; if (mode !== 'menu') mode = 'play'; keys.clear(); torch.intensity = 0; fear = 0; post.uniforms.fade.value = 0; f.after?.();
}
function filmLook(dt) {
  film.t += dt; film.age += dt; if (film.t >= film.shots[film.i].secs) { nextShot(); if (!film) return false; }
  const s = film.shots[film.i], k = smooth(film.t / s.secs), [dx, dz] = M.AT[s.in] || [0, 0], mix = (a, b) => new V(...a).lerp(new V(...(b || a)), k).add(new V(dx, 0, dz)), at = mix(s.cam, s.to), look = mix(s.look, s.lookTo); s.every?.(film, film.t, dt);
  const sway = s.vhs ? 0 : 0.006, a = film.age; camera.position.copy(at); camera.lookAt(look.x + Math.sin(a * 1.1) * sway * 3, look.y + Math.sin(a * 1.7) * sway * 2, look.z); camera.rotateZ(Math.sin(a * 0.8) * sway);
  if (camera.fov !== 55) { camera.fov = 55; camera.updateProjectionMatrix(); }
  const l = s.light; torch.position.copy(l ? new V(...l.at) : at.clone().add(new V(0.15, 0.25, 0))); torch.target.position.copy(l ? new V(...l.to) : look); torch.angle = l?.wide || 0.55; torch.color.set(s.vhs ? '#dff5e4' : '#ffe2b4');
  torch.intensity = film.dark ? 0 : l ? l.power : s.power ?? 12; spill.intensity = film.dark || !l ? 0 : 1.2; spill.position.copy(torch.position); post.uniforms.cam.value = s.vhs ? 1 : 0; dust.material.uniforms.on.value = 0;
  A.listen(camera.position.x, camera.position.y, camera.position.z, look.x - at.x, look.z - at.z);
  return s;
}

// ---------- menus ----------
function toMenu(first) {
  const crew = g.coop && !first; mode = 'menu'; show('menu', true); show('hud', false); show('slats', false); show('paper', false); show('solo', true); show('lobby', false);
  $('play').textContent = first ? 'Singleplayer' : 'Resume'; $('restart').hidden = first; $('restart').textContent = crew ? 'Leave game' : 'Restart'; $('quit').hidden = first || crew; $('friends').hidden = $('big').hidden = !first; $('where').hidden = !first; drawMenus(); $('blurb').textContent = first ? M.STORY.blurb : crew ? 'The game keeps running while you are here.' : 'Paused'; if (!first && !crew) A.sleep();
}
function go() {
  A.wake(); vols(); show('menu', false); show('end', false); show('hud', true); mode = film ? 'scene' : 'play'; keys.clear(); last = performance.now(); startLoops();
  if (!TEST) $('view').requestPointerLock()?.catch?.(() => {});
}
function startLoops() {
  if (loops.amb) return;
  loops.amb = A.play('amb', { loop: true, vol: 0.35 }); loops.drone = A.play('drone1', { loop: true, vol: 0, rate: 0.7 }); loops.heart = A.play('heart', { loop: true, vol: 0 }); loops.chase = A.play('drone2', { loop: true, vol: 0, rate: 1.15 });
}
const intro = () => { go(); cut(['intro'], () => { A.play('switch', { vol: 0.5 }); const b = Big.BEASTS[g.you.beast]; say(b ? `Hunter: ${b.name}. ${b.about} Click to grab.` : g.rules ? `Activate ${g.need} breakers to open both exits. E starts one, each has its own minigame. M opens the map.` : 'You have the floor plan. M takes it out.', 9); }); };
const begin = () => { if (film) endFilm(); fresh(); intro(); };
$('play').onclick = () => { if ($('restart').hidden) begin(); else go(); };
$('restart').onclick = () => { if (g.coop) quit(); else begin(); };

// ---------- the crew room ----------
function quit(why = '') { Talk.hangUp(); N.leave(); if (film) endFilm(); fresh(); show('end', false); for (const k in loops) { loops[k]?.stop(); delete loops[k]; } document.exitPointerLock?.(); leaveTown(); toMenu(true); if (why) { crewRoom(); $('note').textContent = why; } }
// The town is only for the big game: alone you go back to the building you had picked
function leaveTown() { if (M.CROWD && !net.role) useMap(set.map).catch(() => {}); }
function crewRoom() { mode = 'menu'; show('menu', true); show('end', false); show('hud', false); show('solo', false); show('settings', false); show('lobby', true); $('note').textContent = ''; $('who').value = set.name; followHost(); drawLobby(); }
// A guest loads the host's building, but only in the crew room: anywhere else the last game is still on the screen
function followHost() { if (net.role === 'guest' && !net.playing && net.map !== M.id && !$('lobby').hidden && !$('menu').hidden) useMap(net.map).catch(() => {}); }
const hooks = {
  game: () => (starting ? null : g), lobby: () => { if (net.mode === 'job') Talk.roster(net.players, net.seat); else if (!net.playing) Talk.roster([], net.seat); followHost(); drawLobby(); }, ready: (peer) => Talk.attach(peer), lost: () => quit('Connection to host lost.'),
  start: async (seed) => { starting = true; try { await useMap(net.map); } catch { quit('The building did not load. Check your internet connection.'); return; } finally { starting = false; } if (!net.role) return; if (film) endFilm(); fresh(G.seeded(seed), net.players.map(({ seat, name }) => ({ seat, name })), net.seat); g.host = net.role === 'host'; intro(); N.ready(); },
};
function drawLobby() {
  const inside = !!net.role, host = net.role === 'host'; show('door', !inside); show('room', inside); if (!inside) return; $('code').textContent = net.code; $('crewList').replaceChildren(...net.players.map((p) => { const li = document.createElement('li'), b = document.createElement('b'); b.style.background = SUITS[p.seat % SUITS.length]; li.dataset.seat = p.seat; li.append(b, p.name + (p.seat === net.seat ? ' (you)' : '')); return li; }));
  const big = net.mode !== 'job', many = net.players.length, few = many < (net.mode === 'ai' ? 1 : 2), full = many > N.seats(); $('crewList').className = many > 10 ? 'many' : ''; for (const [id, on] of [['mapRow', !big], ['talkRow', !big], ['countRow', big]]) show(id, on); $('modeC').value = net.mode; $('countC').value = net.count; $('modeC').disabled = $('countC').disabled = net.playing || busyMap;
  $('start').hidden = !host; $('start').disabled = few || full || net.playing || busyMap; $('start').textContent = busyMap ? 'Loading' : full ? 'Co-op is 5 players max' : few ? 'Waiting for players' : `Start ${many}/${N.seats()}`; $('picks').hidden = !host; $('mapC').value = net.map; $('talk').value = net.talk; $('mapC').disabled = $('talk').disabled = net.playing || busyMap; $('waitHost').hidden = host; $('waitHost').textContent = big ? `${Big.MODES[net.mode]}. Players ${many}/${Big.MOST}. ${busyMap ? 'Loading map' : 'Waiting for host'}` : `${M.MAPS[net.map].name}. Voice: ${net.talk === 'all' ? 'global' : 'proximity'}. ${busyMap ? 'Loading map' : 'Waiting for host'}`; drawMic();
}
// The building list, and everything that has to wait while one is loading
function drawMenus() { $('map').value = busyMap ? $('map').value : M.id; for (const id of ['play', 'map', 'friends', 'big']) $(id).disabled = busyMap || !C; if (C && !$('where').hidden) { $('play').textContent = busyMap ? 'Loading' : 'Singleplayer'; $('blurb').textContent = M.STORY.blurb; } drawLobby(); }
for (const id of ['map', 'mapC']) for (const m of Object.values(M.MAPS)) if (!m.crowd) $(id).append(new Option(`${m.name}, ${m.about}`, m.id));
$('map').onchange = () => { set.map = $('map').value; save(); useMap(set.map).catch(() => {}); };
$('mapC').onchange = () => { set.map = $('mapC').value; save(); N.choose({ map: set.map }); useMap(set.map).catch(() => N.choose({ map: M.id })); };
for (const [id, text] of Object.entries(Big.MODES)) $('modeC').append(new Option(text, id));
// What kind of game, for the whole crew
const pickGame = () => { const big = set.mode !== 'job'; save(); N.choose({ mode: set.mode, count: set.count, map: big ? 'town' : set.map, talk: big ? 'near' : set.talk }); return useMap(net.map).catch(() => { set.mode = 'job'; N.choose({ mode: 'job', map: M.CROWD ? 'works' : M.id }); }); };
$('modeC').onchange = () => { set.mode = $('modeC').value; pickGame(); }; $('countC').onchange = () => { set.count = +$('countC').value; pickGame(); };
$('talk').onchange = () => { set.talk = $('talk').value; save(); N.choose({ talk: set.talk }); };
const drawMic = () => { const v = Talk.voice; $('mic').textContent = v.on ? 'Turn mic off' : 'Turn mic on'; };
const busy = async (what, text) => { set.name = $('who').value = N.cleanName($('who').value); save(); A.wake(); vols(); $('note').textContent = text; for (const b of $('door').querySelectorAll('button')) b.disabled = true; try { await what(); $('note').textContent = ''; } catch (e) { $('note').textContent = e.message; } for (const b of $('door').querySelectorAll('button')) b.disabled = false; drawLobby(); };
$('quit').onclick = () => quit(); $('friends').onclick = () => { if (set.mode !== 'job') set.mode = 'job'; crewRoom(); }; $('big').onclick = () => { if (set.mode === 'job') set.mode = 'ai'; crewRoom(); };
$('host').onclick = () => busy(async () => { await N.host(set.name, hooks); pickGame(); }, 'Creating lobby');
$('door').onsubmit = (e) => { e.preventDefault(); busy(() => N.join($('codeIn').value, set.name, hooks), 'Joining'); };
$('back').onclick = () => { leaveTown(); toMenu(true); }; $('leave').onclick = () => quit(); $('start').onclick = () => N.start();
$('copy').onclick = async () => { const link = `${location.origin}${location.pathname}?join=${net.code}`; try { await navigator.clipboard.writeText(link); $('note').textContent = 'Invite link copied.'; } catch { $('note').textContent = link; } };
$('mic').onclick = async () => { try { if (Talk.voice.on) Talk.micOff(); else await Talk.micOn(); $('note').textContent = ''; } catch (e) { $('note').textContent = e.message; } drawMic(); };
$('setup').onclick = () => show('settings', $('settings').hidden);
for (const [id, k] of [['sMouse', 'mouse'], ['sVol', 'vol'], ['sMusic', 'music'], ['sCalls', 'calls'], ['sBright', 'bright']]) { $(id).value = set[k]; $(id).oninput = () => { set[k] = +$(id).value; save(); vols(); }; }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && (mode === 'scene' || mode === 'read' && g.coop || mode === 'play' && !g.over)) toMenu(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'scene' || mode === 'play' && !g.over)) { document.exitPointerLock?.(); toMenu(false); } });
$('view').addEventListener('click', () => { if (['play', 'read', 'scene'].includes(mode) && !document.pointerLockElement) $('view').requestPointerLock()?.catch?.(() => {}); });
addEventListener('mousemove', (e) => {
  if (mode !== 'play' || g.over || g.you.cams && !g.rules || g.you.dazed > 0 || g.you.down || g.you.out && !g.you.lost || (!document.pointerLockElement && !TEST)) return;
  const y = g.you, k = 0.0021 * set.mouse; y.yaw -= e.movementX * k; y.pitch = Math.max(-1.4, Math.min(1.4, y.pitch - e.movementY * k));
  if (y.hide) { const m = y.hide.yaw + Math.PI; y.yaw = Math.max(m - 0.7, Math.min(m + 0.7, y.yaw)); y.pitch = Math.max(-0.4, Math.min(0.4, y.pitch)); }
});
addEventListener('keydown', (e) => {
  if (mode === 'menu' || mode === 'end') return;
  if (e.code === 'KeyV' && !e.repeat && g.coop) { talkKey(); return; }
  if (e.code === 'KeyB' && !e.repeat && g.coop) airKey();
  if (['Tab', 'Space'].includes(e.code)) e.preventDefault(); if (mode === 'play' && g.you.game && /^(KeyE|Space|Arrow|Digit|Numpad)/.test(e.code)) { e.preventDefault(); if (!e.repeat) Big.press(g, e.code); return; }
  if (e.repeat) return;
  if (mode === 'scene') { if (['Space', 'Enter', 'KeyE'].includes(e.code) && film.age > 0.5) endFilm(); return; }
  keys.add(e.code);
  if (mode === 'play' && !g.over) { if (e.code === 'KeyC') input.crouch = !input.crouch; else if (e.code.startsWith('Shift')) input.crouch = false; } // one tap down, one tap up; running gets you up too
  if (mode === 'read') { if (['KeyE', 'Space', 'Enter'].includes(e.code)) { show('paper', false); mode = 'play'; A.play('switch', { vol: 0.2, rate: 1.6 }); } return; }
  if (g.over) return;
  if (e.code === 'KeyM') { show('plan', $('plan').hidden); if (!$('plan').hidden) drawPlan($('planPic'), g); A.play('switch', { vol: 0.2, rate: 1.8 }); return; }
  if (g.you.down || g.you.out) { if (watching && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'KeyE'].includes(e.code)) { const up = G.active(g); watching = up[(up.indexOf(watching) + 1) % up.length]; } return; }
  if (e.code === 'KeyF' && g.you.beast) return;
  if (e.code === 'KeyF' && !g.you.cams && !g.you.torch && g.you.battery < 0.04) { A.play('switch', { vol: 0.3, rate: 0.6 }); say('The battery is flat.', 2.5); return; }
  if (e.code === 'KeyF' && !g.you.cams) { g.you.torch = !g.you.torch; A.play('switch', { vol: 0.5 }); }
  if (e.code === 'KeyQ' && g.you.beast === 'wren') { const l = Big.free(g); if (g.you.cams) g.you.cams = false; else if (!l.length) { say('No mannequins to look through. E places one.', 3); return; } else Object.assign(g.you, { cams: true, cam: l.includes(g.you.cam) ? g.you.cam : l[0] }); show('plan', false); A.play('noise', { vol: 0.25, rate: 1.2 }); return; }
  if (g.rules && g.you.cams) { const l = Big.free(g), by = ['KeyD', 'ArrowRight'].includes(e.code) ? 1 : ['KeyA', 'ArrowLeft'].includes(e.code) ? l.length - 1 : 0; if (by && l.length > 1) { g.you.cam = l[(l.indexOf(g.you.cam) + by) % l.length]; A.play('noise', { vol: 0.25, rate: 1.4 }); } }
  else if (g.you.cams && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { g.you.cam = (g.you.cam + (e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : M.CAMS.length - 1)) % M.CAMS.length; A.play('noise', { vol: 0.25, rate: 1.4 }); }
  if (e.code === 'KeyE') { if (g.you.cams && twitch > performance.now()) return; G.use(g); }
});
// A player who is the monster grabs with a click as well
$('view').addEventListener('mousedown', (e) => { if (e.button === 0 && mode === 'play' && g.you.beast && !g.over && (document.pointerLockElement || TEST) && ['grab', 'open'].includes(G.target(g)?.kind)) G.use(g); else if (e.button === 0 && mode === 'play' && g.rules && !g.over && !scare && (document.pointerLockElement || TEST)) Big.fire(g); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

// B, held down: a walkie-talkie. Every survivor hears you, wherever they are; hunters do not, and Hush does not notice. Works while muted, and turns the microphone on if it is off
async function airKey() { if (!g.you.beast && !Talk.voice.on) try { await Talk.micOn(); Talk.voice.muted = true; say('Microphone on. Hold B to broadcast, V to talk to players nearby.', 4); } catch (e) { say(e.message); } }
let onAir = '';
function radio(now) {
  const y = g.you; y.radio = !y.beast && mode === 'play' && keys.has('KeyB') && Talk.voice.on && !y.down && !y.out; const names = [];
  for (const p of g.crew) { if (p.radio && !p.down && !p.out) { p.heardAt = now; if (!y.beast) names.push(p === y ? 'You' : p.name); } p.aired = now - (p.heardAt ?? -1e9) < 15000; } // stay connected for a moment: the next call is then heard from its first word
  const text = names.join(', '); if (text === onAir) return; if (text.length > onAir.length) A.play('noise', { vol: 0.15, rate: 1.6 }); onAir = text; called = 0; $('air').textContent = `Broadcast: ${text}`; show('air', !!text);
}
async function talkKey() { const v = Talk.voice; if (v.on) v.muted = !v.muted; else try { await Talk.micOn(); } catch (e) { say(e.message); return; } say(v.muted ? 'Microphone muted' : `Microphone on. Friends hear you ${net.talk === 'all' ? 'wherever they are' : 'when they are close'}.`, 3); }

// ---------- what just happened ----------
const steps = ['step1', 'step2', 'step3'], // what each of them sounds like: near you, on the hunt, its feet [sound, speed, loudness, length of a step]
  VOICES = {
    copycat: { calls: ['cute_01', 'cute_04', 'cute_08'], low: 0.45, often: 0.02, roar: ['roar_01', 0.55], feet: ['slam', 0.55, 1, 1.1] },
    squirrel: { calls: ['bug_01', 'bug_03'], low: 0.75, often: 0.05, roar: ['scream_02', 0.95], feet: ['step2', 1.7, 0.9, 0.7] },
    hush: { calls: ['snore', 'troll_02'], low: 0.55, often: 0.06, roar: ['troll_02', 0.42], feet: ['step1', 0.5, 0.9, 0.8] },
    wren: { calls: ['cough_01', 'breath'], low: 0.55, often: 0.03, roar: ['cough_01', 0.45], feet: ['step3', 0.6, 1.1, 0.75] },
  }, its = (c = g.cat) => VOICES[c.beast || M.STORY.beast], roar = (o, c) => { const [n, rate] = its(c).roar; A.play(n, { vol: 2, rate, reach: 6, ...o }); };
const foe = () => (g.doc.on ? g.doc : g.cat), fearless = () => !!(eyesOf().beast || eyesOf().lost), awake = () => g.power || g.doc.on; // the one to be afraid of right now
const any = (l) => l[Math.random() * l.length | 0];
function react(e) {
  if (g.rules) { if (!g.host) Big.apply(g, e); if (gearNews(e)) return; }
  const c = g.cats?.[e.cat] || g.cat, at = { x: c.x, z: c.z }, bay = { x: M.EXIT.x, z: M.EXIT.z + 0.5 };
  if (e.type === 'step') {
    const n = any(steps); A.play(n, { vol: e.crouch ? 0.1 : e.run ? 0.6 : 0.32, rate: 0.85 + Math.random() * 0.2 });
    // It copies your footsteps, half a second late
    if (!g.rules && M.STORY.beast === 'copycat' && ['roam', 'search'].includes(c.mode) && Math.hypot(c.x - g.you.x, M.beside(g.you.x, g.you.z, c.x, c.z) - g.you.z) < 16 && !e.crouch) A.play(n, { ...at, y: 0.1, vol: 1.1, rate: 0.72, delay: 0.5, reach: 4 });
  } else if (e.type === 'tape') { tapes.forEach((o, i) => { o.visible = !g.tapes[i].got; }); A.play('switch', { vol: 0.8, rate: 0.7 }); A.play('noise', { vol: 0.3, rate: 0.5, delay: 0.2 }); say(e.line, 7); if (g.coop && !g.host) { /* the host picks the moment */ } else if (e.left === 2) soon = 'tape2'; if (e.left === 0 && g.host) soon = 'tape4'; if (g.power && e.left < 3) setTimeout(() => A.play(any(its().calls), { ...at, vol: 1.6, rate: its().low, reach: 8 }), 4500); }
  else if (e.type === 'note') { const n = M.NOTES[e.note]; $('paper').querySelector('h2').textContent = n.title; $('paper').querySelector('p').textContent = n.text.replace('{quota}', G.money(g.quota)); show('paper', true); show('plan', false); mode = 'read'; keys.clear(); A.play('switch', { vol: 0.2, rate: 2 }); }
  else if (e.type === 'door') A.play('door', { vol: 0.7, rate: 0.8 });
  else if (e.type === 'power') {
    cut(['power'], () => { lampKick = 0.6; loops.box = A.play('musicbox', { ...M.BOX, loop: true, vol: 0.8, rate: 0.82, reach: 3 }); say(`${M.STORY.hint} The cameras are in ${M.roomName(M.DESK)}.`, 9); });
  } else if (e.type === 'camsOn') { show('plan', false); twitch = performance.now() + 250; A.play('noise', { vol: 0.4 }); } else if (e.type === 'camsOff') A.play('switch', { vol: 0.4 });
  else if (e.type === 'nope') A.play('switch', { vol: 0.3, rate: 0.6 });
  else if (e.type === 'burst') { A.play('roar_02', { ...at, vol: 2.5, rate: 0.62, reach: 6 }); A.play('scream_01', { ...at, vol: 1.2, rate: 0.55, reach: 6 }); A.play('sheet', { ...at, vol: 1.4 }); fear = 1; }
  else if (e.type === 'chase') roar(at, c);
  else if (e.type === 'loose') { A.play('metalslam', { vol: 1, rate: 0.5 }); A.play('roar_01', { vol: 0.6, rate: 0.5, delay: 0.5 }); say(g.you.beast ? 'Hunt.' : 'Hunters released.', 4); }
  else if (e.type === 'box') { A.play('switch', { vol: 1, rate: 0.6 }); A.play('metalslam', { vol: 0.5, rate: 0.8, delay: 0.1 }); say(e.left ? `Breaker activated: ${e.name}. ${g.need - e.left}/${g.need}` : 'All breakers active.', 6); lampKick = 0.5; }
  else if (e.type === 'opened') A.play('door', { x: e.x, z: e.z, vol: 1.2, rate: 0.7, reach: 4 });
  else if (e.type === 'flat') { A.play('switch', { vol: 0.4, rate: 0.5 }); say('Your torch is flat. Take the batteries out of an old torch, or leave it off for a moment.', 6); }
  else if (e.type === 'cell') { if (mine(e)) { g.you.battery = 1; A.play('switch', { vol: 0.6, rate: 1.4 }); say('Fresh batteries.', 2.5); } }
  else if (e.type === 'warn') { A.play('noise', { ...M.INTERCOM, vol: 1.2, rate: 0.5, reach: 14 }); A.play('cough_01', { vol: 0.5, rate: 0.55, delay: 0.6 }); fear = 0.5; say(e.n === 1 ? '“Who is working in my dark?” asks the intercom. The intercom has no power.' : '“I am coming to see you now,” says the intercom. “Do keep still.”', 7); }
  else if (e.type === 'doctor') { const go = () => { say(`Dr. Wren only walks in the dark, and he opens cabinets. Turn on the fuse box in the ${M.roomName(M.FUSE)}!`, 9); }; played.has('doctor') ? go() : cut(['doctor'], go); A.play('cough_01', { x: g.doc.x, z: g.doc.z, vol: 1.6, rate: 0.55, reach: 12 }); }
  else if (e.type === 'cower') A.play('bug_03', { ...at, vol: 1.4, rate: 1.3, reach: 5 });
  else if (e.type === 'flee') A.play('scream_02', { ...at, vol: 1.3, rate: 1.5, reach: 6 });
  else if (e.type === 'fetch') A.play('eat_01', { x: e.x, z: e.z, vol: 1.2, rate: 0.9, reach: 5 });
  else if (e.type === 'lost') A.play(any(its(c).calls), { ...at, vol: 1.2, rate: its(c).low, reach: 6 });
  else if (e.type === 'take') { const l = g.loot[e.i]; l.tagged = true; if (mine(e)) { A.play('sheet', { vol: 0.35, rate: 1.7 }); A.play('switch', { vol: 0.4, rate: 1.3, delay: 0.12 }); say(`Tagged: ${lootName(l.kind)}. ${G.room(g, g.you) ? `Room for ${G.room(g, g.you)} more.` : 'Your hands are full. Take it all to the sale crate.'}`, 3.5); } }
  else if (e.type === 'drop') { A.play('slam', { x: M.CRATE.x, z: M.CRATE.z, vol: 0.8, rate: 1.2 }); if (mine(e)) say(`${e.n} ${e.n === 1 ? 'thing' : 'things'} in the crate. That is safe now.`, 3.5); }
  else if (e.type === 'job') { const text = `${g.coop ? `${named(e.who)}, ${G.JOBS[e.id]}` : G.JOBS[e.id]}: job done. ${G.money(G.BONUS)} bonus.`; setTimeout(() => { if (mode === 'play' && performance.now() > lineEnd) say(text, 5); }, e.id === 'power' || e.id === 'tapes' ? 200 : 0); }
  else if (e.type === 'spot') { A.play('switch', { vol: 0.5, rate: 1.8 }); if (mine(e) && e.n < 3) say(`Seen. ${3 - e.n} more ${e.n === 2 ? 'room' : 'rooms'}.`, 3); }
  else if (e.type === 'scene') { if (!film) cut([e.name]); }
  else if (e.type === 'gone') say(g.rules ? `${e.name} disconnected.` : `${e.name} left. Their things are on the floor and their job is yours to share.`, 7);
  else if (e.type === 'left') say(g.rules ? (mine(e) ? 'You escaped.' : `${named(e.who)} escaped.`) : mine(e) ? 'You are out. The van waits for the others.' : `${named(e.who)} is out. The van leaves in ${G.LEAVE_TIME} seconds.`, 6);
  else if (e.type === 'shut') { loops.motor?.stop(); loops.motor = null; A.play('metalslam', { ...bay, vol: 1.4 }); say('Nobody is left standing. The shutter falls shut, and it needs the tapes again.', 7); }
  else if (e.type === 'up') { if (mine(e)) { if (!g.host) Object.assign(g.you, { x: e.x ?? M.START.x, z: e.z ?? M.START.z, yaw: M.START.yaw, pitch: 0, breath: 1, tired: false, slow: 0, down: 0, lives: g.you.lives + 1 }); g.you.hide = null; scare = null; eye = 0.4; post.uniforms.fade.value = 0; say(g.rules ? `Respawned. ${g.you.lives + 1 >= Big.LIVES ? 'Last life.' : `${Big.LIVES - g.you.lives} lives left.`}` : 'You wake up in Reception. What you carried is where you fell.', 6); } }
  else if (e.type === 'grab' && !mine(e)) A.play('squeak', { x: e.x, z: e.z, vol: 1, rate: 0.7 });
  else if (e.type === 'grab') { if (!g.host) g.you.slow = 1.6; A.play('squeak', { vol: 1, rate: 0.7 }); A.play('jumpscare', { vol: 0.35, rate: 1.5 }); fear = 0.8; }
  else if (e.type === 'caughtMoving') A.play('squeak', { x: e.x, z: e.z, vol: 0.9, rate: 1.1 });
  else if (e.type === 'tired') A.play('tired', { vol: 0.5 });
  else if (e.type === 'opening') { A.play('metalslam', { ...bay, vol: 1.4 }); loops.motor = A.play('machine', { ...bay, loop: true, vol: 1.6, rate: 0.6, reach: 7 }); if (g.rules) say(g.you.beast ? 'Both exits are opening, north and south.' : 'All breakers active. Two exits, north and south. Follow the green lights.', 8); else if (!played.has('opening')) cut(['opening'], () => roar({ x: g.cat.x, z: g.cat.z, reach: 12 })); }
  else if (e.type === 'open') { loops.motor?.stop(); loops.motor = null; A.play('slam', { ...bay, vol: 2, reach: 8 }); if (g.rules) { A.play('metalslam', { vol: 0.8, rate: 0.7 }); say(g.you.beast ? 'Exits open. Stop them. Camp too long and you cannot attack.' : `Exits open. ${Big.GATE} seconds to escape.`, 7); } }
  else if (e.type === 'dead' && !mine(e)) { const p = G.who(g, e.who); A.play('scream_01', { x: p?.x ?? c.x, z: p?.z ?? c.z, vol: 1.6, rate: 0.7, reach: 8 }); say(g.rules && p?.lost ? `${named(e.who)} eliminated. Mannequin in play.` : e.by === g.you.seat ? `You caught ${named(e.who)}.` : `${named(e.who)} is down.`, 4); if (e.by === g.you.seat && !g.host) { g.you.rest = 4; g.you.charge = 1; Big.spent(g.you); Big.stepOut(g, g.you); } }
  else if (e.type === 'dead') { if (g.coop && !g.host && !g.you.out) g.you.down = G.DOWN_TIME; show('paper', false); if (mode === 'read') mode = 'play'; startScare(e.how === 'doctor', e.beast); }
  else if (e.type === 'out') { for (const k of ['box', 'motor']) { loops[k]?.stop(); loops[k] = null; } if (g.rules) { scare = null; tally = Big.result(g); if (film) endFilm(); show('menu', false); N.over(); finishBig(); return; } tally = G.result(g); if (mode === 'menu') mode = 'play'; show('menu', false); N.over(); scare = null; cut(['outside', g.deaths ? 'caught' : 'clean'], () => finish(true)); }
}
function startScare(doc, beast) {
  if (g.coop && mode !== 'play') return; // looking at the menu
  scare = { t: 0, doc, beast }; const y = g.you, o = doc ? g.doc : g.cats?.find((c) => c.beast === beast) || g.cat, a = y.cams || y.hide ? y.yaw : Math.atan2(-(o.x - y.x), -(M.beside(y.x, y.z, o.x, o.z) - y.z));
  y.cams = false; y.yaw = a; A.play('jumpscare', { vol: 0.9 }); A.play('scream_01', { vol: 0.9, rate: 0.6 }); A.play('roar_03', { vol: 1, rate: 0.5 }); show('hud', false); show('slats', false);
}
// The big game: who got out, who did not, and who did it
function finishBig() {
  mode = 'end'; document.exitPointerLock?.(); for (const k of ['hud', 'slats', 'paper', 'plan', 'air']) show(k, false); onAir = ''; show('end', true); const { free, lost, hunters } = tally, all = free.length + lost.length, y = g.you, [h, p, b] = [$('end').querySelector('h2'), $('end').querySelector('p'), $('end').querySelector('button')], m = Math.floor(g.time / 60), s = Math.floor(g.time % 60);
  h.textContent = !free.length ? 'Hunters win' : !lost.length ? 'Survivors win' : `${free.length}/${all} escaped`; p.textContent = `${y.beast ? `${Big.BEASTS[y.beast].name}, ${y.catches} ${y.catches === 1 ? 'catch' : 'catches'}.` : y.lost ? 'Eliminated.' : 'Escaped.'} Round time ${m}:${String(s).padStart(2, '0')}`;
  const row = (a, t, cls = '') => { const li = document.createElement('li'), x = document.createElement('span'), z = document.createElement('b'); x.textContent = a; z.textContent = t; li.className = cls; li.append(x, z); return li; };
  $('tally').hidden = false; $('end').classList.add('sold'); $('tally').replaceChildren(...free.map((q) => row(q.name, 'Escaped')), ...lost.map((q) => row(q.name, 'Eliminated')), ...hunters.map((q) => row(`${q.beast}: ${q.name}`, q.catches === undefined ? '' : `${q.catches} ${q.catches === 1 ? 'catch' : 'catches'}`, 'sum')));
  b.textContent = 'Back to lobby'; b.onclick = () => { for (const k in loops) { loops[k]?.stop(); delete loops[k]; } crewRoom(); }; for (const k of ['drone', 'heart', 'chase']) loops[k]?.vol(0); b.disabled = true; setTimeout(() => { b.disabled = false; b.focus(); }, 1500);
}
function finish(won) {
  mode = 'end'; document.exitPointerLock?.(); show('hud', false); show('slats', false); show('end', true);
  const m = Math.floor(g.time / 60), s = Math.floor(g.time % 60), [h, p, b] = [$('end').querySelector('h2'), $('end').querySelector('p'), $('end').querySelector('button')];
  const T = M.STORY, k = g.deaths ? 1 : 0; h.textContent = won ? '' : scare?.doc ? 'The Doctor will see you now' : any(T.lost);
  drawTally(won); if (won) { h.textContent = tally.hit ? 'Quota met' : `${G.money(g.quota - tally.total)} short`; }
  p.textContent = won ? `${T.ends[k]}. ${m} min ${s} s, caught ${g.deaths} ${g.deaths === 1 ? 'time' : 'times'}. ${T.after[k]}` : `What you carried is lying where you were caught. ${scare?.doc ? `Dr. Wren comes when the power stays off too long. He opens cabinets. The fuse box is in the ${M.roomName(M.FUSE)}.` : T.tips[g.deaths % 2]}`;
  b.textContent = won ? (g.coop ? 'Back to lobby' : 'Go back in') : 'Try again'; for (const k of ['box', 'motor']) if (won || k === 'motor') { loops[k]?.stop(); loops[k] = null; }
  loops.chase?.vol(0); loops.heart?.vol(0);
  b.onclick = () => { if (won && g.coop) { crewRoom(); return; } if (won) { begin(); return; } G.retry(g); W.shutter.position.y = 1.5; scare = null; go(); };
  b.disabled = true; setTimeout(() => { b.disabled = false; b.focus(); }, won ? 1500 : 300); // so skipping the last scene does not skip this too
}

// What every single thing fetched, called out one after the other
function drawTally(won) {
  const sheet = $('tally'); sheet.replaceChildren(); sheet.hidden = !won; $('end').classList.toggle('sold', won); if (!won) return; const row = (what, sum, cls = '') => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = what; b.textContent = sum; li.className = cls; li.style.animationDelay = `${sheet.children.length * 0.16}s`; li.append(a, b); sheet.append(li); };
  for (const l of [...tally.items].sort((a, b) => a.value - b.value)) row(lootName(l.kind)[0].toUpperCase() + lootName(l.kind).slice(1), G.money(l.value));
  for (const j of tally.jobs) row(`${G.JOBS[j.id]}'s bonus${g.coop ? `, ${named(j.who)}` : ''}`, G.money(G.BONUS)); if (!tally.items.length) row('Nothing sold', G.money(0));
  row('Total', G.money(tally.total), 'sum'); row('Quota', G.money(g.quota), 'sum'); if (tally.missed) row(`${tally.missed} ${tally.missed === 1 ? 'thing' : 'things'} left inside`, '', 'aside'); if (tally.behind.length) row(`Left behind: ${tally.behind.join(', ')}`, '', 'aside');
}

// ---------- every frame ----------
const flick = { a: 1, next: 0 };
function lamps(now, dt) {
  lampKick = Math.max(0, lampKick - dt);
  const on = film?.lamps ?? (g.power ? (lampKick > 0 ? (Math.random() < 0.25 + (3.2 - lampKick) * 0.22 ? 1 : 0.05) : 1) : 0);
  if (now > flick.next) { flick.a = Math.random() < 0.72 ? 1 : Math.random() * 0.35; flick.next = now + (flick.a === 1 ? 100 + Math.random() * 1600 : 40 + Math.random() * 90); }
  const y = eyesOf(), near = Math.hypot(g.cat.x - y.x, M.beside(y.x, y.z, g.cat.x, g.cat.z) - y.z), upset = !film && g.power && !fearless() && ['chase', 'burst', 'search'].includes(g.cat.mode) && near < 14 ? 0.65 + Math.random() * 0.35 : 1;
  const m = on * upset * 1.05, f = on * flick.a * upset * 1.05, e = 0.62 + (g.opening ? Math.sin(now * 0.006) * 0.4 : 0);
  groups.uE.value.setRGB(0.95, 0.16, 0.06).multiplyScalar(e * (g.power ? 0.55 : 1)); groups.uM.value.setRGB(0.86, 0.95, 0.72).multiplyScalar(m); groups.uF.value.setRGB(0.80, 0.98, 0.80).multiplyScalar(f);
  W.glow.e.color.setRGB(3.2, 0.42, 0.14).multiplyScalar(e); W.glow.m.color.setRGB(2.6, 2.9, 2.2).multiplyScalar(on * upset + 0.02); W.glow.f.color.setRGB(2.4, 2.9, 2.4).multiplyScalar(on * flick.a * upset + 0.02);
  W.breakers.forEach((m, i) => { const k = 0.5 + 0.5 * (Math.sin(now * 0.005 + i) > 0); g.boxes[i].done >= 1 ? m.material.color.setRGB(0.3, 2.4, 0.5) : m.material.color.setRGB(3 * k, 0.25 * k, 0.1 * k); });
  W.led.material.color.set(!g.power ? '#250b08' : G.tapesLeft(g) ? '#ff3a1e' : '#4dff6a'); W.tapeMat.color.setScalar(1).setRGB(1.6, 0.3, 0.08).multiplyScalar(0.4 + 0.6 * (Math.sin(now * 0.004) > 0));
}
const bake = (u, x, z, y = 1.2) => { const l = lightAt(x, y, z); u.value.lerp(new V(l[0], l[1], l[2]), 0.25); };

function creatures(now, dt) {
  if (g.rules && !film) { pack(now, dt); return; } drawBeast(now, dt);

  C.dummies.forEach((v, i) => { const d = g.dummies[i]; if (!d) { v.o.visible = false; return; } v.o.position.set(d.x, 0, d.z); v.o.rotation.y = d.yaw; if (d.moving) v.mix.update(dt * 1.25); bake(v.own, d.x, d.z); v.o.visible = Math.hypot(d.x - camera.position.x, d.z - camera.position.z) < 22; });
  if (Math.hypot(M.OTHER.x - camera.position.x, M.OTHER.z - camera.position.z) < 16) C.other.mix.update(dt * 0.5);
}
// The big game: all of them at once, except the one whose eyes you look through
function pack(now, dt) {
  const y = eyesOf(), near = g.cat; C.wren.root.visible = false; for (const d of C.dummies) d.o.visible = false; if (prop) prop.visible = false; let shown = null;
  for (const c of g.cats) {
    C.cat = C.cats[c.beast]; const me = c.who === y.seat; if (c.was && !c.fake && !me) { A.play('roar_02', { x: c.x, z: c.z, vol: 2, rate: 0.62, reach: 6 }); A.play('sheet', { x: c.x, z: c.z, vol: 1.2 }); } c.was = !!c.fake; if ((me || c.inside >= 0) && !(scare && scare.beast === c.beast)) { C.cat.root.visible = false; continue; }
    g.cat = c; drawBeast(now, dt, !scare || scare.beast === c.beast); if (prop) shown = prop; prop = null;
  }
  prop = shown; if (prop) prop.visible = W.seen.has(M.roomAt(prop.position.x, prop.position.z)); g.cat = near; C.cat = C.cats[near.beast];
}
// For whom it matters: the nearest monster that is not you
function nearest() { const y = eyesOf(); g.cat = g.cats.filter((c) => c.who !== y.seat).sort((a, b) => Math.hypot(a.x - y.x, a.z - y.z) - Math.hypot(b.x - y.x, b.z - y.z))[0] || g.cats[0]; }
function drawBeast(now, dt, caught = true) {
  const y = eyesOf(), { cat } = C, real = y.cams; const [dx, dz] = M.AT[film?.shots[film.i].in] || [0, 0]; let c = film ? film.cat && { ...film.cat, x: film.cat.x + dx, z: film.cat.z + dz } : g.cat, jaw = c?.jaw ?? 0.12;
  if (prop && !g.rules) prop.visible = false;
  if (!c) { cat.root.visible = false; prop = null; c = g.cat; } else {
  prop = c.fake && !(scare && caught) ? W.fakes[c.fake.id] : null;
  cat.root.visible = !prop || real;
  const p = M.view(camera.position.x, camera.position.z, c); cat.root.position.set(p.x, p.y + (c.y || 0), p.z); cat.root.rotation.y = c.yaw;
  bake(cat.own, p.x, p.z, p.y + 1.2);
  if (prop) {
    prop.visible = !real; const l = lightAt(c.x, 0.5, c.z); W.fakeBake.value.set(l[0], l[1], l[2]);
    const breath = Math.sin(now * 0.0017), s = c.fake.s || 1, uneasy = Math.max(0, c.gaze - 1.4) * 0.012;
    prop.position.set(c.x + (Math.random() - 0.5) * uneasy, 0, c.z + (Math.random() - 0.5) * uneasy); prop.rotation.y = c.yaw + (Math.random() - 0.5) * uneasy * 1.5;
    prop.scale.set(s * (1 + breath * 0.012), s * (1 + breath * 0.02), s * (1 + breath * 0.012));
    cat.act('idle', 0.6, 0);
  } else if (scare && !scare.doc && caught) { cat.act('idle', 2.4, 0.05); jaw = 1; }
  else if (c.mode === 'burst') { cat.act('attack', 0.8, 0.1); jaw = 0.9; const k = Math.min(1, c.t * 3.2); cat.root.scale.set(k, k, k); }
  else if (c.act || c.mode === 'cower') cat.act(c.act || 'cower', c.rate || 1);
  else if (c.speed > 0.2) { cat.act('run', Math.min(2.6, Math.max(cat.slowest, c.speed / cat.pace))); jaw = c.jaw ?? (c.mode === 'chase' ? 0.65 : 0.12); }
  else cat.act('idle', 0.8);
  if (c.mode !== 'burst') cat.root.scale.setScalar(c.size || 1);
  cat.update(dt, jaw);
  }

  if (!g.rules || film) { const w = film ? film.wren && { ...film.wren, x: film.wren.x + dx, z: film.wren.z + dz } : g.doc.on || scare?.doc ? g.doc : null, v = C.wren; v.root.visible = !!w; if (w) {
    const p = M.view(camera.position.x, camera.position.z, w); v.root.position.set(p.x, p.y, p.z); v.root.rotation.y = w.yaw; bake(v.own, p.x, p.z, p.y + 1.2);
    if (scare?.doc) v.act('attack', 0.45, 0.05); else if (w.act || w.open > 0) v.act(w.act || 'attack', w.rate || 0.7); else if (w.speed > 0.2) v.act('run', Math.max(v.slowest, w.speed / v.pace)); else v.act('idle', 0.7); v.update(dt);
  } }
}

// Thirty people, twelve bodies: they go to whoever is nearest. Somebody who keeps theirs does not change clothes
function cast(y) {
  const d = (p) => Math.hypot(p.x - camera.position.x, p.z - camera.position.z), near = g.crew.filter((p) => !p.beast && !p.out && p !== y).sort((a, b) => d(a) - d(b)).slice(0, C.crew.length), taken = new Set(near.map((p) => p.seat)), idle = C.crew.filter((b) => !taken.has(b.seat));
  for (const p of near) if (!C.crew.some((b) => b.seat === p.seat)) idle.pop().wear(p.seat); for (const b of idle) b.seat = -1;
}
// Players without lives left. Never your own, and no name over it
function mannequins(dt) {
  const y = eyesOf(), d = (p) => Math.hypot(p.x - camera.position.x, p.z - camera.position.z), dolls = g.dolls.map((o, i) => ({ seat: 100 + i, x: o.x, z: o.z, yaw: o.yaw + Math.PI, on: o.on && !(y.beast === 'wren' && (y.inside === i || y.cams && y.cam === i || Math.hypot(o.x - y.x, o.z - y.z) < 0.5)) })).filter((o) => o.on), near = [...g.crew.filter((p) => p.lost && p !== g.you), ...dolls].sort((a, b) => d(a) - d(b)).slice(0, C.dummies.length);
  for (const v of C.dummies) { v.o.visible = false; if (!near.some((p) => p.seat === v.seat)) v.seat = -1; }
  for (const p of near) {
    let v = C.dummies.find((q) => q.seat === p.seat); if (!v) { v = C.dummies.find((q) => q.seat < 0); v.seat = p.seat; v.at = [p.x, p.z]; v.going = 0; }
    const moved = Math.hypot(p.x - v.at[0], p.z - v.at[1]), was = v.going; v.at = [p.x, p.z]; v.going = moved > 0.3 * dt && moved < 1 ? 0.15 : Math.max(0, v.going - dt); if (moved < 1) v.mix.update(moved * 0.8);
    if (was > 0 && !v.going && d(p) < 12) A.play('squeak', { x: p.x, z: p.z, vol: 0.7, rate: 1.1 });
    v.o.position.set(p.x, 0, p.z); v.o.rotation.y = p.yaw + Math.PI; bake(v.own, p.x, p.z); v.o.visible = W.seen.has(M.roomAt(p.x, p.z));
  }
}
// What Hush sees: noises, through walls
const pings = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, color: '#ffb27a' })); s.visible = false; s.renderOrder = 9; scene.add(s); return s; });
function noises(y, now) {
  const on = y.beast === 'hush' && !film; if (!on && !(y.beast && alerts.length) && !pings[0].visible && !pings.some((s) => s.visible)) return; let n = 0; pings[0].material.map || (() => { const t = glint(); for (const s of pings) { s.material.map = t; s.material.needsUpdate = true; } })();
  if (on) for (const p of [...g.crew, ...g.cats.filter((c) => c.who < 0)]) { if (p === y) continue; const r = Math.hypot(p.x - y.x, p.z - y.z), far = G.loudness(p.mode ? { noise: p.speed > 3.4 ? 10 : p.speed > 0.3 ? 4 : 0 } : p); if (!p.down && !p.out && r < far) p.ping = [now, p.x, p.z, 1 - r / far]; const age = p.ping ? (now - p.ping[0]) / 1400 : 1; if (age >= 1 || n >= pings.length) continue; const s = pings[n++], k = Math.hypot(p.ping[1] - y.x, p.ping[2] - y.z); s.visible = true; s.position.set(p.ping[1], 1.1, p.ping[2]); s.scale.setScalar((1 + k * 0.16) * (1 + age)); s.material.opacity = (1 - age) * (0.35 + 0.65 * p.ping[3]); }
  alerts = alerts.filter((a) => now - a[0] < 2500); if (y.beast && !film) for (const [t, x, z] of alerts) { if (n >= pings.length) break; const s = pings[n++], k = Math.hypot(x - y.x, z - y.z); if (k > 60) { s.visible = false; continue; } const f = Math.min(1, 38 / Math.max(k, 1)); s.visible = true; s.position.set(y.x + (x - y.x) * f, 1.3, y.z + (z - y.z) * f); s.scale.setScalar(2 + k * f * 0.25); s.material.opacity = 1 - (now - t) / 2500; }
  for (; n < pings.length; n++) pings[n].visible = false;
}
// The ways out, for survivors: green lights that show through walls
const beacons = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, depthWrite: false, fog: false, color: new THREE.Color(0.3, 3, 0.7) })); s.visible = false; s.renderOrder = 9; scene.add(s); return s; });
function wayOut(now) {
  const y = g.you; beacons.forEach((beacon, i) => { const e = M.EXITS[i]; beacon.visible = !!e && !!g.rules && g.opening && !film && !scare && !y.beast && !y.out; if (!beacon.visible) return;
  beacon.material.map ||= glint(); const d = Math.hypot(e.x - camera.position.x, e.z - camera.position.z), far = Math.min(1, 38 / d); // nearer than it is, or the camera would cut it off
  beacon.position.set(camera.position.x + (e.x - camera.position.x) * far, 1.7, camera.position.z + (e.z - camera.position.z) * far); beacon.scale.setScalar((3 + d * far * 0.3) * (1 + 0.15 * Math.sin(now * 0.006))); });
}
// ---------- weapons, traps and what they do ----------
let arms = [], spikes = [], traps = [], held = null, kick = 0, sparks = [], alerts = [];
function lineUpGear() { arms = spikes = traps = []; sparks.forEach((s) => s.o.removeFromParent()); sparks = []; alerts = []; held?.g.removeFromParent(); held = null; if (!g.rules) return; arms = g.arms.map((a) => W.makeGear(a.kind, 1.25)); spikes = g.spikes.map(() => W.makeGear('spikes', 0.9)); traps = []; }
// Light that lasts a moment: a flash, or the arc of a taser
function flash(x, y, z, color, size, secs, to) {
  const c = new THREE.Color(...color); let o;
  if (to) { o = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(45), 3)), new THREE.LineBasicMaterial({ color: c, transparent: true, fog: false })); o.frustumCulled = false; }
  else { o = new THREE.Sprite(new THREE.SpriteMaterial({ map: pings[0].material.map || glint(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); o.position.set(x, y, z); }
  scene.add(o); sparks.push({ o, x, y, z, to, size, secs, t: 0 });
}
function gear(now, dt) {
  if (!g.rules) return; const y = eyesOf(), at = camera.position, near = (o, r) => Math.hypot(o.x - at.x, o.z - at.z) < r && W.seen.has(M.roomAt(o.x, o.z)), idle = !film && !scare;
  g.arms.forEach((a, i) => {
    const o = arms[i], p = a.by >= 0 && G.who(g, a.by); o.g.visible = idle && !(p && (p === y || p.hide || p.out)) && near(p || a, 22); if (!o.g.visible) return;
    if (p) { const sx = -Math.sin(p.yaw), sz = -Math.cos(p.yaw); o.put(p.x + sx * 0.35 - sz * 0.25, p.crouch ? 0.75 : 1.1, p.z + sz * 0.35 + sx * 0.25); o.g.rotation.set(0, p.yaw + { taser: Math.PI / 2, portal_gun: Math.PI, beartrap: 0 }[a.kind], 0); o.body.rotation.set(0, 0, 0); }
    else { o.put(a.x, a.y + (a.kind === 'beartrap' ? 0.01 : 0.05), a.z); o.g.rotation.set(0, i * 1.9, 0); o.body.rotation.set(a.kind === 'taser' ? Math.PI / 2 : 0, 0, a.kind === 'portal_gun' ? Math.PI / 2 : 0); if (!y.beast && Math.random() < dt * 0.7 && near(a, 14)) flash(a.x, a.y + 0.2, a.z, [1.6, 1.3, 0.8], 0.5, 0.5); }
  });
  g.spikes.forEach((s, i) => { const o = spikes[i]; o.g.visible = near(s, 26); if (!o.g.visible) return; o.put(s.x, 0.005, s.z); o.g.rotation.y = s.turn; o.rise = (o.rise || 0) + ((s.up > 0 ? 1 : 0) - (o.rise || 0)) * Math.min(1, dt * (s.up > 0 ? 25 : 5)); for (const m of o.body.children) if (/Spike/.test(m.name)) m.position.y = -0.66 * (1 - o.rise); });
  while (traps.length < g.set.length) traps.push(W.makeGear('beartrap', 1)); traps.forEach((o, i) => { const s = g.set[i]; o.g.visible = !!s && near(s, y.beast ? 3.5 : 20); if (o.g.visible) { o.put(s.x, 0.01, s.z); o.g.rotation.y = s.turn / 57.3; } }); // hunters only notice it when they are almost in it
  // what you hold yourself
  const mine = g.you === y && idle && !y.hide && !y.down && !y.out && !y.beast && !y.work && !y.game && Big.armed(g, y); if (held && held.kind !== mine?.kind) { held.g.removeFromParent(); held = null; }
  if (mine && !held) { held = W.makeGear(mine.kind, { beartrap: 0.3, taser: 0.6, portal_gun: 0.5 }[mine.kind]); held.kind = mine.kind; held.g.traverse((m) => { m.castShadow = false; m.frustumCulled = false; if (m.material) m.material.color.multiplyScalar(0.3); }); } // the torch is right behind it
  kick = Math.max(0, kick - dt * 4); if (mine) { held.put(at.x, at.y - 0.6, at.z); held.g.visible = true; const r = new V(0.2, -0.2 + Math.sin(bob * 2) * 0.006, -0.42 + kick * 0.08).applyQuaternion(camera.quaternion); held.g.position.copy(at).add(r); held.g.quaternion.copy(camera.quaternion); held.body.rotation.set(kick * 0.25, { taser: Math.PI / 2, portal_gun: Math.PI, beartrap: 0.6 }[mine.kind], 0); }
  // stunned hunters crackle
  for (const c of g.cats) if ((c.stun > 0 || c.who >= 0 && G.who(g, c.who)?.dazed > 0) && c.who !== y.seat && Math.random() < dt * 14 && near(c, 25)) flash(c.x + (Math.random() - 0.5) * 0.7, 0.8 + Math.random(), c.z + (Math.random() - 0.5) * 0.7, [0.6, 1.6, 3], 0.9, 0.15);
  sparks = sparks.filter((s) => { s.t += dt; const k = s.t / s.secs; if (k >= 1) { s.o.removeFromParent(); s.o.material.dispose(); if (s.to) s.o.geometry.dispose(); return false; } s.o.material.opacity = 1 - k; if (s.to) { const p = s.o.geometry.attributes.position; for (let i = 0; i < 15; i++) { const f = i / 14, j = i && i < 14 ? 0.12 : 0; p.setXYZ(i, s.x + (s.to[0] - s.x) * f + (Math.random() - 0.5) * j, s.y + (s.to[1] - s.y) * f + (Math.random() - 0.5) * j, s.z + (s.to[2] - s.z) * f + (Math.random() - 0.5) * j); } p.needsUpdate = true; } else s.o.scale.setScalar(s.size * (0.6 + k)); return true; });
}
// True when nothing else has to be done about it
function gearNews(e) {
  const me = e.who === g.you.seat, y = g.you, c = g.cats[e.cat], own = c && c.who === y.seat, at = { x: e.x, z: e.z }, name = (k) => Big.ARMS[k].name;
  if (e.type === 'arm') { if (me) { const a = g.arms[e.i]; A.play('metalslam', { vol: 0.25, rate: 1.9 }); say(`${name(a.kind)}, ${a.uses} uses. ${Big.ARMS[a.kind].about}.`, 4); } return true; }
  if (e.type === 'empty') { if (me) say(`${name(e.kind)} used up.`, 3); return true; }
  if (e.type === 'set') { A.play('metalslam', { ...at, vol: 0.7, rate: 1.5, reach: 3 }); return true; }
  if (e.type === 'shot') {
    if (me) kick = 1; const side = me ? 0.2 : 0.25, from = [e.x + Math.cos(g.crew.find((p) => p.seat === e.who)?.yaw || 0) * side, me ? camera.position.y - 0.17 : 1.15, e.z - Math.sin(g.crew.find((p) => p.seat === e.who)?.yaw || 0) * side], zap = e.kind === 'taser'; if (me && held) from.splice(0, 3, ...held.g.position.clone().add(new V(0, 0.03, -0.12).applyQuaternion(camera.quaternion)).toArray());
    flash(...from, zap ? [0.5, 1.6, 3] : [2.4, 0.5, 3], 1, zap ? 0.3 : 0.45, [e.tx, 1.15, e.tz]); flash(e.tx, 1.15, e.tz, zap ? [0.5, 1.6, 3] : [2.4, 0.5, 3], e.hit ? 3 : 1, 0.4); A.play('noise', { x: e.x, z: e.z, vol: 1.1, rate: zap ? 2.4 : 0.8, reach: 5 }); A.play(zap ? 'bug_03' : 'scream_02', { x: e.x, z: e.z, vol: 0.5, rate: zap ? 2.2 : 2.6, reach: 4 }); if (me) say(e.hit ? 'Hit.' : 'Missed.', 1.5); return true;
  }
  if (e.type === 'stun') { if (own) { fear = 0.8; say({ taser: 'Tasered.', beartrap: 'Caught in a bear trap.', portal_gun: 'Teleported.', spikes: 'Spikes.' }[e.how] + ` Stunned for ${Math.ceil(e.secs)} seconds.`, 3); } if (c) { if (e.how === 'beartrap') A.play('metalslam', { x: c.x, z: c.z, vol: 1.6, rate: 1.2, reach: 7 }); roar({ x: c.x, z: c.z, vol: 1.2, rate: 1.1 }, c); } return true; }
  if (e.type === 'warp') { for (const [x, z] of [[e.fx, e.fz], [e.x, e.z]]) { flash(x, 1.1, z, [2.4, 0.5, 3], 7, 0.9); A.play('noise', { x, z, vol: 1, rate: 0.5, reach: 6 }); } if (own) { scare = null; post.uniforms.fade.value = 0; } return true; }
  if (e.type === 'spikes') { A.play('metalslam', { ...at, vol: 1.4, rate: 1.6, reach: 6 }); if (e.who >= 0) A.play('scream_01', { ...at, vol: 1, rate: 0.9, reach: 9 }); if (me) { fear = 1; say('Spikes. You are limping, and hunters heard you.', 4); } if (e.who >= 0) alerts.push([performance.now(), e.x, e.z]); return true; }
  if (e.type === 'spark') { A.play('noise', { ...at, vol: 1.6, rate: 1.8, reach: 12 }); flash(e.x, 1.5, e.z, [3, 2, 0.8], 2.5, 0.3); alerts.push([performance.now(), e.x, e.z]); return true; }
  if (e.type === 'sabotage') { A.play('switch', { vol: 1, rate: 0.4 }); A.play('metalslam', { vol: 0.5, rate: 0.5 }); say(`Breaker sabotaged: ${e.name}. ${g.need - Big.todo(g)}/${g.need}`, 6); lampKick = 1; return true; }
  if (e.type === 'skill') { { A.play(e.good ? 'switch' : 'noise', { vol: e.good ? 0.7 : 0.8, rate: e.good ? 1.5 : 2 }); if (!e.good) { fear = 0.5; say('Wrong. Hunters heard the sparks.', 2); } } return true; }
  return e.type === 'moved';
}
// The breaker's game, drawn like the inside of a fuse box. Wires have a letter too, for who cannot tell the colours apart
const WIRES = [['#d8432c', 'R'], ['#e2ad48', 'Y'], ['#4f9a52', 'G'], ['#4a78b8', 'B']];
function drawSkill() {
  const k = g.you.game, box = $('skill'); show('skill', !!k && mode === 'play'); if (!k) return; const [cv, p] = box.children, c = cv.getContext('2d'), ink = '#e6dabb', mark = '#e2ad48'; box.classList.toggle('bad', k.stun > 0);
  p.textContent = `${GAMES[k.kind].how}\nE: let go. ${Math.floor(g.boxes[k.i].done * 100)}%`; c.clearRect(0, 0, 720, 260); c.globalAlpha = k.stun > 0 ? 0.35 : 1; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'butt';
  const fill = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, word = (t, x, y, size, col = ink) => { c.fillStyle = col; c.font = `700 ${size}px Barlow, sans-serif`; c.fillText(t, x, y); };
  if (k.kind === 'needle' || k.kind === 'volts') { const volts = k.kind === 'volts', x0 = volts ? LOW : k.at, w = volts ? HIGH - LOW : k.w, x = volts ? k.x : Math.min(1, k.t); fill('#2a2520', 20, 100, 680, 60); fill(mark, 20 + 680 * x0, 100, 680 * w, 60); for (let i = 0; i <= 10; i++) fill(ink, 19 + i * 68, 168, 2, i % 5 ? 10 : 20); fill('#fff', 16 + 680 * x, 84, 8, 92); if (volts) { word('A', 40, 40, 44); word('D', 680, 40, 44); fill(ink, 220, 230, 280 * k.on / 2, 8); } }
  else if (k.kind === 'code') k.list.forEach((d, i) => { const x = 85 + i * 110, on = i < k.n; fill(on ? mark : '#2a2520', x - 46, 84, 92, 92); c.save(); c.translate(x, 130); c.rotate([0, Math.PI, -Math.PI / 2, Math.PI / 2][d]); c.fillStyle = on ? '#1b1612' : ink; c.beginPath(); c.moveTo(0, -32); c.lineTo(28, 2); c.lineTo(10, 2); c.lineTo(10, 30); c.lineTo(-10, 30); c.lineTo(-10, 2); c.lineTo(-28, 2); c.fill(); c.restore(); });
  else if (k.kind === 'wires') for (let i = 0; i < 4; i++) {
    const y = 38 + i * 62, [col, letter] = WIRES[i], to = k.sockets.indexOf(i), s = WIRES[k.sockets[i]]; c.strokeStyle = col; c.lineWidth = 16; c.beginPath(); c.moveTo(90, y); if (i < k.n) c.bezierCurveTo(300, y, 400, 38 + to * 62, 590, 38 + to * 62); else c.lineTo(i === k.n ? 250 : 180, y); c.stroke();
    word(letter, 60, y, 36, i === k.n ? '#fff' : ink); if (i === k.n) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(36, y - 25, 48, 50); } fill(s[0], 590, y - 22, 44, 44); word(s[1], 612, y + 2, 30, '#1b1612'); word(i + 1, 672, y, 44); }
  else for (let i = 0; i < 4; i++) { const x = 120 + i * 160, on = litSwitch(k) === i; fill(on ? mark : '#2a2520', x - 50, 40, 100, 140); fill(on ? '#fff' : '#6b6152', x - 18, on ? 56 : 112, 36, 52); word(i + 1, x, 216, 44); }
  if (k.kind === 'memory') k.list.forEach((_, i) => fill(i < k.n ? mark : '#4a4238', 360 - k.list.length * 20 + i * 40, 10, 28, 12));
}
// your friends: bodies, names, torches, footsteps
function people(now, dt) {
  const y = eyesOf(); let lit = null, ld = 10; if (g.rules) { cast(y); if (!film) mannequins(dt); } noises(y, now); wayOut(now); gear(now, dt);
  C.crew.forEach((b) => {
    const i = b.seat, p = g.coop && !film && G.who(g, i), on = p && (p !== y || p.down && !scare) && !p.out && W.seen.has(M.roomAt(p.x, M.beside(camera.position.x, camera.position.z, p.x, p.z))); b.o.visible = !!on && !p.hide; b.tag.visible = !!on && p !== g.you && !y.beast; if (!p) return;
    const moved = b.at ? Math.hypot(p.x - b.at[0], p.z - b.at[1]) : 0; b.at = [p.x, p.z]; if (dt > 0) b.speed = (b.speed || 0) + ((moved < 1 ? moved / dt : 0) - (b.speed || 0)) * Math.min(1, dt * 10);
    b.walked += moved < 1 ? moved : 0; if (b.walked > (p.crouch ? 0.8 : b.speed > 3.5 ? 1.35 : 0.95)) { b.walked = 0; if (p !== y && !p.crouch) A.play(any(steps), { x: p.x, z: p.z, y: 0.1, vol: b.speed > 3.5 ? 1 : 0.55, rate: 0.85 + Math.random() * 0.2, reach: 2 }); }
    const at = M.view(camera.position.x, camera.position.z, p);
    if (!on) return; const d = Math.hypot(at.x - camera.position.x, at.z - camera.position.z), talk = p.down ? 0 : Talk.voice.level[i] || 0;
    b.o.position.set(at.x, at.y, at.z); b.o.rotation.y = p.yaw; bake(b.own, at.x, at.z, at.y + 1.2); b.lamp.visible = p.torch && !p.down && -Math.sin(p.yaw) * (camera.position.x - p.x) - Math.cos(p.yaw) * (camera.position.z - at.z) > 0; if (p.down) b.act('Down', 1.4); else if (b.speed > 3.4) b.act('Run', b.speed / 4.4); else if (p.crouch) b.act('Crouch', b.speed > 0.3 ? 1.2 : 0); else if (b.speed > 0.3) b.act('Walk', b.speed / 1.7); else b.act('Idle', 1); b.update(dt); b.held.visible = !p.down; b.hold(p.pitch);
    b.name(p.name + (p.down ? ', down' : '')); const k = 0.19 * Math.max(1, d / 5) * (1 + (talk > 0.12 ? 0.12 : 0)); b.tag.scale.set(k * 512 / 96, k, 1); b.tag.position.set(p.hide ? p.hide.outX : at.x, at.y + (p.hide ? 1.9 : p.down ? 0.75 : p.crouch ? 1.4 : 1.94), p.hide ? p.hide.outZ : at.z); b.tag.material.opacity = d > 24 ? 0 : talk > 0.12 ? 1 : 0.72;
    if (p !== y && p.torch && !p.hide && !p.down && !p.cams && d < ld) { ld = d; lit = p; }
  });
  // A friend's torch: the fill light moves to where they point. One more real light would double every shader.
  if (lit) { const dx = -Math.sin(lit.yaw), dz = -Math.cos(lit.yaw); let k = 0.6; while (k < 2.6 && M.roomAt(lit.x + dx * (k + 0.5), lit.z + dz * (k + 0.5))) k += 0.2; const at = M.view(camera.position.x, camera.position.z, lit); spill.position.set(at.x + dx * k, at.y + Math.max(0.4, Math.min(2.4, 1.1 + Math.tan(lit.pitch) * k)), at.z + dz * k); spill.intensity = 5; }
}

// its eyes stay on you
function stare() {
  const cat = C.cat, hp = cat.head.getWorldPosition(new V()), to = camera.position;
  if (hp.distanceTo(to) < 12 && !prop) for (const e of cat.head.eyes) { const q = cat.head.worldToLocal(to.clone()).sub(e.position); e.rotation.set(Math.max(-0.5, Math.min(0.5, -Math.atan2(q.y, q.z))), Math.max(-0.7, Math.min(0.7, Math.atan2(q.x, q.z))), 0); }
}

function look(now, dt) {
  if (film) { if (mode !== 'scene') dt = 0; if (filmLook(dt)) return; }
  const y = eyesOf(), k = Math.min(1, dt * 9); // monsters see in the dark, only Hush hardly at all
  sky.intensity = y.beast && !scare ? (y.beast === 'hush' ? 0.5 : 1.1) : y.lost && !scare ? 0.7 : 0.09; scene.fog.density = y.beast === 'hush' && !scare ? 0.34 : y.beast ? 0.03 : 0.045;
  post.uniforms.cam.value = y.cams ? 1 : 0; show('cam', y.cams);
  if (mode === 'menu' && !loops.amb) { // title: look along the play hall
    const [dx, dz] = M.AT.hall; camera.position.set(17.2 + dx, 1.35, 23.2 + dz); camera.rotation.set(0.02, -0.86 + Math.sin(now * 0.0002) * 0.05, 0, 'YXZ'); torch.intensity = 26; torch.position.copy(camera.position); torch.target.position.set(24.5 + dx, 0.9 + Math.sin(now * 0.0005) * 0.2, 18 + dz); spill.intensity = 0; return;
  }
  if (y.cams && g.rules && !scare) { // the Doctor, through one of his mannequins
    const d = g.dolls[y.cam]; camera.position.set(d.x, 1.62, d.z); camera.rotation.set(y.pitch, y.yaw, 0, 'YXZ'); if (camera.fov !== 78) { camera.fov = 78; camera.updateProjectionMatrix(); }
    torch.intensity = spill.intensity = 0; dust.material.uniforms.on.value = 0; $('camName').textContent = `Mannequin ${y.cam + 1}`; return;
  }
  if (y.cams && !scare) {
    const c = M.CAMS[y.cam]; camera.position.set(c.x, c.y, c.z); camera.lookAt(c.to[0] + Math.sin(now * 0.0004) * 0.8, c.to[1], c.to[2]); camera.fov = 78; camera.updateProjectionMatrix();
    torch.position.copy(camera.position); torch.target.position.set(...c.to); torch.intensity = 22; torch.angle = 0.75; torch.color.set('#dff5e4'); spill.intensity = 0; $('camName').textContent = c.name; dust.material.uniforms.on.value = 0; return;
  }
  torch.angle = 0.5; torch.color.set('#ffe2b4'); if (camera.fov !== 70) { camera.fov = 70; camera.updateProjectionMatrix(); }
  if (scare) {
    scare.t += dt; const s = scare.t, d = Math.max(0.92, 1.9 - s * 3.4), f = new V(-Math.sin(y.yaw), 0, -Math.cos(y.yaw));
    const px = y.hide ? y.hide.x + Math.sin(y.hide.yaw) * 0.6 : y.x, pz = y.hide ? y.hide.z + Math.cos(y.hide.yaw) * 0.6 : y.z;
    const from = scare.doc ? C.wren : C.cats[scare.beast] || C.cat, { root } = from; const low = M.ground(px, pz); root.position.set(0, 0, 0); root.rotation.y = y.yaw; root.updateMatrixWorld(true); const h = from.head.getWorldPosition(new V());
    h.y += low; camera.position.set(px, h.y - 0.1, pz); root.position.set(px + f.x * d - h.x, low, pz + f.z * d - h.z); root.updateMatrixWorld(true);
    const shake = 0.05 * Math.exp(-s * 0.6); camera.lookAt(px + f.x + (Math.random() - 0.5) * shake, h.y - 0.07 + (Math.random() - 0.5) * shake, pz + f.z + (Math.random() - 0.5) * shake); camera.rotateZ(Math.sin(s * 34) * 0.05);
    torch.position.copy(camera.position).add(new V(0.15, 0.3, 0)); torch.target.position.set(px + f.x, h.y, pz + f.z); torch.intensity = 5 + Math.random() * 3; spill.intensity = 0.5; spill.position.copy(camera.position); fear = 1; post.uniforms.fade.value = s > 1.35 ? 0 : 1;
    if (s > 1.9 && mode === 'play') { if (g.coop) { scare = null; y.hide = null; fear = 0; show('hud', true); post.uniforms.fade.value = 0; if (y.lost) say('Out of lives. You are a mannequin now. Move while no survivor is watching.', 7); } else finish(false); }
    return;
  }
  const want = y.beast ? (y.fake ? 0.7 : y.inside >= 0 ? 1.62 : Big.BEASTS[y.beast].eye) : y.down ? 0.35 : y.hide ? 1.45 : y.crouch ? 0.95 : 1.62; eye += (want - eye) * k;
  const v = Math.hypot(input.forward, input.side) > 0.1 && !y.hide && y === g.you ? (input.run && !y.tired && !y.crouch ? 1 : 0.5) : 0; bob += dt * (v > 0.6 ? 11.2 : 8.4) * (v ? 1 : 0);
  const up = Math.sin(bob * 2) * 0.022 * v, side = Math.cos(bob) * 0.02 * v; roll += (-input.side * 0.012 - roll) * k;
  const hx = y.hide ? y.hide.x + Math.sin(y.hide.yaw) * 0.6 : y.x, hz = y.hide ? y.hide.z + Math.cos(y.hide.yaw) * 0.6 : y.z;
  camera.position.set(hx + Math.cos(y.yaw) * side, M.ground(hx, hz) + eye + up, hz - Math.sin(y.yaw) * side); camera.rotation.set(y.pitch, y.yaw, roll + (Math.random() - 0.5) * fear * 0.006, 'YXZ');
  // the torch lags behind your eyes a little
  const fwd = camera.getWorldDirection(new V()), right = new V(Math.cos(y.yaw), 0, -Math.sin(y.yaw));
  torch.position.copy(camera.position).addScaledVector(right, 0.2).add(new V(0, -0.2, 0));
  const goal = camera.position.clone().addScaledVector(fwd, 6); torch.target.position.lerp(goal, Math.min(1, dt * 13)); if (torch.target.position.distanceTo(goal) > 5) torch.target.position.copy(goal);
  const o = foe(), near = Math.hypot(o.x - y.x, M.beside(y.x, y.z, o.x, o.z) - y.z), bad = (awake() && !y.beast && !o.fake && near < 9 && Math.random() < 0.09) || (y.battery < 0.15 && Math.random() < 0.05) ? 0.25 : 1, on = y.torch && !y.hide && !y.down && !y.out ? G.glow(y) ** 2.2 : 0; // steeper than the rule: the picture evens brightness out
  torch.intensity += (on * bad * 46 - torch.intensity) * Math.min(1, dt * 30); spill.intensity = on * 0.35; spill.position.copy(camera.position).addScaledVector(fwd, 0.6);
  const d = dust.material.uniforms; d.at.value.copy(camera.position); d.dir.value.copy(torch.target.position).sub(torch.position).normalize(); d.on.value = on; d.t.value = now * 0.001;
}

const calm = () => !g.opening && !['chase', 'burst', 'search'].includes(g.cat.mode);
let hudKey = '', planAt = 0;
// The big game: your torch and chances, who is left, which breakers are still off
function listsBig() {
  const y = g.you, b = Big.BEASTS[y.beast], all = Big.people(g), lost = all.filter((p) => p.lost).length, free = all.filter((p) => p.out && !p.lost).length, left = Math.ceil(y.battery * 20) * 5, tab = keys.has('Tab'), wait = g.opening && g.shutter < 1, secs = Math.max(0, Math.ceil(g.leave || (wait && (1 - g.shutter) * G.SHUTTER_TIME) || (g.time < Big.HEAD_START ? Big.HEAD_START : Big.ROUND) - g.time)), off = Big.todo(g) ? [...new Set(g.boxes.filter((q) => q.done < 1).map((q) => q.name))] : [];
  const gun = Big.armed(g, y), near = !b && off.length ? g.boxes.filter((q) => q.done < 1).map((q) => [q.name, Math.hypot(q.x - y.x, q.z - y.z)]).sort((a, c) => a[1] - c[1])[0] : null;
  const key = JSON.stringify(['big', left, y.torch, y.lives, y.fake?.id, y.lost, y.stuck > 0, y.dazed > 0, y.rest > 1.2, y.tired, y.inside, Math.ceil(y.reload || 0), y.barred, y.charge, y.limp > 0, Big.armed(g, y)?.uses, Big.armed(g, y)?.kind, near?.[0], Math.round((near?.[1] || 0) / 3), wait, b && g.dolls.map((d) => d.on), all.length, lost, free, tab, secs, off, Talk.voice.on, Talk.voice.muted]); if (key === hudKey) return; hudKey = key; const el = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls }), time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, chances = Big.LIVES - y.lives;
  $('bag').replaceChildren(...(b ? [el('span', b.name), el('small', y.fake ? 'Disguised' : y.dazed ? 'Stunned' : y.barred ? 'Too long at the exit. Move away to attack' : y.reload ? `Attack ready in ${Math.ceil(y.reload)}` : y.tired ? 'Out of stamina' : y.inside >= 0 ? 'Inside a mannequin. E: step out. Q: switch' : b.about), ...(y.beast === 'wren' ? [el('small', `Mannequins ${g.dolls.filter((d) => d.on).length}/${Big.DOLLS}`)] : []), ...(y.charge && !g.opening ? [el('small', 'Sabotage ready. E at an active breaker')] : [])] : y.lost ? [el('span', 'Mannequin'), el('small', y.stuck ? 'Watched. You cannot move' : 'Unwatched. Move', y.stuck ? 'low' : '')] : [el('span', `Torch ${y.torch ? '' : 'off, '}${left}%`, left <= 25 ? 'low' : ''), el('small', `${chances > 1 ? `${chances} lives` : 'Last life'}${y.limp > 0 ? ', limping' : ''}`, chances > 1 && !(y.limp > 0) ? '' : 'low'), ...(gun ? [el('small', `${Big.ARMS[gun.kind].name}, ${gun.uses} ${gun.uses === 1 ? 'use' : 'uses'}`)] : [])]));
  $('crew').hidden = false; $('crew').replaceChildren(el('li', g.time < Big.HEAD_START ? `Hunters released in ${time}` : g.leave ? `Exits close in ${time}` : wait ? `Exits open in ${time}` : time), el('small', `Survivors ${all.length - lost - free}`), el('br'), el('small', `Escaped ${free}`), el('br'), el('small', `Mannequins ${lost}`), el('br'), el('small', b ? (!Talk.voice.on ? 'V: voice chat' : Talk.voice.muted ? 'Mic muted' : 'Mic on') : y.lost ? 'Voice chat off' : !Talk.voice.on ? 'V: voice chat. B: broadcast' : Talk.voice.muted ? 'Mic muted. B: broadcast' : 'Mic on. B: broadcast'));
  $('job').textContent = b || y.lost || !near ? '' : `Nearest breaker: ${near[0]}, ${Math.round(near[1] / 3) * 3} m`; $('list').hidden = !tab;
  if (tab) $('list').replaceChildren(el('h2', b ? b.name : y.lost ? 'Mannequin' : 'Survivor'), el('p', b ? `${b.about} Click to grab. E opens a cabinet, but only one you saw a survivor enter. Shift sprints, stamina is limited. A catch empties it, starts a ${b.cool} s attack cooldown and lets you sabotage one active breaker. Camping at an open exit blocks your attack.${y.beast === 'wren' ? ' Possess a mannequin to move into it. Stepping out or catching uses it up.' : ''}` : y.lost ? 'You move only while no survivor is watching. Hunters can see you and it does not stop you.' : `Activate ${g.need} of ${g.boxes.length} breakers, then escape through the north or south exit. Each breaker has one minigame. Mistakes cost progress and hunters hear the sparks. Off: ${off.join(', ')}.`), ...g.cats.map((c) => el('p', `${Big.BEASTS[c.beast].name}: ${c.who < 0 ? 'AI' : named(c.who)}`)), el('small', 'Copycat: slow, disguises as furniture. Conker: torchlight turns it away. Hush: blind, hunts by sound. The Doctor: hides in walking mannequins. Mannequins that move while you watch are his.'));
}
// bag, crew and jobs: only touched when something changed
function lists(now) {
  if (g.rules) { listsBig(); return; }
  const y = g.you, bag = G.bag(g, y), sold = g.loot.filter((l) => l.at === 'crate').length, tab = keys.has('Tab'), left = Math.ceil(y.battery * 20) * 5, key = JSON.stringify([left, y.torch, bag.map((l) => l.kind), sold, tab, g.jobs.map((j) => [j.who, j.n, j.done, tab && G.jobLine(g, j)]), g.coop && g.crew.map((p) => [p.name, !!p.down, p.out, (Talk.voice.level[p.seat] || 0) > 0.12]), Talk.voice.on, Talk.voice.muted]);
  if (key === hudKey) return; hudKey = key; const el = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
  $('bag').replaceChildren(...(bag.length ? bag.map((l) => el('span', lootName(l.kind))) : [el('span', 'Nothing tagged', 'none')]), el('small', `${bag.length} of ${bag.length + G.room(g, y)} carried. ${sold} in the crate.`), el('small', `Torch ${y.torch ? '' : 'off, '}${left}%`, left <= 25 ? 'low' : ''));
  $('crew').hidden = !g.coop; if (g.coop) $('crew').replaceChildren(...g.crew.map((p) => { const li = el('li', p.name + (p.down ? ', down' : p.out ? ', out' : ''), (Talk.voice.level[p.seat] || 0) > 0.12 && !p.down ? 'talks' : ''); li.style.color = INK[p.seat]; return li; }), el('small', !Talk.voice.on ? 'V turns your microphone on' : Talk.voice.muted ? 'Muted. V to talk, hold B to broadcast' : 'Microphone on. V mutes, hold B to broadcast'));
  const own = g.jobs.filter((j) => j.who === y.seat && !j.done); $('job').textContent = g.coop && own.length ? own.map((j) => `${G.JOBS[j.id]}: ${G.jobLine(g, j)}`).join('\n') : '';
  $('list').hidden = !tab; if (tab) $('list').replaceChildren(el('h2', `Quota ${G.money(g.quota)}`), ...g.jobs.map((j) => { const li = el('p', '', j.done ? 'done' : ''), me = j.who === y.seat; li.append(el('b', G.JOBS[j.id] + (g.coop ? `, ${named(j.who)}` : '')), j.done ? 'Done' : me || j.id !== 'list' ? G.jobLine(g, j) : `Only ${named(j.who)} knows what the buyer wants. Ask`); return li; }), el('small', `Each job done adds ${G.money(G.BONUS)}. Only what is in the crate, or on somebody who gets out, is sold.`));
}
function hud(now) {
  const y = g.you, t = mode === 'play' ? G.target(g) : null, p = $('prompt'), text = t && !y.cams ? t.label : '';
  if (p.dataset.t !== text) { p.dataset.t = text; p.replaceChildren(); if (text) { if (!/^(The |Voice|An old)/.test(text)) { const k = document.createElement('kbd'); k.textContent = 'E'; p.append(k); } p.append(text); } }
  const o = G.objective(g); if (o !== goalText) { goalText = o; goalAt = now; $('goal').textContent = o; }
  if (soon && !g.coop && now > lineEnd && !y.hide && !y.cams && calm()) { cut([soon]); return; } $('goal').style.opacity = now - goalAt < 9000 || keys.has('Tab') || g.opening ? 1 : 0.35;
  if (!$('plan').hidden && now - planAt > 90) { planAt = now; drawPlan($('planPic'), g); }
  if (now > lineEnd) $('line').textContent = '';
  $('breath').style.opacity = y.breath < 0.98 ? 0.8 : 0; $('breath').firstChild.style.width = `${y.breath * 100}%`; $('breath').firstChild.style.background = y.tired ? '#c2432a' : '';
  const v = eyesOf(); show('slats', !!v.hide && !scare); show('dot', !y.cams && !y.hide && v === y && !y.down); for (const id of ['goal', 'job', 'bag', 'crew']) if (y.cams || id !== 'crew') show(id, !y.cams); lists(now);
  if (g.rules) drawSkill();
  const idle = g.coop && !scare && (y.down || y.out) && (!y.lost || y.stuck > 0); show('ghost', !!idle); if (idle) $('ghost').textContent = `${y.lost ? 'Watched' : y.out ? g.rules ? 'Escaped.' : 'You are out.' : g.rules ? `Respawn in ${Math.ceil(y.down)}.` : `You are down. Back in Reception in ${Math.ceil(y.down)} s.`}${watching ? ` Watching ${watching.name}${G.active(g).length > 1 ? g.rules ? '. A / D: switch player' : ', A or D for somebody else' : ''}.` : ''}${y.out && g.leave && !g.rules ? ` The van leaves in ${Math.ceil(g.leave)} s.` : ''}`; else if (g.leave && !g.rules && !y.out && !y.cams && now > lineEnd) $('line').textContent = `The van leaves in ${Math.ceil(g.leave)} s`;
}
function sound(dt) {
  const y = eyesOf(), c = foe(), d = Math.hypot(c.x - y.x, M.beside(y.x, y.z, c.x, c.z) - y.z), hunt = fearless() ? false : g.rules ? d < 16 && c.mode === 'chase' : c === g.doc ? d < 9 : c.mode === 'chase' || c.mode === 'burst', brave = fearless(), near = awake() && !brave ? Math.max(0, 1 - d / 13) : 0;
  A.listen(camera.position.x, camera.position.y, camera.position.z, -Math.sin(y.yaw), -Math.cos(y.yaw)); if (mode !== 'play') return;
  dark -= dt; if (dark > 0) return; dark = 0.2;
  fear = Math.max(hunt ? 0.45 : 0, fear * 0.86); loops.drone?.vol(near * 0.5); loops.heart?.vol(near * (y.hide ? 1.4 : 0.8)); loops.heart?.rate(hunt ? 1.6 : 1); loops.chase?.vol(hunt ? 0.55 : 0); loops.box?.dull(); loops.motor?.dull();
  if (g.doc.on && Math.random() < 0.035) A.play(any(['cough_01', 'breath']), { x: c.x, z: c.z, vol: 1.4, rate: 0.55, reach: 6 });
  if (g.power && c.mode !== 'pen' && !(c.inside >= 0) && (c.speed || (c.beast || M.STORY.beast) === 'hush') && Math.random() < its().often) A.play(any(its().calls), { x: c.x, z: c.z, vol: 1.3, rate: its().low + Math.random() * 0.15, reach: 5 });
  if (c.fake && !brave && d < 5 && Math.random() < 0.06) A.play('breath', { x: c.x, z: c.z, vol: 0.7, rate: 0.6, reach: 2 });
}
// How far left and right the picture reaches on the plan: [direction, half angle]. Looking up or down widens it, up to all round
const ahead = new V();
function inFrame() { camera.getWorldDirection(ahead); const v = Math.tan(camera.fov * Math.PI / 360), deep = Math.hypot(ahead.x, ahead.z) - v * Math.abs(ahead.y); return deep < 0.15 ? [] : [Math.atan2(-ahead.x, -ahead.z), Math.min(Math.PI, Math.atan(v * camera.aspect / deep) + 0.2)]; }
let docStep = 0, called = 0;
// Voices in the big game: whoever is within earshot. You call at most four, the others call you
function callNear() {
  if (!net.peer) return; const y = eyesOf(), d = (p) => { const q = G.who(g, p.seat); return q ? Math.hypot(q.x - y.x, q.z - y.z) : 99; }, air = (p) => { const q = G.who(g, p.seat); return !g.you.beast && q && !q.beast && (g.you.aired || q.aired); }, near = net.players.filter((p) => air(p) || d(p) < (Talk.linked(p.id) ? 28 : 22)), below = near.filter((p) => p.seat < net.seat).sort((a, b) => d(a) - d(b)); Talk.roster(near, net.seat, [...new Set([...below.slice(0, 4), ...below.filter(air)])]); // shortcut: whoever broadcasts is connected to every survivor, about 1 Mbit/s up with 30 people; if many do it at once, send it through the host
}
// The rules move on. Alone, only while you are playing. In a crew, always: nobody can pause for the others
function advance(now, dt) {
  if (g.coop ? mode === 'end' : mode !== 'play') return;
  if (mode === 'play') {
    input.forward = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')); input.side = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft'));
    input.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); input.use = keys.has('KeyE'); if (g.you.hide || g.you.down || g.you.lost) input.crouch = false;
  }
  g.you.film = !!film; if (g.coop) { radio(now); N.glide(g, dt); for (const p of g.crew) if (!g.rules || p === g.you) p.loud = !p.radio && (Talk.voice.level[p.seat] || 0) > 0.12; if (g.rules && now - called > 1000) { called = now; callNear(); } } G.step(g, dt, mode === 'play' && !scare ? input : null);
  if (soon && g.coop && g.host && !film && !g.hold && now > lineEnd && calm()) { g.events.push({ type: 'scene', name: soon }); soon = null; }
  if (g.coop) N.sync(g, now); for (const e of g.events.splice(0)) react(e);
  for (const c of g.cats || [g.cat]) { const [foot, rate, hard, stride] = its(c).feet, run = c.mode === 'chase' ? 1.4 : 1, last = c.foot || 0; if (c.step - last > stride * run || c.step < last) { c.foot = c.step; if (!(c.inside >= 0)) A.play(foot, { x: c.x, z: c.z, y: 0, vol: hard * (run > 1 ? 1.4 : 0.55) * (c.who === g.you.seat ? 0.3 : 1), rate, reach: 4 }); } }
  if (g.doc.on && Math.abs(g.doc.step - docStep) > 0.75) { docStep = g.doc.step; A.play('step3', { x: g.doc.x, z: g.doc.z, y: 0, vol: 1.1, rate: 0.6, reach: 5 }); }
  if (!film) for (const s of W.shutters) s.position.y = 1.5 + (g.opening ? g.shutter * 2.75 + (g.shutter < 1 ? Math.random() * 0.006 : 0) : 0);
}
// A hidden tab draws nothing, but the others are still playing
let hiddenAt = 0; setInterval(() => { const now = performance.now(), gap = Math.min(3, (now - hiddenAt) / 1000); hiddenAt = now; if (!document.hidden || !g.coop) return; for (let t = gap; t > 0 && g.coop; t -= 0.05) advance(now, Math.min(0.05, t)); if (film && g.coop) { film.t += gap; film.age += gap; if (film.t >= film.shots[film.i].secs) nextShot(); } last = now; Talk.update(g.coop && mode !== 'end' ? g : null, eyesOf()); }, 50);
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  // in a crew a slow computer has to keep up with the others: several small steps instead of slow motion
  for (let t = g.coop ? Math.min(0.5, raw) : dt; t > 1e-4; t -= 0.05) advance(now, Math.min(0.05, t)); if (g.rules && !film) nearest(); if (mode === 'play') { sound(dt); hud(now); }
  if (net.role) { Talk.update(g.coop && mode !== 'end' && net.playing ? g : null, eyesOf()); if (mode === 'menu') for (const li of $('crewList').children) li.classList.toggle('talks', (Talk.voice.level[li.dataset.seat] || 0) > 0.12); }
  if (['play', 'menu', 'read', 'scene'].includes(mode)) {
    // a scene moves the actors first, so nothing shows up one frame late
    const live = mode === 'play' || mode === 'scene' || g.coop ? dt : 0; if (film) look(now, g.coop ? Math.min(0.5, raw) : dt); lamps(now, dt); creatures(now, live); if (!film) look(now, dt); stare(); people(now, live); for (const l of loot) l.show(now, camera.position); cells.forEach((o, i) => { const c = g.cells[i]; o.visible = !c.got && Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 14 && W.seen.has(M.roomAt(c.x, c.z)); });
    if (mode === 'end') return;
    const s = film?.shots[film.i], out = s?.from, eyeAt = camera.position; if (out) W.cull(out[0] + M.AT[s.in][0], out[1]); else W.cull(eyeAt.x, eyeAt.z, ...inFrame());
    for (const c of g.rules ? g.cats.map((q) => C.cats[q.beast]) : [C.cat]) { c.detail(camera.position.distanceTo(c.root.position)); if (!scare && !W.home.visible && !W.seen.has(M.roomAt(c.root.position.x, c.root.position.z))) c.root.visible = false; } if (!scare && !W.home.visible && !W.seen.has(M.roomAt(C.wren.root.position.x, C.wren.root.position.z))) C.wren.root.visible = false; g.dummies.forEach((d, i) => { if (!W.seen.has(M.roomAt(d.x, d.z))) C.dummies[i].o.visible = false; });
    const u = post.uniforms; u.time.value = now * 0.001 % 100; u.bright.value = set.bright; u.fear.value = fear; if (!scare) u.fade.value = Math.min(1, u.fade.value + dt * 0.8); draw(); pace(raw);
  }
}
// Keep it smooth: draw fewer pixels when the PC falls behind
let sum = 0, count = 0;
function pace(raw) { if (raw > 0.25) return; sum += raw; if (++count < 45) return; const ms = sum / count * 1000; sum = count = 0; const was = sharp; if (ms > 21) sharp = Math.max(0.45, sharp - 0.07); else if (ms < 17.2) sharp = Math.min(1, sharp + 0.02); if (Math.abs(was - sharp) > 0.001) size(); }

try {
  loading(set.map); await Promise.all([loadProps(set.map), A.load().catch((e) => console.warn('No sound:', e.message))]);
  $('play').textContent = 'Waking it up'; await swap(set.map); g = G.newGame(); C = await loadCreatures(scene); await C.fetch(M.STORY.beast); C.use(M.STORY.beast); C.other.home(); fresh(); warm();
  toMenu(true); { const code = new URLSearchParams(location.search).get('join'); if (code) { crewRoom(); $('codeIn').value = code.slice(0, 5).toUpperCase(); (set.name ? $('joinGo') : $('who')).focus(); } } renderer.setAnimationLoop(frame); loading(); for (const id in M.MAPS) new Image().src = `assets/art/load_${id}.webp`; // the next loading screen shows at once
  if (TEST) window.T = { useMap, A, inFrame, get g() { return g; }, G, M, get C() { return C; }, get W() { return W; }, camera, renderer, scene, go, set: (f) => f(g), get mode() { return mode; }, get film() { return film; }, cut, get sharp() { return sharp; }, cam: (n) => { g.you.cam = n; }, N, Talk, Big, input, keys, get loot() { return loot; }, get watching() { return watching; }, get tally() { return tally; }, get cells() { return cells; }, get held() { return held; }, get scare() { return scare; } };
} catch (e) { console.error(e); loading(); $('play').textContent = 'Could not load'; $('blurb').textContent = `Something is missing: ${e.message}`; }
