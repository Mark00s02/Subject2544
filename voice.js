// Talking. Everyone is connected to everyone (WebRTC, through the same introduction as net.js). Inside the building a voice
// comes from where that person stands: quiet from far away, dull through a wall, gone beyond EAR metres. Or, if the host
// picked that, everybody hears everybody, wherever they are. Somebody who holds the broadcast key (`radio`) whispers into a walkie-talkie: all survivors hear it, hunters never do.
import * as A from './audio.js';
import { sees, over, level, RISE } from './map.js';
import { net } from './net.js';

export const EAR = 18;
export const voice = { on: false, muted: false, level: {} }; // level: seat -> 0..1, how loud they are talking
const links = new Map(), waiting = []; // links: peer id -> { call, seat, nodes }
let peer = null, out = null, mic = null, own = null;

function outlet() { // what the others receive: silent until the microphone is turned on
  const ctx = A.context(); if (!out) { const d = ctx.createMediaStreamDestination(), g = ctx.createGain(); g.gain.value = 0; g.connect(d); own = ctx.createAnalyser(); own.fftSize = 512; g.connect(own); out = { stream: d.stream, gain: g }; } return out;
}
export function attach(p) { hangUp(); peer = p; p.on('call', (c) => { waiting.push(c); roster(crew, seat); }); }
let crew = [], seat = 0;
// Call everybody with a lower seat, answer everybody else. Strangers are not answered.
// Big games: only people near you, and everybody calls just a few, or thirty connections would be too many
export function roster(players, mySeat, calls = players) {
  crew = players; seat = mySeat; if (!peer || !A.context()) return;
  for (const [id, l] of links) if (!players.some((p) => p.id === id)) { drop(id, l); }
  for (const p of calls) if (p.seat < mySeat && !links.has(p.id)) hold(p, peer.call(p.id, outlet().stream));
  for (const c of waiting.splice(0)) { const p = players.find((q) => q.id === c.peer && q.seat > mySeat); if (!p) { waiting.push(c); continue; } if (links.has(p.id)) drop(p.id, links.get(p.id)); c.answer(outlet().stream); hold(p, c); }
  if (waiting.length > 8) waiting.shift().close();
}
function hold(p, call) {
  if (!call) return; const l = { call, seat: p.seat }; links.set(p.id, l);
  call.on('stream', (s) => {
    if (l.pan) return; const ctx = A.context(), src = ctx.createMediaStreamSource(s), low = l.low = ctx.createBiquadFilter(), pan = l.pan = ctx.createPanner(), gain = l.gain = ctx.createGain(), meter = l.meter = ctx.createAnalyser(); meter.fftSize = 512;
    low.type = 'lowpass'; low.frequency.value = 16000; pan.panningModel = 'HRTF'; pan.rolloffFactor = 0; gain.gain.value = 0; src.connect(meter); src.connect(low); low.connect(gain); gain.connect(pan); pan.connect(A.calls());
    l.el = new Audio(); l.el.muted = true; l.el.srcObject = s; l.el.play().catch(() => {}); // Chrome keeps a remote voice silent unless an element plays it too
  });
  const end = () => { if (links.get(p.id) === l) drop(p.id, l); }; call.on('close', end); call.on('error', end);
}
function drop(id, l) { links.delete(id); l.call.close(); l.pan?.disconnect(); if (l.el) l.el.srcObject = null; delete voice.level[l.seat]; }
export function hangUp() { for (const [id, l] of [...links]) drop(id, l); peer = null; crew = []; waiting.length = 0; micOff(); }

export async function micOn() {
  const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch((e) => { throw new Error({ NotAllowedError: 'The browser blocked the microphone. Allow it in the address bar, then try again.', NotFoundError: 'No microphone found.' }[e.name] || 'The microphone did not start.'); });
  if (!peer) { for (const t of s.getTracks()) t.stop(); return; } // left the crew before answering the question
  micOff(); mic = { s, src: A.context().createMediaStreamSource(s) }; mic.src.connect(outlet().gain); voice.on = true; voice.muted = false;
}
export function micOff() { if (mic) { mic.src.disconnect(); for (const t of mic.s.getTracks()) t.stop(); mic = null; } voice.on = false; }

const buf = new Uint8Array(512), loud = (m) => { m.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / 512) / 14); };
// g: the running game or null in the crew room, where everybody hears everybody. ear: whose ears.
export function update(g, ear) {
  const ctx = A.context(); if (!ctx || !peer) return; const t = ctx.currentTime, all = net.talk === 'all', me = g?.you, live = voice.on && (!voice.muted || me?.radio) && !(!all && me && (me.down || me.out)); if (all) g = null;
  if (out) { out.gain.gain.setTargetAtTime(live ? 1 : 0, t, 0.03); voice.level[seat] = loud(own); }
  for (const l of links.values()) {
    if (!l.pan) continue; voice.level[l.seat] = loud(l.meter); let v = 1, clear = true; const p = g?.crew.find((q) => q.seat === l.seat);
    if (g) { if (!p || p.down || p.out || p.radio && me.beast) v = 0; else if (!p.radio) { const d = Math.hypot(p.x - ear.x, over(p.z, ear.z) - ear.z, level(p.z) === level(ear.z) ? 0 : 6); clear = sees(p.x, p.z, ear.x, ear.z); v = Math.max(0, 1 - Math.max(0, d - 2) / (EAR - 2)) ** 1.6 * (clear ? 1 : 0.7); } }
    l.gain.gain.setTargetAtTime(v * 1.4, t, 0.08); l.low.frequency.setTargetAtTime(clear ? 16000 : 650, t, 0.1); l.volume = v;
    const at = g && p && p !== ear && !p.radio ? [p.x, 1.6 + (level(p.z) - level(ear.z)) * RISE, over(p.z, ear.z)] : [ctx.listener.positionX?.value || 0, 1.6, (ctx.listener.positionZ?.value || 0) - 0.01]; if (l.pan.positionX) [l.pan.positionX.value, l.pan.positionY.value, l.pan.positionZ.value] = at; else l.pan.setPosition(...at);
  }
}
export const linked = (id) => links.has(id);
export const heard = () => [...links.values()].map((l) => ({ seat: l.seat, volume: l.volume, level: voice.level[l.seat], ready: !!l.pan })); // for the tests
