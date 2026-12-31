// Printed things: posters, papers and painted signs, drawn once onto canvases.
import * as THREE from 'three';

const INK = '#2b2320', PAPER = '#e6d8b5', GINGER = '#c96f2b', RED = '#a93526', TEAL = '#2f6c6b';
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Years of damp, sun and fingers
function wear(g, w, h, amount = 1) {
  for (let i = 0; i < 900 * amount; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,25,10' : '235,220,190'},${Math.random() * 0.13})`; const r = Math.random() ** 3 * 14; g.fillRect(Math.random() * w, Math.random() * h, r, r * Math.random() * 2); }
  for (let i = 0; i < 5 * amount; i++) { const x = Math.random() * w, r = 40 + Math.random() * w * 0.3, q = g.createRadialGradient(x, h * Math.random(), 0, x, h / 2, r); q.addColorStop(0, 'rgba(60,35,10,.22)'); q.addColorStop(1, 'rgba(60,35,10,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
}
function cat(g, x, y, s, { fur = GINGER, eyes = 'open', grin = 1 } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 0.05; g.strokeStyle = INK;
  g.fillStyle = fur;
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 0.86, -0.25); g.lineTo(k * 0.84, -1.08); g.lineTo(k * 0.2, -0.72); g.closePath(); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(0, 0, 0.98, 0.84, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#6b3316'; for (const k of [-0.24, 0, 0.24]) { g.beginPath(); g.moveTo(k - 0.06, -0.8); g.lineTo(k * 0.7, -0.38); g.lineTo(k + 0.07, -0.8); g.fill(); }
  g.fillStyle = '#efe0bd'; g.beginPath(); g.ellipse(0, 0.36, 0.62, 0.4, 0, 0, 7); g.fill();
  for (const k of [-1, 1]) {
    g.fillStyle = '#f6eed8'; g.beginPath(); g.ellipse(k * 0.37, -0.12, 0.23, 0.27, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); eyes === 'open' ? g.ellipse(k * 0.35, -0.08, 0.12, 0.17, 0, 0, 7) : g.ellipse(k * 0.37, -0.1, 0.035, 0.05, 0, 0, 7); g.fill();
    g.beginPath(); for (const q of [0, 0.13]) { g.moveTo(k * 0.55, 0.2 + q); g.lineTo(k * 1.2, 0.1 + q * 2.2); } g.stroke();
  }
  g.fillStyle = RED; g.beginPath(); g.moveTo(-0.1, 0.1); g.lineTo(0.1, 0.1); g.lineTo(0, 0.22); g.fill();
  g.beginPath(); g.moveTo(-0.45 * grin, 0.34); g.quadraticCurveTo(0, 0.34 + 0.42 * grin, 0.45 * grin, 0.34); g.closePath(); g.fillStyle = '#4a1712'; g.fill(); g.stroke();
  g.restore();
}
const font = (g, px, f = 'Chango') => { g.font = `${px}px ${f}`; };
function fit(g, text, x, y, max, px) { font(g, px); const w = g.measureText(text).width; if (w > max) font(g, px * max / w); g.fillText(text, x, y); }

export const posters = () => [
  canvas(512, 724, (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = TEAL; g.beginPath(); g.arc(w / 2, 330, 215, 0, 7); g.fill(); cat(g, w / 2, 350, 165); g.textAlign = 'center'; g.fillStyle = RED; fit(g, 'Copycat', w / 2, 108, 440, 92); g.fillStyle = INK; fit(g, 'says what', w / 2, 622, 380, 56); fit(g, 'YOU say!', w / 2, 684, 380, 64); wear(g, w, h); }),
  canvas(512, 724, (g, w, h) => { g.fillStyle = '#b9462c'; g.fillRect(0, 0, w, h); g.fillStyle = PAPER; g.fillRect(28, 28, w - 56, h - 200); for (let i = 0; i < 6; i++) cat(g, 135 + i % 2 * 240, 130 + (i / 2 | 0) * 165, 68, i === 4 ? { eyes: 'pin', grin: 1.35 } : {}); g.textAlign = 'center'; g.fillStyle = PAPER; fit(g, 'Which one is', w / 2, 612, 420, 52); fit(g, 'the real me?', w / 2, 676, 420, 58); wear(g, w, h); }),
  canvas(724, 512, (g, w, h) => { g.fillStyle = TEAL; g.fillRect(0, 0, w, h); g.fillStyle = PAPER; g.textAlign = 'left'; fit(g, 'Sit still.', 44, 150, 400, 84); fit(g, 'He is learning', 44, 238, 380, 64); fit(g, 'to be a chair.', 44, 312, 380, 64); cat(g, 560, 330, 140, { eyes: 'pin' }); wear(g, w, h); }),
  canvas(724, 512, (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 5; g.fillStyle = INK; g.textAlign = 'left'; fit(g, 'Brindle & Sons', 40, 84, 560, 62); font(g, 25, 'Barlow'); g.fillText('Talking toys since 1961. The staff of the Harrow Road works, 1984.', 42, 126); for (let i = 0; i < 11; i++) { const x = 70 + i * 58, y = 260 + (i % 2) * 50; g.fillStyle = '#7d6a52'; g.beginPath(); g.ellipse(x, y + 120, 34, 90, 0, 0, 7); g.fill(); g.fillStyle = '#c9ab86'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); if (i === 7) cat(g, x, y - 4, 30, { fur: '#a58a63', eyes: 'pin' }); } wear(g, w, h, 1.5); }),
];
export const mural = () => canvas(1536, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#ead9ae'; fit(g, 'Copy me!', w / 2, 330, 640, 190);
  cat(g, 210, 270, 185); cat(g, w - 210, 270, 185, { eyes: 'pin', grin: 1.3 });
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.8})`; const r = Math.random() ** 4 * 34; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, r, r * 0.6, Math.random() * 3, 0, 7); g.fill(); }
});
export const sign = (text, sub = '') => canvas(512, 128, (g, w, h) => { g.fillStyle = '#dccfa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a2a20'; g.fillRect(0, 0, 16, h); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = INK; fit(g, text, 40, sub ? 50 : 66, 440, 52); font(g, 26, 'Barlow'); g.fillText(sub, 42, 98); wear(g, w, h, 0.5); });
export const note = () => canvas(256, 340, (g, w, h) => { g.fillStyle = '#e9dfc2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,30,60,.75)'; g.lineWidth = 2.4; for (let y = 44; y < h - 40; y += 21) { g.beginPath(); let x = 26; g.moveTo(x, y); const end = w - 30 - Math.random() * 60; while (x < end) { x += 5 + Math.random() * 6; g.lineTo(x, y + Math.random() * 9 - 5); } g.stroke(); } wear(g, w, h, 0.4); });
export const chalk = () => canvas(256, 400, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = 'rgba(240,238,225,.85)'; font(g, 36, 'Reenie'); g.textAlign = 'left'; ['How many', 'chairs?', '9', '9', '9', '10'].forEach((t, i) => { font(g, i > 1 ? 58 : 50, 'Reenie'); g.fillText(t, i > 1 ? 100 : 30, 56 + i * 58); if (i > 1 && i < 5) { g.lineWidth = 3; g.beginPath(); g.moveTo(90, 42 + i * 58); g.lineTo(140, 34 + i * 58); g.stroke(); } }); });
