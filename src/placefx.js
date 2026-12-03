/* The world answering back. Drawn around G.gfx.drawTile, G.gfx.drawSprite and Field.afterThings; nothing here moves or
   blocks anyone.
   - The name of a place, inked in the first time you set foot there (a page element, so its letters are crisp), with
     its region beneath. Later visits keep the plain toast.
   - Footprints in snow, sand, mud, marsh and ash, drawn on the ground (under tufts and people), fading over 14 s; puffs
     of dust off a dirt road; rings in the shallows as you wade.
   - Reflections: anyone at the water's edge, and the trees, walls and fences along it, mirrored and rippling.
   - Weather: puddles on the roads in the rain, with raindrops ringing them; now and then a gust carries leaves across
     (snow in the north, ash in the Ashlands).
   The ground parts follow the Ground detail option; the gusts follow Town life. */
(function () {
const ds = G.gfx.drawSprite, dt = G.gfx.drawTile;
const on = () => G.opts.detail !== false, life = () => G.opts.life !== false;
const H = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
const isWater = id => id === 'water' || id === 'shallows';
const baseOf = (m, x, y) => { const id = m.t[y] && m.t[y][x]; if (!id) return ''; const td = G.D.tiles[id]; return td && td.base ? (td.base === 'ground' ? m.def.ground : td.base) : id; };
const GROUNDISH = /^(grass|sand|path|dirt|road|snow|mud|marsh|ash|cobble|tallgrass|flowers|reeds|cattail|shallows|water)$/;

// ---------- the name of a place ----------
const regionOf = id => { const W = Menu.WORLDMAP; if (!W) return ''; let k = id; for (let i = 0; i < 4 && k; i++) { const r = W.REGIONS.find(r => r.maps.includes(k)); if (r) return r.name; k = W.PARENT[k]; } return ''; };
Field.banner = function (id) {   // true if it showed: the first time, outside a scene, for a place with a name (not a shop or a house)
  const d = G.D.maps[id]; if (!d || !d.name || /^v_/.test(id) || G.cine || G.fast || Field.map.indoor || G.flag('named.' + id)) return false;
  G.setFlag('named.' + id, 1);
  const el = document.createElement('div'); el.className = 'pbanner'; el.innerHTML = '<div class="pn"></div><div class="pr"></div>';
  el.firstChild.textContent = d.name; el.lastChild.textContent = regionOf(id); if (!el.lastChild.textContent) el.lastChild.remove();
  UI.root.appendChild(el); const t0 = Date.now(), iv = setInterval(() => { if ((G.modals && G.modals.length) || G.scene !== 'field' || Date.now() - t0 > 3800) { el.remove(); clearInterval(iv); } }, 100);   // gone if a menu or a fight takes the screen
  return true;
};

// ---------- footprints, dust, wading ----------
const PRINT = { snow: 'rgba(95,115,155,.6)', sand: 'rgba(120,90,50,.55)', mud: 'rgba(40,28,16,.55)', marsh: 'rgba(40,40,20,.5)', ash: 'rgba(30,24,22,.55)' };
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
let steps = { map: null, prints: new Map(), puffs: [], rings: [], last: null, ringAt: 0 };
function trackSteps() {
  const p = Field.p, m = Field.map; if (!p || !m) return;
  if (steps.map !== m) steps = { map: m, prints: new Map(), puffs: [], rings: [], last: null, ringAt: 0 };
  const key = p.x + ',' + p.y;
  if (steps.last && steps.last.key !== key) { const { x, y } = steps.last, g = baseOf(m, x, y);
    if (PRINT[g]) { steps.prints.set(x + ',' + y, { dir: p.dir, g, t: G.time }); if (steps.prints.size > 60) steps.prints.delete(steps.prints.keys().next().value); }
    if (/^(path|dirt|road)$/.test(g)) for (let i = 0; i < 3; i++) steps.puffs.push({ x: x * 16 + 8 + (Math.random() - .5) * 6, y: y * 16 + 14, t: G.time + i * 40, vx: (Math.random() - .5) * 0.02 }); }
  steps.last = { key, x: p.x, y: p.y };
  const px = Math.round(p.x + (p.tx - p.x) * p.t), py = Math.round(p.y + (p.ty - p.y) * p.t);
  if ((m.t[py] || [])[px] === 'shallows' && G.time - steps.ringAt > (p.moving ? 260 : 900)) { steps.ringAt = G.time; steps.rings.push({ x: (p.x + (p.tx - p.x) * p.t) * 16 + 8, y: (p.y + (p.ty - p.y) * p.t) * 16 + 14, t: G.time }); }
  while (steps.puffs.length > 40) steps.puffs.shift(); while (steps.rings.length > 12) steps.rings.shift();
}
function drawPrint(c, f, x, y) {   // two feet, along the way and to either side
  const age = (G.time - f.t) / 14000; if (age >= 1) return false; const [dx, dy] = DIRV[f.dir] || [0, 1], sx = -dy, sy = dx, cx = x + 8, cy = y + 12;
  c.save(); c.fillStyle = PRINT[f.g]; c.globalAlpha *= 0.9 * (1 - age);
  for (const [along, side] of [[-4, -1.6], [4, 1.6]]) { const px = cx + dx * along + sx * side, py = cy + dy * along + sy * side; c.beginPath(); c.ellipse(px, py, dx ? 2.2 : 1.3, dx ? 1.3 : 2.2, 0, 0, 7); c.fill(); c.beginPath(); c.arc(px + dx * 2.6, py + dy * 2.6, 0.9, 0, 7); c.fill(); }
  c.restore(); return true;
}

// ---------- reflections ----------
const tmp = document.createElement('canvas'); tmp.width = 16; tmp.height = 16; const tc = tmp.getContext('2d');
function reflect(c, x, y, t, alpha) {   // tmp upside down below y, a row at a time, rippling
  for (let r = 0; r < 16; r++) { const off = Math.round(Math.sin(t / 260 + r * 0.9) * (r > 2 ? 1 : 0.4)); c.globalAlpha = alpha * (1 - r / 20); c.drawImage(tmp, 0, 15 - r, 16, 1, x + off, y + r, 16, 1); }
  c.globalAlpha = 1;
}

// ---------- the hooks ----------
const PUDDLE = /^(path|dirt|cobble|road|mud)$/;
G.gfx.drawTile = function (c, id, x, y, hash) {
  const r = dt.apply(this, arguments), m = Field.map;
  if (G.scene !== 'field' || !m || !on() || !Field.view) return r;
  const mx = Math.round((x + Field.view[0]) / 16), my = Math.round((y + Field.view[1]) / 16), g = baseOf(m, mx, my);
  if (id !== g && !(isWater(id) && (m.t[my] || [])[mx] === id)) return r;   // only on the ground layer of the square
  if (steps.map === m && PRINT[g]) { const f = steps.prints.get(mx + ',' + my); if (f && !drawPrint(c, f, x, y)) steps.prints.delete(mx + ',' + my); }
  if (isWater(id)) {   // what stands on the bank above, mirrored into the water
    const up = (m.t[my - 1] || [])[mx], td = up && G.D.tiles[up];
    if (up && !GROUNDISH.test(up) && td && !td.base && !isWater(up)) {
      tc.setTransform(1, 0, 0, 1, -x, -(y - 16)); tc.clearRect(x, y - 16, 16, 16); dt.call(G.gfx, tc, up, x, y - 16, hash); tc.setTransform(1, 0, 0, 1, 0, 0);
      c.save(); c.beginPath(); c.rect(x, y, 16, 16); c.clip(); reflect(c, x, y, G.time + mx * 90, 0.36); c.restore(); }
    if (steps.map === m) for (const k of steps.rings) { const a = (G.time - k.t) / 1100; if (a < 0 || a >= 1 || Math.abs(k.x - (mx * 16 + 8)) > 8 || Math.abs(k.y - 14 - my * 16) > 8) continue;
      c.strokeStyle = 'rgba(230,245,250,' + (0.7 * (1 - a)).toFixed(2) + ')'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(k.x - Field.view[0], k.y - Field.view[1], 3 + a * 9, 1.2 + a * 3, 0, 0, 7); c.stroke(); } }
  if (PUDDLE.test(g) && H(mx, my) % 4 === 0 && /rain|storm/.test(Field.wxNow() || '') && !m.indoor) {   // puddles, and the rain ringing them
    const k = H(my, mx), px = x + 3 + k % 6, py = y + 6 + (k >> 3) % 5, w = 5 + k % 4;
    c.fillStyle = 'rgba(40,40,30,.25)'; c.beginPath(); c.ellipse(px + w / 2, py + 2.4, w / 2 + 1.6, 2.6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(96,128,168,.8)'; c.beginPath(); c.ellipse(px + w / 2, py + 2, w / 2 + 1, 2, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(210,228,245,.55)'; c.fillRect(px + 1, py + 1, w - 3, 1);
    const ph = ((G.time + k) % 900) / 900; c.strokeStyle = 'rgba(220,235,250,' + (0.6 * (1 - ph)).toFixed(2) + ')'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(px + 1 + (k % 3), py + 2, 0.5 + ph * 2.2, 0.3 + ph * 0.9, 0, 0, 7); c.stroke(); }
  return r;
};
G.gfx.drawSprite = function (c, name, dir, frame, x, y, scale) {
  const m = Field.map;
  if (G.scene === 'field' && m && !scale && on() && Field.view && !Field.hideP) {
    if (name === Field.leader()) trackSteps();
    const mx = Math.round((x + Field.view[0]) / 16), my = Math.round((y + Field.view[1]) / 16), below = (m.t[my + 1] || [])[mx], here = (m.t[my] || [])[mx];
    if (isWater(below) || here === 'shallows') { const wade = here === 'shallows'; tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, 16, 16); ds.call(G.gfx, tc, name, dir, frame, 0, 0, 1);
      c.save(); c.beginPath(); c.rect(x - 4, y + (wade ? 13 : 16), 24, 18); c.clip(); reflect(c, x, y + (wade ? 14 : 16), G.time + mx * 70, wade ? 0.3 : 0.34); c.restore(); }
  }
  return ds.apply(this, arguments);
};
let gust = { at: 0, next: 0, bits: [] };
const at0 = Field.afterThings; Field.afterThings = function (c, cx, cy) {
  if (at0) at0.apply(this, arguments);
  const m = Field.map; if (!m) return; const t = G.time;
  if (on() && steps.map === m) for (const d of steps.puffs) { const a = (t - d.t) / 600; if (a < 0 || a >= 1) continue;   // dust off the road
    c.fillStyle = 'rgba(200,180,140,' + (0.45 * (1 - a)).toFixed(2) + ')'; c.beginPath(); c.arc(d.x - cx + d.vx * (t - d.t) * 16, d.y - cy - a * 4, 1.5 + a * 2.5, 0, 7); c.fill(); }
  if (life() && !m.indoor && !m.def.dark && !G.fast) {   // a gust: leaves, or snow, or ash, across the screen
    if (!gust.next) gust.next = t + 6000 + Math.random() * 8000;
    if (t > gust.next) { gust.next = t + 14000 + Math.random() * 12000; gust.at = t; const g = m.def.ground, kind = g === 'snow' ? 'snow' : g === 'ash' ? 'ash' : 'leaf';
      gust.bits = Array.from({ length: kind === 'leaf' ? 22 : 34 }, (_, i) => ({ x: -10 - Math.random() * 90, y: 14 + Math.random() * (G.H - 50), s: 0.09 + Math.random() * 0.06, k: Math.random() * 6,
        c: kind === 'snow' ? '#f4f8ff' : kind === 'ash' ? ['#5a5050', '#8a7a70', '#ffb060'][i % 3] : ['#c8902a', '#a86a20', '#7a9a3a', '#d8b040'][i % 4], kind })); }
    if (gust.bits.length && t - gust.at < 6000) for (const l of gust.bits) { const a = t - gust.at, x = l.x + a * l.s, y = l.y + Math.sin(a / 220 + l.k) * 6 + a * 0.008; if (x > G.W + 10) continue;
      c.save(); c.translate(x, y); c.fillStyle = l.c; if (l.kind === 'leaf') { c.rotate(a / 120 + l.k); c.fillRect(-2, -1, 4, 2); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-2, 0.5, 4, 0.5); } else c.fillRect(0, 0, l.kind === 'snow' ? 1.5 : 1, l.kind === 'snow' ? 1.5 : 1); c.restore(); }
  }
};
})();
