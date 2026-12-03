/* Life outside a fight. People: a soft shadow, a breathing bob, a glance aside now and then; folk nearby turn to face
   you, and the nearest (without a quest for you) has a word as you stop by. More varied looks (merged into G.D.looks
   when the sprites are built) and props for some trades. Things to do: a broom on Wenna's step, washing on a line in
   Brackenford, farmers chatting, sparks at an anvil, a fishing line off the jetty. Animals: hens peck and flap when you
   come close, the dog bounces and wags, crows hop and take off, gulls flap. Wildlife: butterflies over flowers, a
   bird's shadow, gulls and a jumping fish at Saltmere. Drawn around G.gfx.drawSprite and Field.afterThings; option
   life: false turns it off. Nothing here moves anyone: it is all drawing. */
(function () {
// where the view was when each flying thing set off across it (bird shadow, gulls), so they cross the ground, not the screen
const SKY = {};
const NP = { has: () => G.opts.life !== false };
const Hn = (a, b) => { let n = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1); n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; };
const nameH = s => { let h = 7; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const LOOKS = { farmer: { hat: '#d8c070', big: 1, beard: '#6a4a2a' }, wenna: { apron: '#e8e0d0', hair: '#a04a20', long: 1 }, oldmags: { hood: '#6a5a7a', hair: '#d8d8d8' },
  hobb: { beard: '#8a8a8a', bald: 1, big: 1, apron: '#5a3a20' }, tam: { hat: '#3a5a8a', scarf: '#c84a3a' }, pell: { glasses: 1, hair: '#2a2018', mus: 1 },
  sailor: { hat: '#2a3a5a', stripe: 1, beard: '#3a2a1a' }, coll: { hood: '#4a6a5a' }, quill: { glasses: 1, hat: '#2a2a2a', big: 1 }, ama: { scarf: '#c8a040', apron: '#d8d0c0' }, fisher: { hat: '#c8b070', beard: '#5a3a20' } };
const build0 = G.gfx.build; G.gfx.build = function () { const L = G.D.looks = G.D.looks || {}; for (const n in LOOKS) L[n] = Object.assign({}, LOOKS[n], L[n] || {}); return build0.apply(this, arguments); };
const GLOW = { wisp: 1, marshlight: 1, shade: 1, ashwraith: 1, mirrorshade: 1, frostspirit: 1 };   // lights and spirits cast no shadow
const pix = n => !!G.gfx.pix[n], HERO = { runa: 1, dask: 1, maren: 1, finch: 1 };
// nobody turns, glances or speaks while a scene, a talk or a menu has the screen
const still = () => G.cine || G.busy || (G.modals && G.modals.length) || Field.hideP || Field.cam;
const phase = () => G.sky && G.opts.daynight !== false ? G.sky().phase : 'day';
const ds0 = G.gfx.drawSprite;
G.gfx.drawSprite = function (c, name, dir, frame, x, y, scale) {
  if (G.scene !== 'field' || !Field.map || scale || G.opts.life === false) return ds0.apply(this, arguments);
  const t = G.time, k = nameH(name) ^ Hn(Math.round(x / 16 + (Field.view ? Field.view[0] / 16 : 0)), 3), me = name === Field.leader();
  if (NP.has(1) && !GLOW[name]) { c.fillStyle = 'rgba(10,20,10,.3)'; c.beginPath(); c.ellipse(x + 8, y + 15.5, pix(name) ? 5 : 5.5, 1.8, 0, 0, 7); c.fill(); }
  // 6: folk near you turn to face you
  const free = !still();
  let near = false;
  if (NP.has(6) && free && !me && !pix(name) && Field.p) { const p = Field.p, px = (p.x + (p.tx - p.x) * p.t) * 16 - Field.view[0], py = (p.y + (p.ty - p.y) * p.t) * 16 - Field.view[1], dx = px - x, dy = py - y;
    if (Math.hypot(dx, dy) < 48 && !frame) near = true, dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
  let bob = 0, sx = 1, sy = 1, rot = 0, flip = false;
  if (NP.has(1) && !pix(name) && !frame) { bob = Math.sin(t / 520 + k % 7) > 0.55 ? -1 : 0;           // breathing
    if (!me && !near && free && (Math.floor(t / 2600 + k % 5) % 4) === 1) dir = (k & 1) ? 'left' : 'right'; }   // a glance aside now and then
  if (NP.has(3) && !pix(name) && !HERO[name]) { const h = nameH(name); sy = 0.94 + (h % 5) * 0.03; sx = 0.96 + ((h >>> 3) % 3) * 0.03; }
  if (NP.has(4) && !pix(name) && !HERO[name] && !frame && !near && free && Field.map.indoor) { const mx = Math.round((x + Field.view[0]) / 16), my = Math.round((y + Field.view[1]) / 16);
    if (!KID[name] && hasTables(Field.map) && nearTable(Field.map, mx, my) && Hn(mx, my) % 3 === 0) { const nod = (t / 1000 + (k % 7)) % 6; bob = nod > 3 ? 1 + (nod > 3.4 && nod < 5.6 ? 1 : 0) : bob; } }
  let lift = 0, fade = 1;
  if (NP.has(2) && pix(name) && Field.p) { const p = Field.p, px = (p.x + (p.tx - p.x) * p.t) * 16 - Field.view[0], py = (p.y + (p.ty - p.y) * p.t) * 16 - Field.view[1], d = Math.hypot(px - x, py - y);
    if (name === 'crow' && d < 36) { lift = Math.min(26, (36 - d) * 1.4); fade = Math.max(0, 1 - lift / 30); }
    if (name === 'hen' && d < 22) { sy = 1 + Math.sin(t / 50) * 0.15; bob = -1; } }
  if (NP.has(2) && pix(name)) { const ph = t / 1000 + (k % 11);
    if (name === 'hen' && sy === 1) { const pk = Math.max(0, Math.sin(ph * 2.2)); rot = pk > 0.7 ? 0.45 : 0; bob = pk > 0.7 ? 1 : 0; flip = Math.sin(ph * 0.4) > 0; }
    if (name === 'dog') { bob = Math.abs(Math.sin(ph * 6)) > 0.7 ? -1 : 0; sx = 1 + Math.sin(ph * 14) * 0.06; flip = Math.sin(ph * 0.3) > 0; }
    if (name === 'crow' && lift) { sy = 1 + Math.sin(t / 45) * 0.25; bob = -lift; }
    else if (name === 'crow') { const hop = (ph * 1.3) % 2; bob = hop < 0.35 ? -Math.round(Math.sin(hop / 0.35 * Math.PI) * 3) : 0; flip = Math.sin(ph * 0.5) > 0; }
    if (name === 'gull') { sy = 1 + Math.sin(ph * 8) * 0.18; bob = -2 + Math.round(Math.sin(ph * 2)); } }
  if (fade <= 0.02) return;
  c.save(); if (fade < 1) c.globalAlpha *= fade; c.translate(x + 8, y + 15 + bob); if (rot) c.rotate(flip ? -rot : rot); c.scale(flip ? -sx : sx, sy); const r = ds0.call(this, c, name, dir, frame, -8, -15); c.restore();
  // 3: a prop for the job
  if (NP.has(3) && !me && !((G.D.looks || {})[name] || {}).held) { c.save(); c.translate(x, y + bob);   // a prop, unless the figure already holds one
    if (name === 'farmer') { c.fillStyle = '#7a5a30'; c.fillRect(13, 2, 1, 13); c.fillStyle = '#9a9aa0'; c.fillRect(12, 1, 3, 1); c.fillRect(12, 0, 1, 2); c.fillRect(14, 0, 1, 2); }
    if (name === 'fisher' || name === 'fisher2') { c.fillStyle = '#7a5a30'; c.fillRect(13, 1, 1, 12); }
    if (name === 'sailor') { c.fillStyle = '#c8b888'; c.fillRect(-1, 8, 4, 4); c.fillStyle = '#8a7a58'; c.fillRect(-1, 8, 4, 1); }
    c.restore(); }
  return r;
};
// indoors: who sits at a table, who keeps the counter
const KID = { kid3: 1, urchin: 1, boy: 1, tam: 1, pip: 1 }, INN = new WeakMap(), hasTables = m => { if (!INN.has(m)) INN.set(m, m.t.some(r => r.includes('table'))); return INN.get(m); };
const nearTable = (m, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (T_(m, x + dx, y + dy) === 'table') return [x + dx, y + dy]; return null; };
const T_ = (m, x, y) => (m.t[y] && m.t[y][x]) || '', atTable = (m, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => T_(m, x + dx, y + dy) === 'table') || null;
// out in the wild: deer at the wood's edge, hares in the snow, frogs and dragonflies in the marsh, crows by the barrows and
// the dead trees, little crabs by the tide. Each map visit places them afresh; each bolts when you come close, and is gone.
const WILD = { thornwood: { deer: 3, crow: 4 }, mill: { deer: 2 }, v_road: { deer: 2 }, frostpass: { hare: 3 }, falls: { hare: 2 }, v_snowroad: { hare: 2 },
  mirefen: { frog: 7, fly: 4 }, tidemill: { frog: 4, fly: 3 }, ashroad: { crow: 5 }, saltpans: { crab: 4 }, wreck: { crab: 4 }, saltmere: { crab: 3 } };
const SPOT = { deer: (T, x, y) => T(x, y) === 'grass' && [T(x - 1, y), T(x + 1, y), T(x, y - 1)].includes('tree'),
  hare: (T, x, y) => T(x, y) === 'snow' && [T(x - 1, y), T(x + 1, y), T(x, y - 1), T(x, y + 1)].includes('frostpine'),
  frog: (T, x, y) => /^(marsh|mud)$/.test(T(x, y)) && [T(x - 1, y), T(x + 1, y), T(x, y + 1)].includes('water'),
  fly: (T, x, y) => /^(cattail|reeds)$/.test(T(x, y)),
  crow: (T, x, y) => /^(grass|ash)$/.test(T(x, y)) && [T(x - 1, y), T(x + 1, y), T(x, y - 1), T(x, y + 1)].some(t => /^(mound|deadtree|skull|bones)$/.test(t)),
  crab: (T, x, y) => T(x, y) === 'sand' && [T(x - 1, y), T(x + 1, y), T(x, y + 1), T(x, y - 1)].includes('water') };
const BOLT = { deer: 5, hare: 4, frog: 2, fly: 1.5, crow: 3, crab: 2 };
let wild = null;
function wildFor(m) {
  if (wild && wild.map === m) return wild.list;
  const T = (x, y) => (m.t[y] && m.t[y][x]) || '', list = [], want = WILD[m.id] || {}, seed = Math.floor(Math.random() * 1e6);
  for (const kind in want) { const spots = []; for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) if (SPOT[kind](T, x, y) && !Field.thingsAt(x, y).length) spots.push([x, y]);
    for (let i = 0; i < want[kind] && spots.length; i++) { const [x, y] = spots.splice(Hn(seed + i, kind.length * 31) % spots.length, 1)[0]; list.push({ kind, x, y, k: Hn(x, y), gone: 0, bolt: 0, ax: 0, ay: 0 }); } }
  wild = { map: m, list }; Field.wild = list; return list;
}
function drawWild(c, m, S, t) {
  const p = Field.p, px = p.x + (p.tx - p.x) * p.t, py = p.y + (p.ty - p.y) * p.t;
  for (const a of wildFor(m)) { if (a.gone) continue; const [sx, sy] = S(a.x, a.y); if (sx < -40 || sx > G.W + 40 || sy < -40 || sy > G.H + 40) continue;
    if (!a.bolt && Math.hypot(px - a.x, py - a.y) < BOLT[a.kind]) { a.bolt = t; const d = Math.hypot(a.x - px, a.y - py) || 1; a.ax = (a.x - px) / d; a.ay = (a.y - py) / d; }
    const u = a.bolt ? Math.min(1, (t - a.bolt) / (a.kind === 'deer' ? 1100 : a.kind === 'crow' ? 1300 : 700)) : 0; if (u >= 1) { a.gone = 1; continue; }
    const ph = t / 1000 + a.k % 17; c.save(); c.globalAlpha *= 1 - u * u;
    if (a.kind === 'deer' || a.kind === 'hare') {   // grazing, an ear up now and then; then away in bounds
      const run = a.kind === 'deer' ? 70 : 50, x = sx + a.ax * u * run, hop = a.bolt ? -Math.abs(Math.sin(u * Math.PI * (a.kind === 'deer' ? 3 : 4))) * (a.kind === 'deer' ? 6 : 4) : 0, y = sy + a.ay * u * run + hop;
      const graze = !a.bolt && Math.sin(ph * 0.7) > 0.2, flip = a.bolt ? a.ax < 0 : Math.sin(ph * 0.21) > 0;
      c.fillStyle = 'rgba(10,20,10,.25)'; c.beginPath(); c.ellipse(sx + a.ax * u * run + 8, sy + a.ay * u * run + 15.5, 5, 1.6, 0, 0, 7); c.fill();
      c.translate(Math.round(x) + 8, Math.round(y) + 15 + (graze ? 1 : 0)); c.scale(flip ? -1 : 1, 1); if (graze) c.rotate(0.12); ds0.call(G.gfx, c, a.kind, 'down', 0, -8, -15); }
    else if (a.kind === 'crow') {   // pecking about; then up and off
      const x = sx + a.ax * u * 90, y = sy + a.ay * u * 30 - u * 60, pk = !a.bolt && Math.sin(ph * 2.6) > 0.75, f = a.bolt ? 1 + Math.sin(t / 40) * 0.3 : 1;
      if (!a.bolt) { c.fillStyle = 'rgba(10,20,10,.25)'; c.beginPath(); c.ellipse(sx + 8, sy + 15.5, 4, 1.4, 0, 0, 7); c.fill(); }
      c.translate(Math.round(x) + 8, Math.round(y) + 15 + (pk ? 1 : 0)); c.scale((a.bolt ? a.ax < 0 : Math.sin(ph * 0.5) > 0) ? -1 : 1, f); if (pk) c.rotate(0.4); ds0.call(G.gfx, c, 'crow', 'down', 0, -8, -15); }
    else if (a.kind === 'frog') {   // a small green frog on the bank; a hop now and then; plop into the water when you come
      const hop = a.bolt ? u : ((ph * 0.5) % 4 < 0.3 ? (ph * 0.5) % 4 / 0.3 : 0), dir = a.bolt ? 1 : 0, x = sx + 6 + (a.bolt ? a.ax * u * 14 : Math.sin(a.k) * 3), y = sy + 10 + (a.bolt ? 6 * u : 0) - Math.sin(hop * Math.PI) * 4;
      const X = Math.round(x), Y = Math.round(y); c.fillStyle = '#1e3018'; c.fillRect(X - 1, Y - 1, 7, 4); c.fillStyle = '#5aa83a'; c.fillRect(X, Y, 5, 2); c.fillStyle = '#8ad05a'; c.fillRect(X + 1, Y - 1, 3, 1); c.fillStyle = '#f0e8a0'; c.fillRect(X, Y - 2, 1, 1); c.fillRect(X + 4, Y - 2, 1, 1); c.fillStyle = '#1e3018'; c.fillRect(X - 1, Y + 2, 1, 1); c.fillRect(X + 5, Y + 2, 1, 1);
      if (a.bolt && u > 0.6) { c.strokeStyle = 'rgba(220,240,240,' + (1 - u).toFixed(2) + ')'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(x + 2, sy + 16, 2 + u * 5, 1 + u * 2, 0, 0, 7); c.stroke(); }
      else if (!a.bolt && Math.sin(ph * 1.3) > 0.97) { c.fillStyle = '#d8f0b0'; c.fillRect(Math.round(x) + 1, Math.round(y) + 2, 3, 1); } }   // a croak: the throat puffs
    else if (a.kind === 'fly') {   // a dragonfly darting over the reeds
      const dart = Math.floor(ph * 0.8), fx = sx + 8 + Math.sin(dart * 2.3 + a.k) * 9 + Math.sin(ph * 9) * 0.6, fy = sy + 2 + Math.cos(dart * 1.7 + a.k) * 5 - u * 20, w = Math.sin(t / 25) > 0;
      c.fillStyle = '#3a8aa8'; c.fillRect(Math.round(fx), Math.round(fy), 4, 1); c.fillStyle = 'rgba(220,240,255,.7)'; c.fillRect(Math.round(fx) + 1, Math.round(fy) - (w ? 1 : 0), 1, 1); c.fillRect(Math.round(fx) + 2, Math.round(fy) + (w ? 1 : 0), 1, 1); }
    else if (a.kind === 'crab') {   // a little crab, sideways about, and away to the water
      const x = sx + 6 + (a.bolt ? a.ax * u * 20 : Math.sin(ph * 0.9) * 4), y = sy + 11 + (a.bolt ? a.ay * u * 20 : 0), leg = Math.sin(t / 60) > 0 ? 1 : 0;
      c.fillStyle = '#c84a2a'; c.fillRect(Math.round(x), Math.round(y), 4, 2); c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1); c.fillRect(Math.round(x) + 4, Math.round(y) - 1, 1, 1);
      c.fillStyle = '#8a2a1a'; c.fillRect(Math.round(x) + leg, Math.round(y) + 2, 1, 1); c.fillRect(Math.round(x) + 3 - leg, Math.round(y) + 2, 1, 1); c.fillStyle = '#1a1010'; c.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1); c.fillRect(Math.round(x) + 2, Math.round(y) - 1, 1, 1); }
    c.restore(); }
  // over the barrows and the dead trees, crows wheel high up
  if (WILD[m.id] && WILD[m.id].crow) for (let i = 0; i < 2; i++) { const a = t / 3000 + i * 3.1, cx2 = G.W * (0.3 + i * 0.4) + Math.cos(a) * 40, cy2 = 40 + i * 20 + Math.sin(a) * 14, f = Math.sin(t / 140 + i) * 2;
    c.strokeStyle = 'rgba(20,16,24,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx2 - 5, cy2 - f); c.quadraticCurveTo(cx2 - 2, cy2 - 2, cx2, cy2); c.quadraticCurveTo(cx2 + 2, cy2 - 2, cx2 + 5, cy2 - f); c.stroke(); }
}
// who someone is: the name their talk is spoken under
// (the first speaker who is not one of the four heroes: they often speak first, about the person in front of them)
const HERO_NAMES = { Runa: 1, Dask: 1, Maren: 1, Finch: 1, 'The Dungeon Master': 1 };
const WHO = new WeakMap(), who = d => { if (!WHO.has(d)) { let n = ''; for (const k of JSON.stringify(d.script || d.say || '').matchAll(/\["(?:say|choice)","([^"]+)"/g)) if (!HERO_NAMES[k[1]]) { n = k[1]; break; } WHO.set(d, n); } return WHO.get(d); };
const TRADE = wet => ({ wenna: ['Mind the step!', 'Wipe your boots.'], farmer: wet ? ['Wet one today.', 'Good for the fields.'] : ['Fine weather for it.', 'Rain by morning.'], oldmags: ['Back again?', 'You look thin.'], ama: ['Fresh catch!', 'Two for a copper.'], sailor: ["Wind's turning.", "Tide's in."], tam: ['Heard about the barrow?', 'Busy day?'], fisher: ["They're biting.", 'Quiet water today.'], fisher2: ["They're biting.", 'Mind the nets.'] });
function lineFor(th, m, ph, t) {
  const g = G.D.greetings || {}, n = who(th.def), e = g[n + '@' + m.id] || g[n], ch = G.flag('chapter') || 1, late = ph === 'dusk' || ph === 'night';
  let list = null;
  if (e) { let best = 0, low = 1e9; for (const k in e) { if (+k <= ch && +k > best) { best = +k; list = e[k]; } if (+k < low) low = +k; } if (!list) list = e[low]; }   // before their first chapter: their first lines
  if (!list) list = TRADE(/rain|storm/.test(Field.wxNow() || ''))[th.def.sprite];
  if (!list) list = late ? ['Evening.', 'Late for walking.', 'Mind the dark.'] : ph === 'dawn' ? ['Morning.', 'Early start?', 'Up with the birds.'] : ['Good day to you.', 'Well met.', 'Fine day for it.'];
  return list[Math.floor(t / 6000 + th.x) % list.length];
}
// the bubble is a page element over the canvas, so its text is as crisp as the rest of the game's words
let greet = null, gEl = null, gKey = '', drawnAt = 0;
function showGreet() {
  if (!UI.root) return;
  if (!gEl) { gEl = document.createElement('div'); gEl.className = 'greet out'; UI.root.appendChild(gEl); }
  if (!greet) { if (gKey) { gEl.classList.add('out'); gKey = ''; } return; }
  const w = greet.text.length * 4.3 + 10, x = Math.round(Math.max(w / 2 + 2, Math.min(G.W - w / 2 - 2, greet.x))), k = greet.text + '|' + x + '|' + Math.round(greet.y);
  if (k === gKey) return; gKey = k;
  if (gEl.textContent !== greet.text) gEl.textContent = greet.text;
  gEl.style.left = x + 'rem'; gEl.style.top = Math.max(14, Math.round(greet.y)) + 'rem';   // never off the top of the screen gEl.style.setProperty('--tail', Math.round(greet.x - x) + 'rem'); gEl.classList.remove('out');
}
const fd0 = Field.draw; Field.draw = function () { greet = null; const r = fd0.apply(this, arguments); drawnAt = performance.now(); showGreet(); return r; };
setInterval(() => { if (gKey && (G.scene !== 'field' || performance.now() - drawnAt > 150)) { greet = null; showGreet(); } }, 120);
// 4, 5, 6: tasks, wildlife, a word as you pass; drawn after people, before the prompts
const at1 = Field.afterThings; Field.afterThings = function (c, cx, cy) { if (at1) at1.apply(this, arguments); const m = Field.map, t = G.time; if (!m || G.opts.life === false) return; const out = !m.indoor && !m.def.dark;
  const S = (x, y) => [x * 16 - cx, y * 16 - cy], find = s => m.things.filter(th => th.def.sprite === s && Field.visible(th)), pos = th => S(th.x + th.ox * th.mt, th.y + th.oy * th.mt);
  if (NP.has(4) && out) {
    // a broom at Wenna's feet, sweeping
    for (const th of find('wenna')) { const [x, y] = pos(th), a = Math.sin(t / 260) * 0.5; c.save(); c.translate(x + 12, y + 6); c.rotate(0.5 + a); c.fillStyle = '#8a6a3a'; c.fillRect(0, 0, 1, 11); c.fillStyle = '#c8a860'; c.fillRect(-2, 10, 5, 3); c.restore();
      if (Math.sin(t / 260) > 0.6) { c.fillStyle = 'rgba(200,180,140,.6)'; c.fillRect(x + 16 + (t / 50 % 3), y + 14, 1, 1); c.fillRect(x + 18, y + 13, 1, 1); } }
    // washing on a line by the old woman's house
    if (m.id === 'brackenford') for (const th of find('oldmags')) { const [x, y] = pos(th), x0 = x + 18, x1 = x + 62, ly = y - 6; c.fillStyle = '#6a4a2a'; c.fillRect(x0, ly, 1, 18); c.fillRect(x1, ly, 1, 18); c.strokeStyle = '#d8d0c0'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x0, ly + 1); c.quadraticCurveTo((x0 + x1) / 2, ly + 5, x1, ly + 1); c.stroke();
      [['#e8e0f0', 6, 8, 7], ['#c85a4a', 16, 6, 8], ['#6a8ac8', 26, 7, 9], ['#e8d890', 36, 5, 6]].forEach(([col, ox, w, h], i) => { const sw = Math.sin(t / 400 + i) * 1.2; c.fillStyle = col; c.beginPath(); c.moveTo(x0 + ox, ly + 3); c.lineTo(x0 + ox + w, ly + 3); c.lineTo(x0 + ox + w + sw, ly + 3 + h); c.lineTo(x0 + ox + sw, ly + 3 + h); c.closePath(); c.fill(); }); }
    // the two farmers chatting
    const fs = find('farmer'); if (fs.length >= 2 && Math.hypot(fs[0].x - fs[1].x, fs[0].y - fs[1].y) <= 2) { const [a, b] = fs, who = Math.floor(t / 1600) % 2 ? a : b, [x, y] = pos(who); c.fillStyle = '#f6f0e2'; c.strokeStyle = '#2a2230'; c.lineWidth = 1; c.beginPath(); c.roundRect(x + 3, y - 14, 12, 8, 2); c.fill(); c.stroke(); c.fillStyle = '#2a2230'; for (let i = 0; i < 3; i++) if ((t / 300 % 4) > i) c.fillRect(x + 5 + i * 3, y - 10, 1, 1); }
    // sparks at the anvil
    for (let yy = 0; yy < m.h; yy++) for (let xx = 0; xx < m.w; xx++) if (m.t[yy][xx] === 'anvil') { const [x, y] = S(xx, yy); if ((t % 900) < 300) { c.fillStyle = '#ffd060'; for (let i = 0; i < 6; i++) { const a = i * 1.1 + t / 90, r = (t % 300) / 300 * 9; c.fillRect(x + 8 + Math.cos(a) * r, y + 4 - Math.abs(Math.sin(a)) * r, 1, 1); } } }
    // a fishing line off the jetty, and the bob
    for (const th of find('fisher2').concat(find('fisher'))) { const [x, y] = pos(th); const wet = (dx, dy) => m.t[th.y + dy] && /water|shallows/.test(m.t[th.y + dy][th.x + dx] || ''); if (wet(1, 0) || wet(1, 1) || wet(0, 1)) { const bx = x + 20, by = y + 26 + Math.sin(t / 500) * 1; c.strokeStyle = 'rgba(230,230,230,.7)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x + 14, y + 1); c.quadraticCurveTo(x + 22, y + 6, bx, by); c.stroke(); c.fillStyle = '#e84a3a'; c.fillRect(bx - 1, by - 1, 2, 2); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(bx - 3, by + 1, 6, 1); } } }
  const ph = phase(), dark = ph === 'night';
  if (NP.has(4) && m.indoor && !m.def.dark) { const inn = hasTables(m);
    // the hearth: embers going up, now and then a pop
    for (let yy = 0; yy < m.h; yy++) for (let xx = 0; xx < m.w; xx++) if (m.t[yy][xx] === 'hearth') { const [x, y] = S(xx, yy);
      for (let i = 0; i < 6; i++) { const u = ((t / 1400) + i / 4 + Hn(xx, i) % 100 / 100) % 1, ex = x + 6 + (Hn(xx + i, yy) % 5) + Math.sin(u * 9 + i) * 1.5, ey = y + 10 - u * 14; c.fillStyle = u < 0.5 ? '#ffd070' : 'rgba(255,140,60,' + (1 - u).toFixed(2) + ')'; c.fillRect(Math.round(ex), Math.round(ey), 1, 1); }
      if ((t % 2300) < 120) { c.fillStyle = '#fff0b0'; c.fillRect(x + 8, y + 7, 1, 1); c.fillRect(x + 7, y + 6, 1, 1); c.fillRect(x + 10, y + 5, 1, 1); } }
    for (const th of m.things) { if (th.def.type !== 'npc' || !th.def.sprite || pix(th.def.sprite) || HERO[th.def.sprite] || !Field.visible(th) || th.mt) continue; const [x, y] = pos(th);
      // the keeper wipes the counter in front of them
      if (/^(counter|bars)$/.test(T_(m, th.x, th.y + 1))) { const w = Math.sin(t / 380 + th.x) * 4; c.fillStyle = '#e8e4d8'; c.fillRect(Math.round(x + 6 + w), y + 18, 4, 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(Math.round(x + 6 - w * 0.6), y + 19, 2, 1); continue; }
      // a patron with a mug, where there are tables to drink at (not the children); a group lifts together now and then, and the mugs clink
      if (!inn || KID[th.def.sprite]) continue;
      const tb = nearTable(m, th.x, th.y), key = tb ? Hn(tb[0], tb[1]) % 9 : Hn(th.x, th.y) % 9, cyc = (t / 1000 + key) % 9, up = cyc > 7.6 && cyc < 8.6;
      const side = (th.dir || th.def.dir) === 'left' ? -1 : 1, mx = x + 8 + side * 6, my = up ? y + 6 : y + 10;
      c.fillStyle = '#8a5a2a'; c.fillRect(mx - 1, my, 3, 4); c.fillRect(mx + 1 + (side > 0 ? 1 : -3), my + 1, 1, 2); c.fillStyle = '#f4ecd0'; c.fillRect(mx - 1, my - 1, 3, 1);
      if (up && cyc > 7.9 && cyc < 8.2) { c.fillStyle = '#fff'; c.fillRect(mx, my - 4, 1, 1); c.fillRect(mx - 1, my - 3, 3, 1); } }
    // someone dozing: a slow z
    for (const th of m.things) { if (th.def.type !== 'npc' || !th.def.sprite || pix(th.def.sprite) || HERO[th.def.sprite] || !Field.visible(th) || th.mt || !inn || KID[th.def.sprite] || !nearTable(m, th.x, th.y) || Hn(th.x, th.y) % 3) continue;
      const [x, y] = pos(th), pp = Field.p; if (pp && Math.abs(pp.x - th.x) + Math.abs(pp.y - th.y) <= 2) continue; const u = (t / 2200 + th.x) % 1; c.save(); c.globalAlpha *= 1 - u; c.fillStyle = '#e8e4f4'; c.font = 'bold 6px ui-monospace, monospace'; c.fillText('z', x + 11 + u * 4, y - u * 8); c.restore(); } }
  if (NP.has(5) && out && !G.fast && !dark) {
    // butterflies over flowers
    let n = 0; for (let yy = 0; yy < m.h && n < 6; yy++) for (let xx = 0; xx < m.w && n < 6; xx++) if (m.t[yy][xx] === 'flowers' && Hn(xx, yy) % 3 === 0) { const [x, y] = S(xx, yy); if (x < -20 || x > G.W + 20 || y < -20 || y > G.H + 20) continue; n++;
      const ph = t / 700 + xx, bx = x + 8 + Math.sin(ph) * 7, by = y + 2 + Math.cos(ph * 1.7) * 4, open = Math.sin(t / 60 + xx) > 0, col = ['#f0e070', '#e8e8f8', '#e890d0'][Hn(xx, 5) % 3]; c.fillStyle = col; c.fillRect(bx - (open ? 2 : 1), by, open ? 2 : 1, 2); c.fillRect(bx + 1, by, open ? 2 : 1, 2); c.fillStyle = '#2a2020'; c.fillRect(bx, by, 1, 2); }
    // a bird's shadow crossing the ground
    // (its path is pinned to the ground where the view was when it set off, so walking does not drag it along)
    { const lap = Math.floor(t / 7000), p = (t / 7000) % 1; if (!SKY.bird || SKY.bird.lap !== lap || SKY.bird.map !== m.id) SKY.bird = { lap, map: m.id, cx, cy };
      const bx = -40 + p * (G.W + 80) + SKY.bird.cx - cx, by = 40 + p * 90 + SKY.bird.cy - cy, w = Math.sin(t / 120) * 2; c.fillStyle = 'rgba(10,20,10,.22)'; c.beginPath(); c.moveTo(bx - 7, by - w); c.quadraticCurveTo(bx, by + 2, bx + 7, by - w); c.lineTo(bx, by + 3); c.closePath(); c.fill(); }
    if (Field.p) drawWild(c, m, S, t);
    if (/saltmere/.test(m.id)) { // gulls on the wind, and a fish jumping
      for (let i = 0; i < 3; i++) { const q = (t / 9000) + i * 0.33, lap = Math.floor(q), p = q % 1, k = 'gull' + i; if (!SKY[k] || SKY[k].lap !== lap || SKY[k].map !== m.id) SKY[k] = { lap, map: m.id, cx, cy };
        const gx = G.W + 20 - p * (G.W + 60) + SKY[k].cx - cx, gy = 30 + i * 22 + Math.sin(t / 900 + i) * 6 + SKY[k].cy - cy, f = Math.sin(t / 150 + i) * 2; c.strokeStyle = '#f4f4f4'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx - 5, gy - f); c.quadraticCurveTo(gx - 2, gy - 3, gx, gy); c.quadraticCurveTo(gx + 2, gy - 3, gx + 5, gy - f); c.stroke(); }
      const jp = (t % 3000) / 3000; if (jp < 0.3) { let wx = null, wy = null; for (let yy = Math.floor(cy / 16) + 3; yy < m.h && wx == null; yy++) for (let xx = Math.floor(cx / 16) + 4; xx < m.w; xx++) if (m.t[yy][xx] === 'water') { wx = xx; wy = yy; break; }
        if (wx != null) { const [x, y] = S(wx + 2, wy + 1), a = jp / 0.3, fy = y + 8 - Math.sin(a * Math.PI) * 9; c.fillStyle = '#c8d0d8'; c.save(); c.translate(x + 4 + a * 8, fy); c.rotate(-0.8 + a * 1.6); c.fillRect(-3, -1, 6, 2); c.fillRect(3, -2, 1, 4); c.restore(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x, y + 9, 3, 1); c.fillRect(x + 12, y + 9, 3, 1); } } } }
  if (NP.has(6) && Field.p && !still() && !Field.p.moving) { // a word as you stop by
    const p = Field.p, px = p.x * 16 - cx, py = p.y * 16 - cy; let best = null, bd = 1e9;
    for (const th of m.things) if (th.def.type === 'npc' && th.def.sprite && !pix(th.def.sprite) && !HERO[th.def.sprite] && Field.visible(th) && !Field.questMark(th) && (who(th.def) || TRADE(false)[th.def.sprite])) { const [x, y] = pos(th), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = th; } }
    if (best && bd < 40) { const [x, y] = pos(best); greet = { text: lineFor(best, m, ph, t), x: x + 8, y: y - 3 }; } }

};
})();
