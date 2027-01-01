// The floor plan in your pocket: walls, room names, what is where, and where the crew is. Not the tapes, and not 2544.
import * as M from './map.js';
import { INK_DARK } from './art.js';

const INK = '#34345a', RED = '#8e2415';
let base = null, key = '';
const mark = {
  crate: (c, r) => c.fillRect(-r, -r, r * 2, r * 2), fuse: (c, r) => { c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r * 1.2, r); c.lineTo(-r * 1.2, r); c.fill(); }, intercom: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); },
  screens: (c, r) => { c.beginPath(); c.moveTo(0, -r * 1.4); c.lineTo(r * 1.4, 0); c.lineTo(0, r * 1.4); c.lineTo(-r * 1.4, 0); c.fill(); }, cabinet: (c, r) => { c.lineWidth = Math.max(1.5, r / 3); c.strokeRect(-r, -r * 0.7, r * 2, r * 1.4); },
};
const LEGEND_BIG = [['fuse', 'breaker off'], ['crate', 'breaker on'], ['intercom', 'exit'], ['cabinet', 'hiding spot']], LEGEND = [['crate', 'sale crate'], ['fuse', 'fuse box'], ['intercom', 'intercom, at the way out'], ['screens', 'camera screens'], ['cabinet', 'cabinet to hide in']];

// Where each floor goes on the page
function layout(w, h) {
  const floors = []; for (const up of M.STAIRS ? [0, 1] : [0]) { let x0 = 999, x1 = 0, z0 = 999, z1 = 0; for (const { at } of Object.values(M.ROOMS)) if (M.level(at[1]) === up) { x0 = Math.min(x0, at[0]); x1 = Math.max(x1, at[2] + 1); z0 = Math.min(z0, at[1] - up * M.UP); z1 = Math.max(z1, at[3] + 1 - up * M.UP); } floors.push({ up, x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 }); }
  const wide = floors.reduce((n, f) => n + f.x1 - f.x0, 0) + (floors.length - 1) * 2, tall = Math.max(...floors.map((f) => f.z1 - f.z0)), k = Math.min(w / wide, (h - 70) / tall); let x = (w - wide * k) / 2;
  for (const f of floors) { f.k = k; f.x = x - f.x0 * k; f.y = 32 - (f.z0 + f.up * M.UP) * k; x += (f.x1 - f.x0 + 2) * k; } return floors;
}
const spot = (floors, o) => { const f = floors[M.level(o.z)]; return [f.x + o.x * f.k, f.y + o.z * f.k, f.k]; };

function paper(w, h, floors) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = INK;
  for (const f of floors) {
    const { k } = f, dz = f.up * M.UP; for (let z = f.z0 + dz; z < f.z1 + dz; z++) for (let x = f.x0; x < f.x1; x++) { if (M.cell(x, z)) continue; let near = false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (M.level(z + j) === f.up && M.cell(x + i, z + j)) near = true; if (near) g.fillRect(f.x + x * k, f.y + z * k, k + 0.6, k + 0.6); }
    if (floors.length > 1) { g.font = '700 17px Barlow'; g.textAlign = 'left'; g.fillText(f.up ? 'Upstairs' : 'Ground floor', f.x + f.x0 * k, 18); }
    for (const e of M.EXITS) g.clearRect(f.x + (e.x - 1.5) * k, f.up ? -9 : f.y + (e.south ? e.z : 1) * k, 3 * k, k + 0.6);
  }
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [id, r] of Object.entries(M.ROOMS)) {
    const [a, b, k] = spot(floors, { x: r.at[0] + ({ bay: -0.5, security: -0.9 }[id] || 0), z: r.at[1] }), w = (r.at[2] - r.at[0] + 1) * k, h = (r.at[3] - r.at[1] + 1) * k;
    if (r.stair) { g.strokeStyle = INK; g.lineWidth = 1; for (let i = 0; i <= 8; i++) for (const e of [0, 3]) { g.beginPath(); g.moveTo(a + e * k, b + (2 + i / 2) * k); g.lineTo(a + (e + 2) * k, b + (2 + i / 2) * k); g.stroke(); } } if (r.way) continue;
    if (/at the back/.test(r.name) || id === 'yellow2') continue; let px = Math.max(17, Math.min(27, k * 1.9)); const lines = [r.name]; const set = () => { g.font = `${px}px Reenie`; return Math.max(...lines.map((l) => g.measureText(l).width)); };
    if (set() > w - 6 && r.name.includes(' ')) { const i = r.name.lastIndexOf(' '); lines.splice(0, 1, r.name.slice(0, i), r.name.slice(i + 1)); } if (set() > w - 4) { px *= (w - 4) / set(); set(); }
    g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#d9cdae'; for (const how of ['strokeText', 'fillText']) lines.forEach((l, i) => g[how](l, a + w / 2, b + (r.stair ? k : h / 2) + (i - (lines.length - 1) / 2) * px * 0.85));
  }
  g.fillStyle = g.strokeStyle = RED; const put = (what, o, r) => { const [x, y, k] = spot(floors, o); g.save(); g.translate(x, y); g.rotate(-(o.yaw || 0)); mark[what](g, r || Math.max(4, k * 0.42)); g.restore(); };
  for (const h of M.HIDES) put('cabinet', h); if (M.CROWD) for (const e of M.EXITS) put('intercom', { x: e.x, z: e.z + (e.south ? -1 : 1) }, 7); else { put('crate', M.CRATE); put('fuse', M.FUSE); put('intercom', M.INTERCOM); put('screens', M.DESK); } const legend = M.CROWD ? LEGEND_BIG : LEGEND;
  g.font = '500 16px Barlow'; g.textAlign = 'left'; const full = legend.reduce((n, [, t]) => n + g.measureText(t).width + 40, 0); let x = (w - full) / 2 + 8; for (const [m, t] of legend) { g.save(); g.translate(x, h - 14); g.fillStyle = g.strokeStyle = RED; mark[m](g, 5.5); g.restore(); g.fillStyle = INK; g.fillText(t, x + 12, h - 13); x += g.measureText(t).width + 40; }
  return c;
}
export function draw(canvas, g) {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; const floors = layout(w, h), now = `${M.id} ${w} ${h}`; if (now !== key) { key = now; base = paper(w, h, floors); canvas.width = w; canvas.height = h; }
  const c = canvas.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(base, 0, 0);
  for (const b of g.boxes || []) { const [x, y] = spot(floors, b); c.save(); c.translate(x, y); c.fillStyle = b.done >= 1 ? '#33562a' : RED; mark[b.done >= 1 ? 'crate' : 'fuse'](c, 7); c.restore(); }
  if (g.opening && M.CROWD) for (const e of M.EXITS) { const [x, y] = spot(floors, { x: e.x, z: e.z + (e.south ? -1 : 1) }); c.fillStyle = c.strokeStyle = '#1f7a35'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.lineWidth = 3; c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke(); }
  if (g.you.beast === 'wren') g.dolls.forEach((d, i) => { if (!d.on) return; const [x, y] = spot(floors, d); c.fillStyle = INK; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = '#e6dabb'; c.font = '700 13px Barlow'; c.textAlign = 'center'; c.fillText(i + 1, x, y + 5); });
  for (const p of g.crew) {
    if (p.out || p === g.you || !!p.beast !== !!g.you.beast) continue; const [x, y] = spot(floors, p); c.fillStyle = INK_DARK[p.seat % 5]; c.beginPath(); c.arc(x, y, g.crew.length > 8 ? 4 : 6, 0, 7); c.fill(); if (g.crew.length > 8) continue; c.font = '700 15px Barlow'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#e6dabb'; const t = p.name + (p.down ? ', down' : ''); c.strokeText(t, x, y - 11); c.fillText(t, x, y - 11);
  }
  const [x, y] = spot(floors, g.you); c.save(); c.translate(x, y); c.rotate(-g.you.yaw); c.fillStyle = RED; c.strokeStyle = '#e6dabb'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(8, 9); c.lineTo(0, 5); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
}
