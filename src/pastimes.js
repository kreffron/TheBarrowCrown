/* Pastimes between the fighting (data: data/ch9_world/v_pastimes.js).
   - Fishing: at a rod propped on the bank (one per sizable body of water, see fishSpots), face it and press the
     interact key. Cast, wait for the float to go under (pressing too
     soon spooks the fish), strike within a moment, then reel: press as the marker crosses the green, three times
     before you miss three. What bites depends on the water (G.D.catches by G.D.fishWhere); a catch goes in the bag.
   - The camp pot: at a campsite, with fish in the bag, cook one of G.D.recipes. Some heal now; all give everyone a
     start in the next fight (Regen, Inspired, Guard, Blessed). One meal at a time (G.S.meal).
   - Bones, at the inn tables: one die, first to 20. Roll as often as you dare; every roll adds to the pot, but the
     skull (a 1) loses it. Hold to bank it. Small stakes against whoever sits there (G.D.bonesFolk: some careful,
     some reckless).
   - Deeds: feats the DM writes in his margins (G.D.deeds, G.S.deeds by chapter): a toast when earned, a Journal page
     (Records → Deeds), and a line each in the chapter-end notebook. */
(function () {
const D = () => G.D;
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const front = () => { const p = Field.p, v = p && DIRV[p.dir]; return v ? [p.x + v[0], p.y + v[1]] : null; };
const tileAt = (x, y) => Field.tile(x, y);
const HERO = { Runa: 1, Dask: 1, Maren: 1, Finch: 1, 'The Dungeon Master': 1 };
const whoOf = d => { for (const k of JSON.stringify(d.script || d.say || '').matchAll(/\["(?:say|choice)","([^"]+)"/g)) if (!HERO[k[1]]) return k[1]; return ''; };
const rw = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));

// ================= deeds =================
G.deed = function (id) {
  if (!G.S) return; const S = G.S; S.deeds = S.deeds || {}; if (S.deeds[id]) return;
  const d = (D().deeds || []).find(x => x.id === id); if (!d) return;
  S.deeds[id] = G.flag('chapter') || 1; G.audio.sfx('quest'); UI.toast('✎ Deed: ' + d.name);
};
G.deedNotes = ch => (D().deeds || []).filter(d => G.S.deeds && G.S.deeds[d.id] === ch).map(d => 'Deed: ' + d.name + '. ' + d.desc);
Menu.deedsPage = function () {
  const all = D().deeds || [], got = all.filter(d => G.S.deeds && G.S.deeds[d.id]);
  return '<div class="sumhead">Deeds</div><div class="dim">What the Dungeon Master has written in his margins: ' + got.length + ' of ' + all.length + '.</div>' +
    '<div class="chron">' + got.map(d => '<div>✎ <b>' + UI.esc(d.name) + '</b> <span class="dim">(Chapter ' + Menu.NUM[G.S.deeds[d.id]] + ')</span><br>' + UI.esc(d.desc) + '</div>').join('') +
    (got.length < all.length ? '<div class="dim">· · · ' + (all.length - got.length) + ' more, not yet written.</div>' : '') + '</div>';
};
// in a fight: who got hurt, the party's natural 1s, the roll behind each blow
let fight = null, depth = 0, lastD20 = null;
const su0 = B.setup; B.setup = function () { fight = { hurt: false, ones: 0 }; return su0.apply(this, arguments); };
const att0 = B.attack; B.attack = async function (user) { depth++; const top = depth === 1; if (top) lastD20 = null;
  try { return await att0.apply(this, arguments); } finally { depth--; } };
const d20 = G.d20; G.d20 = function () { const v = d20.apply(this, arguments); if (depth === 1 && lastD20 == null) { lastD20 = v; const u = B.active; if (fight && u && u.side === 0 && v === 1) fight.ones++; } return v; };
const hurt0 = B.hurt; B.hurt = async function (t, dmg, o) {
  o = o || {}; const src = o.from || B.active, r = await hurt0.apply(this, arguments);
  if (fight && G.scene === 'battle' && t && dmg > 0) {
    if (t.side === 0) fight.hurt = true;
    if (src && src.side === 0 && t.side === 1 && depth > 0) { if (dmg >= 25) G.deed('overkill'); if (t.hp <= 0 && lastD20 === 20) G.deed('killer20'); }
  }
  return r;
};
const run0 = B.run; B.run = async function (grp) {
  const r = await run0.apply(this, arguments);
  if (r === 'win' && fight && !(grp && grp.guide)) {
    if (!fight.hurt) G.deed('noscratch');
    if (B.round === 1) G.deed('quick');
    const up = B.c.filter(c => c.side === 0 && !c.guest && !c.down); if (up.length === 1) G.deed('lastone');
    if (fight.ones >= 3) G.deed('cursed');
  }
  fight = null; return r;
};
// the meal from the camp pot, at the start of the next fight (called from B.run after the opening lines)
B.mealStart = async function () {
  const id = G.S.meal; delete G.S.meal; const rc = (D().recipes || []).find(x => x.id === id); if (!rc) return;
  for (const c of B.c) if (c.side === 0 && !c.down && !c.guest) for (const [st, turns, v] of rc.next) B.addStatus(c, st, turns, v);
  B.refresh(); G.audio.sfx('buff');
  await B.msg('The ' + rc.name + ' is still warm in them.', rc.desc.replace(/^.*?[Nn]ext fight, /, '').replace(/^./, s => s.toUpperCase()));
};
// out walking: night roads, and places named
const up0 = Field.update; Field.update = function () { const r = up0.apply(this, arguments);
  if (G.S && Field.map && Field.p && Field.p.moving && !(G.S.deeds && G.S.deeds.night) && !Field.map.indoor && !Field.map.def.dark && G.isNight && G.isNight()) G.deed('night'); return r; };
const ban0 = Field.banner; Field.banner = function () { const r = ban0.apply(this, arguments); if (r && Object.keys(G.S.flags).filter(k => k.indexOf('named.') === 0).length >= 20) G.deed('wander'); return r; };

// ================= the Angler's Log =================
// Every kind of fish (and the boot): how many, where the first came from, the biggest. G.S.anglerLog[id] = { n, map, best }.
function logCatch(id) {
  const L = G.S.anglerLog = G.S.anglerLog || {}, r = (D().fishSize || {})[id];
  const f = Math.min(1, (Math.random() + Math.random()) / 2 * 0.85 + (Math.random() < 0.1 ? 0.3 : 0)), inches = r ? Math.round(r[0] + (r[1] - r[0]) * f) : 0;   // mostly middling, now and then a big one
  const e = L[id] = L[id] || { n: 0, map: Field.map ? Field.map.id : '', best: 0 };
  e.n++; if (inches > e.best) e.best = inches;
  return inches;
}
Menu.anglerPage = function () {
  const L = G.S.anglerLog || {}, C = D().catches || {}, R = D().fishRegion || {}, seen = new Set(), rows = [];
  for (const [reg, list] of Object.entries(C)) for (const [id] of list) { if (seen.has(id)) continue; seen.add(id); rows.push([id, reg]); }
  rows.sort((a, b) => (a[0] === 'boot') - (b[0] === 'boot'));
  const kinds = rows.filter(([id]) => id !== 'boot'), got = kinds.filter(([id]) => L[id]).length;
  const place = id => (G.D.maps[id] && G.D.maps[id].name) || id;
  const missing = {}; for (const [id, reg] of kinds) if (!L[id]) missing[reg] = (missing[reg] || 0) + 1;
  const still = Object.entries(missing).map(([reg, n]) => n + ' ' + (R[reg] || reg)).join(' · ');
  return '<div class="sumhead">The Angler\'s Log</div><div class="dim">' + (G.S.fished || 0) + ' landed in all · ' + got + ' of ' + kinds.length + ' kinds.</div><div class="chron">' +
    rows.filter(([id]) => L[id]).map(([id]) => { const e = L[id], it = D().items[id] || { name: id };
      return '<div>' + (id === 'boot' ? '✗' : '✦') + ' <b>' + UI.esc(it.name) + '</b> × ' + e.n + (e.best ? ' · biggest ' + e.best + ' in.' : '') + '<br><span class="dim">first caught at ' + UI.esc(place(e.map)) + '</span></div>'; }).join('') +
    (still ? '<div class="dim">Not yet caught: ' + UI.esc(still) + '.</div>' : '<div class="dim">Every kind there is. The DM tips his hat.</div>') + '</div>';
};
// ================= fishing spots =================
// One spot on each sizable stretch of water (a lake, a river, the sea front) where fishing is allowed: a rod propped
// in a forked stick on the bank, facing the water. They are found when the map loads: for each body of water of at
// least SIZABLE squares, the bank square nearest its middle that the party can walk up to, that is not a road, a
// doorway or beside anyone, and that does not cut off any ground by standing there. D.fishSpots[mapId] = [[x, y], ...]
// pins them by hand instead.
const SIZABLE = 12, WET = { water: 1, ice: 1 }, DIR4 = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
function fishSpots(m) {
  const W = m.w, Hh = m.h, wet = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && !!WET[m.t[y][x]];
  // what stays in the way for good: not walkers, foes (they get beaten), puzzle pieces, or obstacles that can be cleared (a boulder you can heave)
  const fixed = m.things.filter(th => !th.def.ambient && !th.def.wander && !/^(warp|zone|trigger|foe|roamer)$/.test(th.def.type) && !th.def.pz && !(th.def.type === 'obj' && (th.def.script || th.def.abil)) && !th.def.if && !th.def.unless);
  const firm = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && !(G.D.tiles[m.t[y][x]] || {}).solid && !fixed.some(th => th.x === x && th.y === y && Field.isSolid(th));
  // where the party can walk, from every way in
  const reach = (block) => { const seen = new Uint8Array(W * Hh), q = [];
    for (const th of m.things) if (th.def.type === 'warp' && th.x >= 0 && th.y >= 0 && th.x < W && th.y < Hh && !(block && block[0] === th.x && block[1] === th.y)) { seen[th.y * W + th.x] = 1; q.push([th.x, th.y]); }   // a door may sit in a wall: walk out from it all the same
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIR4) { const nx = x + dx, ny = y + dy; if (!firm(nx, ny) || seen[ny * W + nx] || (block && nx === block[0] && ny === block[1])) continue; seen[ny * W + nx] = 1; q.push([nx, ny]); } }
    return seen; };
  const base = reach(), count = a => a.reduce((n, v) => n + v, 0), baseN = count(base);
  const pinned = (D().fishSpots || {})[m.id];
  const bodies = [], mark = new Int32Array(W * Hh).fill(-1);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { if (!wet(x, y) || mark[y * W + x] >= 0) continue;
    const cells = [], q = [[x, y]]; mark[y * W + x] = bodies.length;
    while (q.length) { const [cx, cy] = q.pop(); cells.push([cx, cy]); for (const [dx, dy] of DIR4) { const nx = cx + dx, ny = cy + dy; if (wet(nx, ny) && mark[ny * W + nx] < 0) { mark[ny * W + nx] = bodies.length; q.push([nx, ny]); } } }
    bodies.push(cells); }
  const out = [];
  bodies.forEach((cells, bi) => {
    if (cells.length < SIZABLE) return;
    const mx = cells.reduce((s, c) => s + c[0], 0) / cells.length, my = cells.reduce((s, c) => s + c[1], 0) / cells.length;
    const near = (x, y, r, warp) => m.things.some(th => th.def.type !== 'zone' && !th.def.ambient && (!warp || th.def.type === 'warp') && Math.abs(th.x - x) <= r && Math.abs(th.y - y) <= r);
    const cands = [];
    for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (!base[y * W + x] || wet(x, y) || near(x, y, 1, true) || Field.thingsAt(x, y).some(th => !th.def.ambient)) continue;   // never in a doorway
      const toWater = DIR4.filter(([dx, dy]) => mark[(y + dy) * W + x + dx] === bi && wet(x + dx, y + dy)); if (!toWater.length) continue;
      const d = toWater.sort((a, b) => (wet(x + b[0] * 2, y + b[1] * 2) ? 1 : 0) - (wet(x + a[0] * 2, y + a[1] * 2) ? 1 : 0))[0];
      cands.push({ x, y, d, k: Math.hypot(x - mx, y - my) + (near(x, y, 2) ? 4 : 0) + (near(x, y, 1) ? 8 : 0) + (Field.isRoad(m, x, y) ? 10 : 0) });   // off the road and clear of folk, where it can be
    }
    cands.sort((a, b) => a.k - b.k || a.y - b.y || a.x - b.x);
    const pin = pinned && pinned.find(([px, py]) => cands.some(c => c.x === px && c.y === py));
    for (const c of pin ? cands.filter(c => c.x === pin[0] && c.y === pin[1]) : cands) {
      if (count(reach([c.x, c.y])) !== baseN - 1) continue;   // standing here would cut off ground: try the next
      const far = wet(c.x + c.d[0] * 2, c.y + c.d[1] * 2) ? 2 : 1;
      out.push({ x: c.x, y: c.y, dir: c.d[2], wx: c.x + c.d[0] * far, wy: c.y + c.d[1] * far }); break;
    }
  });
  return out;
}
Field.isRoad = Field.isRoad || ((m, x, y) => /path|dirt|road|cobble|bridge|board|plank|dock/.test(m.t[y][x]));
const load0 = Field.load; Field.load = function (id) {
  const r = load0.apply(this, arguments), m = Field.map;
  if (m && !m.indoor && !m.def.dark && D().fishWhere && D().fishWhere[m.id]) {
    fishSpots(m).forEach((sp, i) => m.things.push({ key: m.id + '.~fish' + i, ch: '~fish', def: { type: 'obj', fishpole: 1, gfx: 'fishpole_' + sp.dir, solid: true, water: [sp.wx, sp.wy] },
      x: sp.x, y: sp.y, hx: sp.x, hy: sp.y, dir: sp.dir, ox: 0, oy: 0, mt: 0, wt: 1e9 }));
  }
  return r;
};
Field.fishSpots = () => Field.map ? Field.map.things.filter(th => th.def.fishpole) : [];   // (for the tests and the map)
// the rod on its stand, leaning out over the water with its float bobbing there; while you fish, only the stand is
// left. Drawn pixel by pixel, outlined like the rest of the field art, on a 48 x 48 sheet centred on its square so
// the rod can reach out over the water beside it.
const POLE = {};
function poleGfx(dir, bare, fr) {
  const k = dir + (bare ? '-' : '') + fr; if (POLE[k]) return POLE[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = 48; const c = cv.getContext('2d');
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const line = (x0, y0, x1, y1, col, ink) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; const pts = [];
    for (let i = 0; i <= n; i++) pts.push([Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)]);
    if (ink) for (const [x, y] of pts) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(x + dx, y + dy, ink);
    for (const [x, y] of pts) px(x, y, col); };
  const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir], s = v[0] || 1;
  const INK = '#1e1410', WOOD = '#8a5a2a', WOOD2 = '#b07a3a';
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(24, 30.5, 6, 1.8, 0, 0, 7); c.fill();
  // the bait pail, beside the stand (away from the water)
  const bx = 24 - s * 6 - 1, by = 26; c.fillStyle = INK; c.fillRect(bx - 1, by - 1, 6, 6); c.fillStyle = '#7a8a94'; c.fillRect(bx, by, 4, 4); c.fillStyle = '#a8b8c0'; c.fillRect(bx, by, 4, 1); c.fillStyle = '#4a3a30'; c.fillRect(bx + 1, by + 1, 2, 1);
  // the forked stick it rests in
  line(24, 30, 24, 23, WOOD, INK); line(24, 23, 22, 20, WOOD, INK); line(24, 23, 26, 20, WOOD, INK); line(24, 30, 24, 23, WOOD2);
  if (!bare) {
    // the rod: butt on the ground behind the stand, resting in the fork, tip out over the water
    const butt = [24 - v[0] * 6 - (v[1] ? 3 : 0), v[1] < 0 ? 31 : v[1] > 0 ? 18 : 30], tip = v[1] < 0 ? [33, 4] : v[1] > 0 ? [31, 40] : [24 + s * 17, 12];
    line(butt[0], butt[1], tip[0], tip[1], WOOD, INK); line(butt[0], butt[1], butt[0] + (tip[0] - butt[0]) * 0.25, butt[1] + (tip[1] - butt[1]) * 0.25, '#d8c090');   // a cork grip
    px(butt[0] + (tip[0] - butt[0]) * 0.3 + 1, butt[1] + (tip[1] - butt[1]) * 0.3, '#c8c8c0');   // the reel
    // the line and the float, sitting in the water square, nodding a little
    const fx = 24 + v[0] * 16 + (v[1] ? 8 : 0), fy = 24 + v[1] * 14 + (v[1] ? 0 : 3) + (fr ? 1 : 0);
    c.strokeStyle = 'rgba(240,240,230,.8)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(tip[0] + 0.5, tip[1] + 0.5); c.quadraticCurveTo((tip[0] + fx) / 2 + 0.5, Math.max(tip[1], fy) - 2, fx + 0.5, fy - 1.5); c.stroke();
    c.fillStyle = INK; c.fillRect(fx - 2, fy - 3, 5, 5); c.fillStyle = '#e8402c'; c.fillRect(fx - 1, fy - 2, 3, 2); c.fillStyle = '#f4f0e6'; c.fillRect(fx - 1, fy, 3, 1);
    c.strokeStyle = 'rgba(230,245,250,' + (fr ? '.35' : '.6') + ')'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(fx + 0.5, fy + 2, fr ? 5 : 4, 1.4, 0, 0, 7); c.stroke();
  }
  return POLE[k] = cv;
}
for (const fn of ['drawTile', 'drawThing']) { const f0 = G.gfx[fn]; G.gfx[fn] = function (c, id, x, y) {
  if (typeof id === 'string' && id.indexOf('fishpole_') === 0) { const bare = id.indexOf('fishpole_bare_') === 0, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    c.drawImage(poleGfx(id.slice(bare ? 14 : 9), bare, Math.floor(G.time / 700) % 2), Math.round(x) - 16, Math.round(y) - 16); c.imageSmoothingEnabled = sm; return; }
  return f0.apply(this, arguments); }; }

// ================= what is in front of you =================
const poleAt = f => f && Field.thingsAt(f[0], f[1]).find(th => th.def.fishpole);
const canFish = f => { const m = Field.map; if (!m || !f || m.indoor || m.def.dark || !D().fishWhere[m.id] || (G.tutorial && G.tutorial())) return false;
  return !!poleAt(f); };
const canBones = f => { const m = Field.map; return !!(m && f && !(G.tutorial && G.tutorial()) && D().bonesDefault[m.id] && tileAt(f[0], f[1]) === 'table' && !Field.thingsAt(f[0], f[1]).length); };
const int0 = Field.interact; Field.interact = function () {
  if (Field.map && !(Field.p && Field.p.moving)) { const f = front();
    if (canFish(f)) { const th = poleAt(f); Field.exec(() => fish(th.def.water, th)); return; } }
  if (Field.map && !Field.target()) { const f = front();
    if (canBones(f)) { Field.exec(() => bones(f)); return; } }
  return int0.apply(this, arguments);
};
const pr0 = Field.drawPrompt; Field.drawPrompt = function (c, cx, cy) {
  pr0.apply(this, arguments);
  if (G.opts.prompts === false || G.busy || G.modals.length || G.cine || Field.hideP || Field.p.moving) return;
  const f = front(); if (!(canFish(f) || (!Field.target() && canBones(f)))) return;
  const k = G.btn('a') || 'Z', x = Math.round(f[0] * 16 - cx) + 11, y = Math.round(f[1] * 16 - cy) - 9 + (Math.floor(G.time / 400) % 2);
  c.font = 'bold 7px ui-monospace, Menlo, monospace'; const w = Math.max(7, Math.ceil(c.measureText(k).width) + 4);
  c.fillStyle = '#120c18'; c.fillRect(x - 1, y - 1, w + 2, 10); c.fillStyle = '#f6f0e2'; c.fillRect(x, y, w, 8);
  c.fillStyle = '#120c18'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, x + w / 2, y + 4.5); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
};

// a small window of our own, with its keys (a: act, b: back or hold, left/right: choose)
function panel(cls, html) { const el = document.createElement('div'); el.className = 'win ' + cls; el.innerHTML = html; UI.root.appendChild(el); return el; }
function keys(handler) { const m = { press: b => handler(b) }; UI.pushModal ? UI.pushModal(m) : G.modals.push(m); return () => { const i = G.modals.indexOf(m); if (i >= 0) G.modals.splice(i, 1); if (!G.modals.length && UI.root) UI.root.classList.remove('modal'); }; }

// ================= fishing =================
const F = { on: false };
function pickCatch(region) { const t = D().catches[region] || D().catches.vale, sum = t.reduce((s, e) => s + e[1], 0); let r = Math.random() * sum; for (const e of t) { if ((r -= e[1]) < 0) return e; } return t[0]; }
async function fish(f, pole) {
  const m = Field.map, region = D().fishWhere[m.id], box = panel('fishbox', '<div class="ft"></div><canvas class="fbar" width="240" height="30"></canvas>'), ft = box.querySelector('.ft'), cv = box.querySelector('canvas'), cc = cv.getContext('2d');
  let key = null; const done = keys(b => { key = b; });
  const say = s => { ft.textContent = s; };
  Object.assign(F, { on: true, x: f[0], y: f[1], t0: G.time, state: 'cast', dip: 0, plunge: 0, rings: [], pole: pole || null });
  if (pole) pole.def.gfx = 'fishpole_bare_' + pole.dir;   // you take the rod off its stand
  G.audio.sfx('move'); say('You cast the line.'); cv.style.display = 'none';
  let result = null;
  try {
    await rw(450); F.state = 'wait'; say('Waiting for a bite…   (' + G.keyText('{b}') + ': reel in)');
    const waitMs = 1600 + Math.random() * 3800, t0 = performance.now(); let nibble = 0;
    while (performance.now() - t0 < waitMs) { await frame();
      if (key === 'b') { result = 'quit'; break; }
      if (key === 'a') { result = 'early'; break; }
      if (performance.now() - t0 > nibble) { F.dip = performance.now(); nibble = performance.now() - t0 + 700 + Math.random() * 1400; } }
    key = null;
    if (!result) {   // the bite
      F.state = 'bite'; F.plunge = performance.now(); G.audio.sfx('select'); say('A bite! Strike!   (' + G.keyText('{a}') + ')'); F.rings.push(G.time);
      const tb = performance.now(); while (performance.now() - tb < 900 && !key) await frame();
      if (key !== 'a') result = key === 'b' ? 'quit' : 'late'; key = null;
    }
    if (!result) {   // the fight: the marker sweeps; strike on the green
      const [id, , hard] = pickCatch(region), zoneW = [70, 50, 34][hard - 1], speed = [0.16, 0.22, 0.29][hard - 1];
      F.state = 'reel'; cv.style.display = ''; let pos = 0, dir = 1, zone = 60 + Math.random() * (240 - zoneW - 70), hits = 0, miss = 0, flash = 0, last = performance.now();
      say('Reel it in: strike on the green.   ' + G.keyText('{a}'));
      while (hits < 3 && miss < 3) { await frame(); const now = performance.now(), dt = now - last; last = now;
        pos += dir * speed * dt; if (pos > 236) { pos = 236; dir = -1; } if (pos < 4) { pos = 4; dir = 1; }
        F.pos = pos; F.zone = zone; F.zoneW = zoneW;   // (the tests aim by these)
        if (key === 'b') { result = 'quit'; break; }
        if (key === 'a') { if (pos >= zone && pos <= zone + zoneW) { hits++; flash = now; G.audio.sfx('select'); F.rings.push(G.time); zone = 20 + Math.random() * (240 - zoneW - 40); } else { miss++; flash = -now; G.audio.sfx('miss'); } }
        key = null;
        cc.clearRect(0, 0, 240, 30); cc.fillStyle = '#2a2230'; cc.fillRect(0, 8, 240, 14); cc.fillStyle = flash > 0 && now - flash < 160 ? '#9af08a' : '#4aa04a'; cc.fillRect(zone, 8, zoneW, 14);
        cc.fillStyle = flash < 0 && now + flash < 160 ? '#ff6050' : '#f6f0e2'; cc.fillRect(pos - 2, 3, 4, 24);
        for (let i = 0; i < 3; i++) { cc.fillStyle = i < hits ? '#9af08a' : '#55505a'; cc.beginPath(); cc.arc(200 + i * 13, 3.5, 3, 0, 7); cc.fill(); }
        for (let i = 0; i < 3; i++) { cc.fillStyle = i < miss ? '#ff6050' : '#55505a'; cc.fillRect(6 + i * 10, 0, 7, 3); } }
      if (!result) result = hits >= 3 ? id : 'lost';
    }
  } finally { done(); if (F.pole) F.pole.def.gfx = 'fishpole_' + F.pole.dir; F.on = false; F.pole = null; }
  cv.style.display = 'none';
  const it = D().items[result];
  if (it) { G.give(result); G.S.fished = (G.S.fished || 0) + 1; G.audio.sfx(result === 'goldcarp' ? 'good' : result === 'boot' ? 'bad' : 'item');
    const inches = logCatch(result), best = inches && G.S.anglerLog[result].best === inches && G.S.anglerLog[result].n > 1;
    say((result === 'boot' ? 'You haul up… ' : 'Caught: ') + it.name + (inches ? ', ' + inches + ' inches' : '') + '!' + (best ? '  Your biggest yet.' : ''));
    G.deed(result === 'boot' ? 'boot' : 'firstcatch'); if (result === 'goldcarp') G.deed('goldcarp'); if (G.S.fished >= 10) G.deed('angler'); }
  else say({ quit: 'You reel in the line.', early: 'Too soon. The fish spooks.', late: 'Too slow. It got away.', lost: 'The line goes slack. It got away.' }[result] || '');
  await rw(it ? 1500 : 1100); box.remove();
}
const at0 = Field.afterThings; Field.afterThings = function (c, cx, cy) {   // the line and the float
  if (at0) at0.apply(this, arguments);
  if (!F.on) return; const p = Field.p, t = performance.now();
  const hx = p.x * 16 - cx + 8 + (DIRV[p.dir][0] * 6), hy = p.y * 16 - cy + 4 + (DIRV[p.dir][1] * 4), fx0 = F.x * 16 - cx + 8, fy0 = F.y * 16 - cy + 9;
  const out = F.state === 'cast' ? Math.min(1, (G.time - F.t0) / 400) : 1, fx = hx + (fx0 - hx) * out, arc = F.state === 'cast' ? Math.sin(out * Math.PI) * 12 : 0;
  const dip = F.state === 'bite' || F.state === 'reel' ? 2.5 + Math.sin(t / 60) * 1.2 : (t - F.dip < 260 ? 1.4 : 0) + Math.sin(t / 380) * 0.5, fy = hy + (fy0 - hy) * out - arc + dip;
  c.save(); c.strokeStyle = 'rgba(240,240,230,.75)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(hx, hy - 6); c.quadraticCurveTo((hx + fx) / 2, Math.min(hy, fy) - 6 + (F.state === 'reel' ? 4 : 0), fx, fy); c.stroke();
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx - DIRV[p.dir][0] * 4, hy + 2); c.lineTo(hx, hy - 6); c.stroke();
  if (out >= 1) { c.fillStyle = '#e8402c'; c.beginPath(); c.arc(fx, fy - 1, 1.5, Math.PI, 0); c.fill(); c.fillStyle = '#f4f0e6'; c.beginPath(); c.arc(fx, fy - 1, 1.5, 0, Math.PI); c.fill();
    for (const r0 of F.rings) { const a = (G.time - r0) / 900; if (a > 1) continue; c.strokeStyle = 'rgba(230,245,250,' + (0.8 * (1 - a)).toFixed(2) + ')'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(fx, fy + 1, 2 + a * 9, 1 + a * 3.5, 0, 0, 7); c.stroke(); }
    if (F.state === 'bite') { c.fillStyle = '#ffe07a'; c.font = 'bold 9px Georgia, serif'; c.textAlign = 'center'; c.fillText('!', fx, fy - 8); } }
  c.restore();
};

// ================= the camp pot =================
const fishIn = () => Object.keys(G.S.bag).filter(id => D().items[id] && D().items[id].fish && G.has(id) > 0);
function canCook(rc) { const bag = Object.assign({}, G.S.bag), take = [];
  for (const k of Object.keys(rc.needs).filter(k => k !== 'fish')) for (let i = 0; i < rc.needs[k]; i++) { const id = Object.keys(bag).find(b => bag[b] > 0 && (b === k || (D().items[b] || {})[k])); if (!id) return null; bag[id]--; take.push(id); }
  for (let i = 0; i < (rc.needs.fish || 0); i++) { const id = Object.keys(bag).filter(b => bag[b] > 0 && (D().items[b] || {}).fish && !(D().items[b] || {}).gold).sort((a, b) => D().items[a].price - D().items[b].price)[0]; if (!id) return null; bag[id]--; take.push(id); }
  return take;
}
const need = rc => Object.entries(rc.needs).map(([k, n]) => (n > 1 ? n + ' ' : '') + ({ fish: 'fish', eel: 'eel', char: 'char', goldcarp: 'golden carp' }[k] || k)).join(' + ');
async function cook() {
  const R = D().recipes, items = R.map(rc => ({ label: rc.name, right: need(rc), value: rc.id, disabled: !canCook(rc), desc: rc.desc })).concat([{ label: 'Not now', value: null }]);
  const pick = await UI.menu({ items, title: 'The camp pot' + (G.S.meal ? ' (replaces the ' + R.find(r => r.id === G.S.meal).name + ')' : ''), cls: 'cookmenu' });
  const rc = R.find(r => r.id === pick); if (!rc) return false; const take = canCook(rc); if (!take) return false;
  for (const id of take) G.give(id, -1);
  if (rc.now) G.S.party.forEach(m => { const s = G.stats(m); m.hp = Math.min(s.maxHp, m.hp + Math.ceil(s.maxHp * rc.now)); });
  G.S.meal = rc.id; G.S.cooked = Object.assign(G.S.cooked || {}, { [rc.id]: 1 }); G.audio.sfx('heal');
  await UI.say(null, 'The fire spits and the pot bubbles. ' + rc.name + ', for four.');
  UI.toast('Well fed: ' + rc.name + ' (next fight)'); G.deed('cook'); if (R.every(r => G.S.cooked[r.id])) G.deed('wellfed');
  return true;
}
const cmd0 = G.cmd; G.cmd = async function (c, ctx) {
  if (c && c[0] === 'camp' && fishIn().length) {
    const i = await UI.choice(null, 'A good fire pit, and you have fish' + (G.S.meal ? '. (You are still full from the ' + D().recipes.find(r => r.id === G.S.meal).name + '.)' : '.'), ['Cook a meal', 'Make camp', 'Leave']);
    if (i === 0) {   // cook, then (if a camp can be made here) go straight on to making camp, which asks as usual
      if (!await cook()) return;
      const k = 'campUsed.' + ((ctx && ctx.thing && ctx.thing.key) || G.S.map); if (G.flag(k) || !G.has('campkit')) return;
    } else if (i !== 1) return;
  }
  return cmd0.apply(this, arguments);
};

// ================= Bones =================
function pips(c, x, y, s, v, col, ink, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = col; c.strokeStyle = 'rgba(20,10,8,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.18); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-s / 2 + 3, -s / 2 + 3, s - 6, s * 0.2);
  if (v === 1) { c.fillStyle = '#2a1a1a'; c.font = 'bold ' + Math.round(s * 0.62) + 'px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('☠', 0, 1); }
  else { const P = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
    c.fillStyle = ink; for (const [a, b] of P) { c.beginPath(); c.arc(a * s * 0.25, b * s * 0.25, s * 0.085, 0, 7); c.fill(); } }
  c.restore();
}
async function bones(f) {
  const m = Field.map; let opp = null;
  for (const th of m.things) if (th.def.type === 'npc' && Field.visible(th) && Math.abs(th.x - f[0]) <= 1 && Math.abs(th.y - f[1]) <= 1) { const n = whoOf(th.def); if (n && D().bonesFolk[n]) { opp = n; break; } }
  opp = opp || D().bonesDefault[m.id] || 'Patron'; const folk = D().bonesFolk[opp] || D().bonesFolk.Patron, me = Field.leader().replace(/^./, s => s.toUpperCase());
  const stakes = [5, 10, 25], gold = G.S.gold;
  const s = await UI.choice(opp, 'A game of Bones? One die, first to twenty. Roll all you like, but the skull takes the pot. ' + G.pick(folk.lines), stakes.map(n => 'Play for ' + n + ' gold' + (gold < n ? ' (you have ' + gold + ')' : '')).concat(['Not tonight']));
  const stake = stakes[s]; if (!stake) return; if (gold < stake) { await UI.say(opp, 'Come back when your purse is heavier.'); return; }
  const box = panel('bonesbox', '<div class="bh">Bones · first to 20 · ' + stake + ' gold</div><canvas width="560" height="260"></canvas><div class="bb"><span class="bbtn" data-k="roll">Roll</span><span class="bbtn" data-k="hold">Hold</span><span class="bbtn" data-k="leave">Leave</span></div><div class="bt"></div>');
  const cv = box.querySelector('canvas'), cc = cv.getContext('2d'), bt = box.querySelector('.bt'), btns = [...box.querySelectorAll('.bbtn')];
  let sel = 0, key = null; const setSel = i => { sel = i; btns.forEach((b, j) => b.classList.toggle('sel', j === sel)); }; setSel(0);
  btns.forEach((b, j) => b.addEventListener('click', () => { setSel(j); key = 'a'; }));
  const done = keys(b => { if (b === 'left' || b === 'up') setSel(Math.max(0, sel - 1)); else if (b === 'right' || b === 'down') setSel(Math.min(btns.length - 1, sel + 1)); else key = b; G.audio.sfx('move'); });
  const st = { me: 0, op: 0, pot: 0, turn: 'me', die: 6, rolling: 0, skull: 0 }, col = { me: ['#efe6cc', '#2a1a1a'], op: ['#2a2024', '#efe6cc'] };
  let alive = true;
  (async function draw() { while (alive) { await frame(); const t = performance.now();
    cc.clearRect(0, 0, 560, 260);
    const bar = (y, name, sc, pot, c) => { cc.fillStyle = '#2a2230'; cc.font = '22px Georgia, serif'; cc.fillText(name, 20, y); cc.fillStyle = 'rgba(0,0,0,.15)'; cc.fillRect(170, y - 18, 360, 18);
      cc.fillStyle = c; cc.fillRect(170, y - 18, 360 * Math.min(20, sc) / 20, 18); if (pot) { cc.fillStyle = 'rgba(200,140,40,.55)'; cc.fillRect(170 + 360 * Math.min(20, sc) / 20, y - 18, 360 * Math.min(20 - sc, pot) / 20, 18); }
      cc.strokeStyle = '#2a2230'; cc.lineWidth = 1; cc.strokeRect(170, y - 18, 360, 18); cc.fillStyle = '#2a2230'; cc.font = 'bold 16px Georgia, serif'; cc.fillText(String(sc), 538 - (sc > 9 ? 4 : 0), y - 3); };
    bar(36, me, st.me, st.turn === 'me' ? st.pot : 0, '#8a3a1a'); bar(74, opp, st.op, st.turn === 'op' ? st.pot : 0, '#2f4a7a');
    cc.fillStyle = '#2a2230'; cc.font = 'italic 22px Georgia, serif'; cc.fillText((st.turn === 'me' ? me : opp) + '’s throw · pot ' + st.pot, 20, 122);
    const spin = st.rolling ? Math.max(0, 1 - (t - st.rolling) / 520) : 0, [dc, di] = col[st.turn], shown = spin > 0 ? 1 + Math.floor(t / 70) % 6 : st.die;
    const bx = 280 + (spin ? Math.sin(t / 50) * 30 * spin : 0), by = 190 - (spin ? Math.abs(Math.sin(spin * Math.PI * 3)) * 40 * spin : 0);
    cc.fillStyle = 'rgba(0,0,0,.2)'; cc.beginPath(); cc.ellipse(280, 232, 34, 8, 0, 0, 7); cc.fill();
    if (st.skull && t - st.skull < 900) { cc.fillStyle = 'rgba(200,40,30,' + (0.35 * (1 - (t - st.skull) / 900)).toFixed(2) + ')'; cc.beginPath(); cc.arc(280, 190, 60, 0, 7); cc.fill(); }
    pips(cc, bx, by, 60, shown, dc, di, spin * 6); } })();
  const throwDie = async () => { st.rolling = performance.now(); G.audio.sfx('dice'); await rw(560); st.rolling = 0; st.die = G.ri(1, 6); return st.die; };
  const turnOf = async who => {
    st.turn = who; st.pot = 0; const other = who === 'me' ? 'op' : 'me';
    for (;;) {
      let roll = true;
      if (who === 'me') { btns.forEach(b => b.classList.remove('dim')); bt.textContent = st.leaving ? 'Leave the table and lose your ' + stake + ' gold? ' + (G.isTouch() ? 'Tap Leave' : 'Press ' + G.btn('b')) + ' again.' : st.pot ? 'Roll again, or hold ' + st.pot + '?' : 'Your throw.';
        key = null; while (!key) await frame(); const k = key; key = null; if (k !== 'a' && k !== 'b') continue;
        // leaving: the Leave button, or B with nothing in the pot; asked once more, since it gives up the stake
        if ((k === 'a' && sel === 2) || (k === 'b' && !st.pot)) {
          if (st.leaving) { st.quit = true; return; }
          st.leaving = true; setSel(2); continue;
        }
        st.leaving = false; if (k === 'b' || (k === 'a' && sel === 1)) roll = false; if (!roll && !st.pot) continue; }
      else { btns.forEach(b => b.classList.add('dim')); await rw(650); let want = folk.hold; if (st[other] >= 15) want += 5; if (st.op + st.pot >= 20) want = 0; roll = st.pot < want; bt.textContent = roll ? opp + ' throws…' : opp + ' holds.'; }
      if (!roll) { st[who] += st.pot; st.pot = 0; G.audio.sfx('coin'); await rw(500); return; }
      const v = await throwDie();
      if (v === 1) { st.skull = performance.now(); bt.textContent = 'The skull! ' + (who === 'me' ? 'Your' : opp + '’s') + ' pot is lost.'; st.pot = 0; G.audio.sfx('bad'); await rw(1100); return; }
      st.pot += v; if (st[who] + st.pot >= 20) { st[who] += st.pot; st.pot = 0; return; }
    }
  };
  let won = null;
  try { while (st.me < 20 && st.op < 20) { await turnOf('me'); if (st.quit || st.me >= 20) break; await turnOf('op'); } won = !st.quit && st.me >= 20; }
  finally { alive = false; done(); }
  box.remove();
  if (won) { G.S.gold += stake; G.audio.sfx('win'); G.S.bonesBeat = Object.assign(G.S.bonesBeat || {}, { [opp]: 1 }); await UI.say(opp, G.pick(['Well thrown.', 'Hm. Again some other night.', 'Take it. You earned it.'])); UI.toast('Won ' + stake + ' gold at Bones.');
    G.deed('bones'); if (Object.keys(G.S.bonesBeat).length >= 5) G.deed('bonesall'); }
  else { G.S.gold -= stake; G.S.bonesLost = (G.S.bonesLost || 0) + stake; G.audio.sfx('lose'); await UI.say(opp, st.quit ? G.pick(['Leaving already? The pot is mine, then.', 'Suit yourself. I will keep the stake.']) : G.pick(['The bones like me tonight.', 'Better luck next time.', 'Ha!'])); UI.toast('Lost ' + stake + ' gold at Bones.'); if (G.S.bonesLost >= 60) G.deed('broke'); }
}
Field.fishState = F;   // (for the tests)
})();
