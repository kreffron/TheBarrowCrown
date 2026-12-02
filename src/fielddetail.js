/* More detail outside: trees that each fit their own square (oak, pine, birch, poplar, round; three shades each;
   outlined, lit from the upper left, swaying a little), smooth wavy edges where grass meets path or sand (cut from the
   grass's own texture, rounded at corners), cobbles on town paths and ruts on country roads, patches and scatter in
   the grass, moving glints and foam at the water's edge, and houses with a ridge and eaves, timber framing, window
   boxes and door steps. Outdoor maps only; drawn around G.gfx.drawTile / drawThing (over src/fieldlook.js). Trees are
   painted once per kind and shade and kept. Option detail: false turns it off. */
(function () {
const DT = { has: () => true };
const H = (x, y, s) => { let n = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 2246822519, 1); n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; };
const rgb = (a, k) => 'rgb(' + a.map(v => Math.max(0, Math.min(255, Math.round(v * (k || 1))))).join(',') + ')';
const CL = id => /^(grass|tallgrass|flowers|fern)$/.test(id) ? 'g' : id === 'path' ? 'p' : id === 'sand' || id === 'pebbles' ? 's' : /^(water|shallows)$/.test(id) ? 'w' : id === 'marsh' ? 'm' : id === 'boardwalk' ? 'b' : null;
const groundOf = (m, x, y) => { if (x < 0 || y < 0 || x >= m.w || y >= m.h) return null; const id = m.t[y][x], d = G.D.tiles[id]; const g = d && d.base === 'ground' ? m.def.ground : d && d.base ? d.base : id; return CL(g); };   // the ground under whatever stands there
let COL0 = null; const COLS = () => COL0 || (COL0 = { g: G.gfx.avgColor('grass'), p: G.gfx.avgColor('path'), s: G.gfx.avgColor('sand'), w: G.gfx.avgColor('water'), m: G.gfx.avgColor('marsh') });   // read once the tiles are built
const town = () => /town|city/.test(Field.map.def.bg || '');
const inner = G.gfx.drawTile, innerThing = G.gfx.drawThing;
const noise = (x, y) => (Math.sin(x * 0.31 + Math.sin(y * 0.17) * 2) + Math.sin(y * 0.27 + Math.cos(x * 0.13) * 2)) / 4 + 0.5;   // slow patches
function paintTree(c, x, y, k, kind, sh) { // inside its own square: five kinds, each in a few shades, outlined, lit from the upper left
  const bx = x + 8, by = y + 15, sw = 0;
  const O = '#0c1a10';
  c.fillStyle = 'rgba(6,20,10,.42)'; c.beginPath(); c.ellipse(bx + 2, by, 6.5, 2, 0, 0, 7); c.fill();
  const blob = (pts, cols) => { for (const [dx, dy, r] of pts) { c.fillStyle = O; c.beginPath(); c.arc(bx + dx + sw, by + dy, r + 1, 0, 7); c.fill(); }
    for (const [dx, dy, r] of pts) { c.fillStyle = cols[0]; c.beginPath(); c.arc(bx + dx + sw, by + dy, r, 0, 7); c.fill(); }
    for (const [dx, dy, r] of pts) { c.fillStyle = cols[1]; c.beginPath(); c.arc(bx + dx + sw - 0.8, by + dy - 0.8, r * 0.72, 0, 7); c.fill(); }
    for (const [dx, dy, r] of pts.slice(-2)) { c.fillStyle = cols[2]; c.beginPath(); c.arc(bx + dx + sw - 1.6, by + dy - 1.8, r * 0.4, 0, 7); c.fill(); } };
  const trunk = (h, col) => { c.fillStyle = O; c.fillRect(bx - 2, by - h, 4, h); c.fillStyle = col || '#5a3a20'; c.fillRect(bx - 1, by - h, 2, h); };
  const GREENS = [['#245a28', '#327034', '#4e8c44'], ['#2a6030', '#3a7a3a', '#5a9a4a'], ['#30582a', '#447234', '#68904a']][sh];
  if (kind === 'oak') { trunk(5); blob([[-3.5, -8, 4], [3.5, -8.5, 4], [0, -11, 4.5]], GREENS);
    if (k === 0) { c.fillStyle = '#d04838'; c.fillRect(bx + 2, by - 9, 1, 1); c.fillRect(bx - 3, by - 11, 1, 1); } }
  else if (kind === 'round') { trunk(4); blob([[0, -9, 5.5]], [['#3a6a24', '#4e8430', '#72a446'], ['#5a6a20', '#728430', '#94a446'], ['#2e6a3a', '#3e8448', '#5aa060']][sh]); }
  else if (kind === 'tall') { trunk(4); blob([[0, -6, 3.6], [0, -10, 3.4], [0, -13, 2.4]], [['#1e5030', '#2c663c', '#468650'], ['#24502a', '#346a36', '#4e8a46'], ['#205a36', '#2e7044', '#4a8e5a']][sh]); }
  else if (kind === 'birch') { trunk(6, '#bdb8aa'); c.fillStyle = '#4a4440'; c.fillRect(bx - 1, by - 4, 1, 1); c.fillRect(bx, by - 2, 1, 1);
    blob([[-3, -10, 3.4], [3, -10, 3.4], [0, -12.5, 3.6]], [['#4a7a2c', '#629236', '#84b04e'], ['#6a7a24', '#8a9230', '#acb04a'], ['#4a8034', '#5e9a40', '#80b45a']][sh]); }
  else if (kind === 'pine') { c.fillStyle = O; c.fillRect(bx - 2, by - 3, 4, 3); c.fillStyle = '#4a2c18'; c.fillRect(bx - 1, by - 3, 2, 3);
    const tiers = [[6.5, 2.5, 7], [5, 7, 6], [3.5, 11, 4.5]], P = [['#123a34', '#1a4a42', '#235c52'], ['#16403a', '#1e5048', '#286258'], ['#103630', '#18463e', '#20564c']][sh];
    const tri = (w, base, h, g) => { c.beginPath(); c.moveTo(bx - w - g + sw * 0.5, by - base + g); c.lineTo(bx + sw, by - base - h - g); c.lineTo(bx + w + g + sw * 0.5, by - base + g); c.closePath(); };
    for (const [w, b, h] of tiers) { tri(w, b, h, 1); c.fillStyle = O; c.fill(); }
    tiers.forEach(([w, b, h], i) => { tri(w, b, h, 0); c.fillStyle = P[i]; c.fill(); c.save(); tri(w, b, h, 0); c.clip(); c.fillStyle = 'rgba(130,200,170,.3)'; c.fillRect(bx - w - 1, by - b - h, w + 0.5, h + 1); c.restore(); });
  }
}
const treeCache = {};
function tree(c, x, y, k) {
  const forest = Field.map.def.bg === 'forest';
  const kind = forest ? ['oak', 'pine', 'oak', 'pine', 'round', 'oak', 'pine', 'birch', 'oak', 'tall', 'pine'][k % 11] : ['oak', 'round', 'oak', 'birch', 'pine', 'oak', 'tall'][k % 7];
  const sh = (k >>> 5) % 3, apples = kind === 'oak' && k % 6 === 0, key = kind + sh + (apples ? 'a' : '');
  let cv = treeCache[key];
  if (!cv) { cv = treeCache[key] = document.createElement('canvas'); cv.width = 22; cv.height = 22; const cc = cv.getContext('2d'); paintTree(cc, 3, 4, apples ? 0 : 1, kind, sh); }
  const sw = G.fast ? 0 : Math.sin(G.time / 1100 + k % 13) * 0.025;            // the sway: the top moves, the foot stays
  c.save(); c.translate(x + 8, y + 15); c.transform(1, 0, sw, 1, 0, 0); c.drawImage(cv, -11, -15); c.restore();
}
const STILL = new WeakMap();   // map -> its painted squares, each painted the first time it comes into view
G.gfx.drawTile = function (c, id, x, y, hash) {
  if (G.scene !== 'field' || !Field.map || !Field.view || Field.map.indoor || Field.map.def.dark || G.opts.detail === false) return inner.apply(this, arguments);
  const m = Field.map, mx = Math.round((x + Field.view[0]) / 16), my = Math.round((y + Field.view[1]) / 16), k = H(mx, my, 1);
  if (DT.has(2) && /^(tree|pine)$/.test(id) && m.t[my] && m.t[my][mx] === id) { tree(c, x, y, k); return; }
  const r = inner.apply(this, arguments);
  if (!m.t[my] || m.t[my][mx] == null) return r;
  const td = G.D.tiles[m.t[my][mx]], baseId = td && td.base ? (td.base === 'ground' ? m.def.ground : td.base) : m.t[my][mx];
  const me = id === baseId ? (CL(id) || null) : null;   // ground effects only on the ground layer, not on tufts or reeds drawn over it
  // everything but the water stands still, so it is painted once per square (per visit) and then just stamped
  let cache = STILL.get(m); if (!cache) STILL.set(m, cache = new Map());
  const key = mx + ',' + my + ',' + id; let cv = cache.get(key);
  if (cv === undefined) { cv = null;
    if ((me && me !== 'w') || (DT.has(3) && /^(roof|timber|window)$/.test(id))) { cv = document.createElement('canvas'); cv.width = cv.height = 18; const oc = cv.getContext('2d'); oc.translate(1, 1); still.call(this, oc, id, 0, 0, hash, m, mx, my, k, me); }
    cache.set(key, cv); }
  if (cv) c.drawImage(cv, x - 1, y - 1);
  if (DT.has(5) && me === 'w') water(c, m, mx, my, x, y);
  return r;
};
function still(c, id, x, y, hash, m, mx, my, k, me) {   // the parts that do not move
  // 4: patches, tufts, pebbles, flowers, leaves
  if (DT.has(4) && me === 'g') { const n = noise(mx, my); c.fillStyle = n > 0.6 ? 'rgba(220,235,140,' + ((n - 0.6) * 0.35) + ')' : 'rgba(20,60,20,' + ((0.6 - n) * 0.22) + ')'; c.fillRect(x, y, 16, 16);
    const q = k % 9; if (q < 3) { const px = x + 3 + (k >> 4) % 10, py = y + 4 + (k >> 8) % 9;
      if (q === 0) { c.fillStyle = '#2e6a2a'; c.fillRect(px, py, 1, 3); c.fillRect(px + 2, py + 1, 1, 2); c.fillRect(px - 1, py + 1, 1, 2); c.fillStyle = '#6ab050'; c.fillRect(px, py, 1, 1); }
      if (q === 1) { c.fillStyle = '#8a8a80'; c.fillRect(px, py, 2, 1); c.fillStyle = '#b8b8ac'; c.fillRect(px, py - 1, 1, 1); c.fillStyle = '#7a7a70'; c.fillRect(px + 4, py + 3, 1, 1); }
      if (q === 2) { const fc = ['#f0e070', '#e8e8f0', '#d070c0', '#f09050'][(k >> 12) % 4]; c.fillStyle = fc; c.fillRect(px, py, 1, 1); c.fillRect(px + 3, py + 2, 1, 1); c.fillStyle = '#3a7a30'; c.fillRect(px, py + 1, 1, 1); } }
    if (Field.map.def.bg === 'forest' && k % 7 === 3) { c.fillStyle = ['#b86a2a', '#8a5a20', '#c8902a'][k % 3]; c.fillRect(x + (k >> 3) % 14, y + (k >> 9) % 14, 2, 1); } }
  // 6: cobbles in town, ruts on country roads, worn dirt
  if (DT.has(6) && me === 'p') { if (town()) {
      const P = COLS().p, mort = rgb(P, 0.72); c.fillStyle = mort; c.fillRect(x, y, 16, 16);
      for (let row = 0; row < 4; row++) { const off = (row + my) % 2 ? 2 : 0;
        for (let col = -1; col < 4; col++) { const sx = x + col * 4 + off, sy = y + row * 4, hh = H(mx * 5 + col, my * 4 + row, 7), v = 0.86 + (hh % 7) * 0.035, grey = (hh >>> 4) % 3;
          const base = [P[0] * v - grey * 6, P[1] * v - grey * 3, P[2] * v + grey * 4];
          const x0 = Math.max(x, sx), x1 = Math.min(x + 16, sx + 3), w = x1 - x0; if (w <= 0) continue;
          c.fillStyle = rgb(base); c.fillRect(x0, sy, w, 3); c.fillStyle = rgb(base, 1.14); if (sx >= x) c.fillRect(sx, sy, 1, 1);
          c.fillStyle = rgb(base, 0.8); c.fillRect(x0, sy + 2, w, 1); } } }
    else { const v = groundOf(m, mx, my - 1) === 'p' || groundOf(m, mx, my + 1) === 'p'; c.fillStyle = 'rgba(110,75,40,.16)'; if (v) { c.fillRect(x + 5, y, 2, 16); c.fillRect(x + 10, y, 2, 16); } else { c.fillRect(x, y + 5, 16, 2); c.fillRect(x, y + 10, 16, 2); } } }
  // 1: soft edges where ground meets ground: a gentle wave of the neighbouring ground (its own texture), continuous
  // from square to square, rounded at corners, with a faint rim where the higher ground overhangs
  if (DT.has(1) && me && me !== 'w') { const ORDER = { g: 3, m: 2, p: 1, s: 1, b: 0 }, TEX = { g: 'grass', m: 'marsh', s: 'sand', p: 'path' };
    const over = (dx, dy) => { const o = groundOf(m, mx + dx, my + dy); return o && o !== me && o !== 'w' && o !== 'b' && (ORDER[o] || 0) > (ORDER[me] || 0) ? o : null; };
    const wave = (u, seed) => 2.6 + Math.sin(u * 0.42 + seed * 1.7) * 1.2 + Math.sin(u * 1.13 + seed * 0.9) * 0.7;
    const sides = { t: over(0, -1), b: over(0, 1), l: over(-1, 0), r: over(1, 0) }, any = sides.t || sides.b || sides.l || sides.r;
    const corners = { tl: !sides.t && !sides.l && over(-1, -1), tr: !sides.t && !sides.r && over(1, -1), bl: !sides.b && !sides.l && over(-1, 1), br: !sides.b && !sides.r && over(1, 1) };
    if (any || corners.tl || corners.tr || corners.bl || corners.br) {
      const wx = mx * 16, wy = my * 16, shape = new Path2D(), rim = new Path2D(); let tex = null;
      const edge = (side, o) => { tex = tex || o; const pts = [];
        for (let i = 0; i <= 16; i++) { const d = side === 't' || side === 'b' ? wave(wx + i, side === 't' ? my : my + 1) : wave(wy + i, side === 'l' ? mx : mx + 1);
          pts.push(side === 't' ? [x + i, y + d] : side === 'b' ? [x + i, y + 16 - d] : side === 'l' ? [x + d, y + i] : [x + 16 - d, y + i]); }
        const ends = side === 't' ? [[x + 16, y], [x, y]] : side === 'b' ? [[x + 16, y + 16], [x, y + 16]] : side === 'l' ? [[x, y + 16], [x, y]] : [[x + 16, y + 16], [x + 16, y]];
        shape.moveTo(pts[0][0], pts[0][1]); for (const p of pts) shape.lineTo(p[0], p[1]); shape.lineTo(...ends[0]); shape.lineTo(...ends[1]); shape.closePath();
        rim.moveTo(pts[0][0], pts[0][1]); for (const p of pts) rim.lineTo(p[0], p[1]); };
      for (const k2 of ['t', 'b', 'l', 'r']) if (sides[k2]) edge(k2, sides[k2]);
      // outer corners (two sides of higher ground meet) are already one shape; inner corners get a rounded bite
      for (const [cn, cx2, cy2] of [['tl', x, y], ['tr', x + 16, y], ['bl', x, y + 16], ['br', x + 16, y + 16]]) if (corners[cn]) { tex = tex || corners[cn]; const r = 4.5;
        shape.moveTo(cx2, cy2); shape.arc(cx2, cy2, r, 0, 7); rim.moveTo(cx2 + r, cy2); rim.arc(cx2, cy2, r, 0, 7); }
      c.save(); c.clip(shape); inner.call(this, c, TEX[tex], x, y, hash);
      if (tex === 'g' && DT.has(4)) { const n = noise(mx, my); c.fillStyle = n > 0.6 ? 'rgba(220,235,140,' + ((n - 0.6) * 0.35) + ')' : 'rgba(20,60,20,' + ((0.6 - n) * 0.22) + ')'; c.fillRect(x, y, 16, 16); }   // the same patches as the grass beside it
      c.restore();
      c.save(); c.strokeStyle = 'rgba(70,45,20,.28)'; c.lineWidth = 1; c.translate(0, 0.6); c.stroke(rim); c.restore();          // the dirt in shadow under the grass lip
      if (tex === 'g') {
        c.fillStyle = '#2e6a2a'; for (let i = 0; i < 3; i++) { const hh = H(mx, my, i + 9); if (hh % 3) continue; const p = hh % 13 + 2; if (sides.t) c.fillRect(x + p, y + Math.round(wave(wx + p, my)) , 1, 2); if (sides.b) c.fillRect(x + p, y + 15 - Math.round(wave(wx + p, my + 1)), 1, 2); } } } }
  // 3: houses: ridge and eaves, timber framing, window boxes
  if (DT.has(3)) {
    if (id === 'roof') { const up = m.t[my - 1] && m.t[my - 1][mx] === 'roof', dn = m.t[my + 1] && m.t[my + 1][mx] === 'roof';
      if (!up) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x, y, 16, 1); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + 1, 16, 1); }
      if (!dn) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + 14, 16, 2); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y + 13, 16, 1); }
      const top = (() => { let yy = my; while (m.t[yy - 1] && m.t[yy - 1][mx] === 'roof') yy--; return yy; })(), bot = (() => { let yy = my; while (m.t[yy + 1] && m.t[yy + 1][mx] === 'roof') yy++; return yy; })(), mid = Math.round((top + bot) / 2);
      if (bot - top >= 2 && my === mid) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, y + 7, 16, 1); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, y + 6, 16, 1); }   // the ridge
      else if (my < mid) { c.fillStyle = 'rgba(255,245,220,.06)'; c.fillRect(x, y, 16, 16); } else { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x, y, 16, 16); } }   // the sunny face and the shaded one
    if (id === 'timber' || id === 'window') { const roofAbove = m.t[my - 1] && m.t[my - 1][mx] === 'roof'; if (roofAbove) { c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(x, y, 16, 3); }
      c.fillStyle = '#4a2c18'; c.fillRect(x, y + 3, 1, 13); if (id === 'timber') { c.fillRect(x + 8, y + 3, 1, 13); c.fillRect(x, y + 9, 16, 1); for (let i = 0; i < 6; i++) c.fillRect(x + 1 + i, y + 3 + i, 1, 1); }
      if (id === 'window') { c.fillStyle = '#6a3a1c'; c.fillRect(x + 3, y + 12, 10, 3); c.fillStyle = '#3a2210'; c.fillRect(x + 3, y + 14, 10, 1);
        const fc = ['#e04848', '#f0d050', '#e070c0', '#f0f0f0'][k % 4]; c.fillStyle = '#3a8a30'; c.fillRect(x + 4, y + 11, 8, 1); c.fillStyle = fc; for (let i = 0; i < 4; i++) c.fillRect(x + 4 + i * 2 + (k >> i) % 2, y + 10 + ((k >> (i + 4)) % 2), 1, 1); } } }
}
// 5: water that moves, foam at the shore, sand into the shallows
function water(c, m, mx, my, x, y) { { const t = G.time;
    c.fillStyle = 'rgba(235,248,255,.7)'; for (let i = 0; i < 3; i++) { const ph = ((t / 2400 + H(mx, my, i) / 4e9) % 1); if (ph > 0.55) continue; const lx = x + (H(mx, my, i + 4) % 11) + Math.round(ph * 4), ly = y + 3 + (H(mx, my, i + 6) % 10); c.globalAlpha = Math.sin(ph / 0.55 * Math.PI); c.fillRect(lx, ly, 3, 1); c.globalAlpha = 1; }
    for (const [dx, dy, side] of [[0, -1, 't'], [0, 1, 'b'], [-1, 0, 'l'], [1, 0, 'r']]) { const o = groundOf(m, mx + dx, my + dy); if (!o || o === 'w' || o === 'b') continue;
      const lap = 1 + Math.round((Math.sin(t / 700 + mx + my) + 1)); c.fillStyle = 'rgba(160,200,215,.55)'; if (side === 't') c.fillRect(x, y, 16, lap + 1); if (side === 'b') c.fillRect(x, y + 15 - lap, 16, lap + 1); if (side === 'l') c.fillRect(x, y, lap + 1, 16); if (side === 'r') c.fillRect(x + 15 - lap, y, lap + 1, 16);
      c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 16; i += 2) { if ((H(mx, my, i) + Math.floor(t / 400)) % 3 === 0) continue; const j = lap + 1; if (side === 't') c.fillRect(x + i, y + j, 1, 1); if (side === 'b') c.fillRect(x + i, y + 15 - j, 1, 1); if (side === 'l') c.fillRect(x + j, y + i, 1, 1); if (side === 'r') c.fillRect(x + 15 - j, y + i, 1, 1); } } }
}
G.gfx.drawThing = function (c, id, x, y) {
  if (/^door/.test(id) && G.scene === 'field' && Field.map && !Field.map.indoor && !Field.map.def.dark && G.opts.detail !== false) { c.fillStyle = '#8a8478'; c.fillRect(x + 2, y + 15, 12, 3); c.fillStyle = '#a8a294'; c.fillRect(x + 2, y + 15, 12, 1); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 2, y + 18, 12, 1);
    c.fillStyle = 'rgba(150,110,60,.45)'; c.beginPath(); c.ellipse(x + 8, y + 22, 8, 3, 0, 0, 7); c.fill(); }      // a step, and the earth worn bare in front
  return innerThing.apply(this, arguments); };
})();
