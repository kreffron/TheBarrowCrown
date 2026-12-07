/* The look of the world outside a fight: soft shadows under trees, bushes and barrels; trees in a few shades, some a
   little taller, swaying gently; houses with roofs of different stuff (red tile, slate, thatch, brown tile, grey stone;
   a port takes slate, stone and thatch) and a chimney with smoke. Drawn around G.gfx.drawTile / drawThing and
   Field.afterThings; tinted tiles are made once and kept. */
(function () {
  const hsh = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; };
  const gfx = G.gfx, dt0 = gfx.drawTile, dth0 = gfx.drawThing, cache = {};
  // a tile drawn once through a filter onto its own little canvas
  function tinted(id, hash, key, filter) {
    const t = gfx.tiles[id]; if (!t) return null; const vi = t.v > 1 ? (hash || 0) % t.v : 0, k = id + '|' + vi + '|' + key;
    if (cache[k] !== undefined) return cache[k];
    const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16; const c = cv.getContext('2d');
    if (typeof c.filter !== 'string') return (cache[k] = null);        // no canvas filters here: plain tiles
    c.filter = filter; dt0(c, id, 0, 0, hash); return (cache[k] = cv);
  }
  const TREES = /^(tree|pine|deadtree|birch)$/, LOW = /^(bush|shrub)$/;
  const SHADE = ['brightness(.86) saturate(.95)', 'hue-rotate(-5deg) brightness(.94)', 'none', 'hue-rotate(4deg) brightness(1.04) saturate(1.06)', 'brightness(1.1) saturate(.92)'];
  const ROOFS = ['none', 'grayscale(.55) hue-rotate(195deg) brightness(.95)', 'sepia(.7) hue-rotate(5deg) saturate(1.1) brightness(1.2)', 'hue-rotate(12deg) saturate(.5) brightness(.7)', 'grayscale(.85) brightness(.85)'];
  const PORTS = /^(saltmere|tidemill|saltpans|smugglers|wreck|seacave|mirefen)$/;
  // each house's roof, found once per map: which squares, and where its chimney goes
  let regMap = null, REG = null;
  function regions() { const m = Field.map; if (regMap === m) return REG; regMap = m; REG = { at: {}, list: [] };
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (m.t[y][x] !== 'roof' || REG.at[x + ',' + y] != null) continue;
      const id = REG.list.length, q = [[x, y]], cells = []; REG.at[x + ',' + y] = id;
      while (q.length) { const [a, b] = q.pop(); cells.push([a, b]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || m.t[ny][nx] !== 'roof' || REG.at[nx + ',' + ny] != null) continue; REG.at[nx + ',' + ny] = id; q.push([nx, ny]); } }
      const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys);
      const pal = PORTS.test(m.id) ? [1, 1, 4, 2][hsh(id, 9) % 4] : [0, 0, 2, 3, 1][hsh(id + m.w, 3) % 5];
      REG.list.push({ x0, x1, y0, pal, chim: x1 - x0 >= 2 ? x0 + Math.round((x1 - x0) * (0.25 + (hsh(id, 5) % 50) / 100)) : null }); }
    return REG; }
  const outdoors = () => Field.map && !Field.map.indoor && !Field.map.def.dark;
  gfx.drawTile = function (c, id, x, y, hash) {
    if (G.scene !== 'field' || !Field.map || !Field.view || !outdoors()) return dt0.apply(this, arguments);
    const mx = Math.round((x + Field.view[0]) / 16), my = Math.round((y + Field.view[1]) / 16);
    if (TREES.test(id) || LOW.test(id)) {
      const k = hsh(mx, my), tree = TREES.test(id);
      c.fillStyle = 'rgba(10,30,10,.36)'; c.beginPath(); c.ellipse(x + 10, y + 14.5, tree ? 8 : 5.5, 2.6, 0, 0, 7); c.fill();   // a soft shadow, cast a little to the right
      const cv = tinted(id, hash, 's' + (k % 5), SHADE[k % 5]);
      c.save(); const sw = Math.sin(G.time / 900 + (k % 17)) * (tree ? 0.035 : 0.02);           // the sway: the top moves, the foot stays
      c.translate(x + 8, y + 15); c.transform(1, 0, sw, 1, 0, 0); if (tree && k % 4 === 0) c.scale(1.07, 1.1); c.translate(-(x + 8), -(y + 15));
      if (cv) c.drawImage(cv, x, y); else dt0.call(this, c, id, x, y, hash); c.restore(); return;
    }
    if (id === 'roof') { const R = regions(), rid = R.at[mx + ',' + my]; if (rid != null && R.list[rid].pal) { const cv = tinted(id, hash, 'r' + R.list[rid].pal, ROOFS[R.list[rid].pal]); if (cv) { c.drawImage(cv, x, y); return; } } }
    return dt0.apply(this, arguments);
  };
  gfx.drawThing = function (c, id, x, y) {
    if (G.scene === 'field' && outdoors() && /^(barrel|crate|cart|stall|pot|sack|boat)/.test(id)) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + 9, y + 14.5, 6, 2, 0, 0, 7); c.fill(); }
    return dth0.apply(this, arguments);
  };
  // chimneys, with smoke drifting up and off with the wind
  const atPrev = Field.afterThings;                // keep anything drawn here by earlier files (fieldfx.js: an opening chest)
  Field.afterThings = function (c, cx, cy) {
    if (atPrev) atPrev.apply(this, arguments);
    if (!outdoors()) return; const t = G.time;
    for (const [i, g] of regions().list.entries()) { if (g.chim == null) continue; const x = g.chim * 16 - cx, y = g.y0 * 16 - cy;
      if (x < -30 || x > G.W + 30 || y < -50 || y > G.H + 20) continue;
      c.fillStyle = '#5a5058'; c.fillRect(x + 4, y - 7, 8, 12); c.fillStyle = '#7a7078'; c.fillRect(x + 3, y - 9, 10, 3); c.fillStyle = '#2a2228'; c.fillRect(x + 5, y - 8, 6, 1);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 12, y - 6, 2, 11);
      if (G.fast) continue;
      for (let n = 0; n < 5; n++) { const p = (t / 2600 + n / 5 + i * 0.13) % 1, sx = x + 8 + Math.sin(p * 5 + i) * 3 + p * 10, sy = y - 10 - p * 34;
        c.fillStyle = 'rgba(210,210,220,' + (0.42 * (1 - p)) + ')'; c.beginPath(); c.arc(sx, sy, 2 + p * 5, 0, 7); c.fill(); } }
  };
})();
