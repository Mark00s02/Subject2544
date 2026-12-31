// Printed things. The pictures are old public-domain ones, only the lettering on door signs and the chalkboard is set here.
import * as THREE from 'three';

export const INK_DARK = ['#8f6a08', '#1f4a6e', '#4d514f', '#33562a', '#43305e']; // the crew's colours, dark enough for paper
const loader = new THREE.TextureLoader();
const picture = (name) => { const t = loader.load(`assets/art/${name}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const posters = () => [1, 2, 3, 4].map((n) => picture(`poster${n}`));
export const mural = () => picture('mural');
export const note = () => picture('letter');

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  draw(c.getContext('2d'), w, h, t); return t;
}
const font = (g, px, f = 'Chango') => { g.font = `${px}px ${f}`; };
// a strip of worn painted wood with the room's name on it
const wood = new Image(), ready = new Promise((ok) => { wood.onload = ok; }); wood.src = 'assets/tex/wood_cabinet_worn_long_d.webp';
export const sign = (text) => canvas(512, 128, async (g, w, h, t) => {
  await ready; g.drawImage(wood, 0, 0, 512, 128, 0, 0, w, h);
  g.textBaseline = 'middle'; g.fillStyle = '#ead9ae'; font(g, 52); const k = g.measureText(text).width; if (k > 450) font(g, 52 * 450 / k); g.fillText(text, 32, 68); t.needsUpdate = true;
});
// a point of light on polished metal
export const glint = () => canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 30); q.addColorStop(0, '#fff'); q.addColorStop(0.08, 'rgba(255,240,205,.5)'); q.addColorStop(0.18, 'rgba(255,232,190,.08)'); q.addColorStop(0.45, 'rgba(255,232,190,.012)'); q.addColorStop(1, 'rgba(255,225,170,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
// a name over somebody's head
export const nametag = (text, color) => canvas(512, 96, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 58px Barlow'; g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(text, w / 2, h / 2, w - 20); g.fillStyle = color; g.fillText(text, w / 2, h / 2, w - 20); });
export const chalk = () => canvas(256, 400, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = 'rgba(240,238,225,.85)'; font(g, 36, 'Reenie'); g.textAlign = 'left'; ['How many', 'chairs?', '9', '9', '9', '10'].forEach((t, i) => { font(g, i > 1 ? 58 : 50, 'Reenie'); g.fillText(t, i > 1 ? 100 : 30, 56 + i * 58); if (i > 1 && i < 5) { g.lineWidth = 3; g.beginPath(); g.moveTo(90, 42 + i * 58); g.lineTo(140, 34 + i * 58); g.stroke(); } }); });
