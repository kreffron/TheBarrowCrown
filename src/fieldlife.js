/* Life outside a fight. People: a soft shadow, a breathing bob, a glance aside now and then; folk nearby turn to face
   you, and the nearest (without a quest for you) has a word as you stop by. More varied looks (merged into G.D.looks
   when the sprites are built) and props for some trades. Things to do: a broom on Wenna's step, washing on a line in
   Brackenford, farmers chatting, sparks at an anvil, a fishing line off the jetty. Animals: hens peck and flap when you
   come close, the dog bounces and wags, crows hop and take off, gulls flap. Wildlife: butterflies over flowers, a
   bird's shadow, gulls and a jumping fish at Saltmere. Drawn around G.gfx.drawSprite and Field.afterThings; option
   life: false turns it off. Nothing here moves anyone: it is all drawing. */
(function () {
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
  if (NP.has(5) && out && !G.fast && !dark) {
    // butterflies over flowers
    let n = 0; for (let yy = 0; yy < m.h && n < 6; yy++) for (let xx = 0; xx < m.w && n < 6; xx++) if (m.t[yy][xx] === 'flowers' && Hn(xx, yy) % 3 === 0) { const [x, y] = S(xx, yy); if (x < -20 || x > G.W + 20 || y < -20 || y > G.H + 20) continue; n++;
      const ph = t / 700 + xx, bx = x + 8 + Math.sin(ph) * 7, by = y + 2 + Math.cos(ph * 1.7) * 4, open = Math.sin(t / 60 + xx) > 0, col = ['#f0e070', '#e8e8f8', '#e890d0'][Hn(xx, 5) % 3]; c.fillStyle = col; c.fillRect(bx - (open ? 2 : 1), by, open ? 2 : 1, 2); c.fillRect(bx + 1, by, open ? 2 : 1, 2); c.fillStyle = '#2a2020'; c.fillRect(bx, by, 1, 2); }
    // a bird's shadow crossing the ground
    { const p = (t / 7000) % 1, bx = -40 + p * (G.W + 80), by = 40 + p * 90, w = Math.sin(t / 120) * 2; c.fillStyle = 'rgba(10,20,10,.22)'; c.beginPath(); c.moveTo(bx - 7, by - w); c.quadraticCurveTo(bx, by + 2, bx + 7, by - w); c.lineTo(bx, by + 3); c.closePath(); c.fill(); }
    if (/saltmere/.test(m.id)) { // gulls on the wind, and a fish jumping
      for (let i = 0; i < 3; i++) { const p = ((t / 9000) + i * 0.33) % 1, gx = G.W + 20 - p * (G.W + 60), gy = 30 + i * 22 + Math.sin(t / 900 + i) * 6, f = Math.sin(t / 150 + i) * 2; c.strokeStyle = '#f4f4f4'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx - 5, gy - f); c.quadraticCurveTo(gx - 2, gy - 3, gx, gy); c.quadraticCurveTo(gx + 2, gy - 3, gx + 5, gy - f); c.stroke(); }
      const jp = (t % 3000) / 3000; if (jp < 0.3) { let wx = null, wy = null; for (let yy = Math.floor(cy / 16) + 3; yy < m.h && wx == null; yy++) for (let xx = Math.floor(cx / 16) + 4; xx < m.w; xx++) if (m.t[yy][xx] === 'water') { wx = xx; wy = yy; break; }
        if (wx != null) { const [x, y] = S(wx + 2, wy + 1), a = jp / 0.3, fy = y + 8 - Math.sin(a * Math.PI) * 9; c.fillStyle = '#c8d0d8'; c.save(); c.translate(x + 4 + a * 8, fy); c.rotate(-0.8 + a * 1.6); c.fillRect(-3, -1, 6, 2); c.fillRect(3, -2, 1, 4); c.restore(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x, y + 9, 3, 1); c.fillRect(x + 12, y + 9, 3, 1); } } } }
  if (NP.has(6) && Field.p && !still() && !Field.p.moving) { // a word as you stop by
    const p = Field.p, px = p.x * 16 - cx, py = p.y * 16 - cy; let best = null, bd = 1e9;
    for (const th of m.things) if (th.def.type === 'npc' && th.def.sprite && !pix(th.def.sprite) && Field.visible(th) && !Field.questMark(th)) { const [x, y] = pos(th), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = th; } }
    if (best && bd < 40) { const [x, y] = pos(best), late = ph === 'dusk' || ph === 'night', wet = /rain|storm/.test(Field.wxNow() || '');
      const LINES = { wenna: ['Mind the step!', 'Wipe your boots.'], farmer: wet ? ['Wet one today.', 'Good for the fields.'] : ['Fine weather for it.', 'Rain by morning.'], oldmags: ['Back again?', 'You look thin.'], ama: ['Fresh catch!', 'Two for a copper.'], sailor: ['Wind\'s turning.', 'Tide\'s in.'], tam: ['Heard about the barrow?', 'Busy day?'], fisher: ['They\'re biting.', 'Quiet water today.'] };
      const list = LINES[best.def.sprite] || (late ? ['Evening.', 'Late for walking.'] : ph === 'dawn' ? ['Morning.', 'Early start?'] : ['Good day to you.', 'Well met.']), text = list[Math.floor(t / 6000 + best.x) % list.length];
      c.save(); c.font = '7px ui-monospace, Menlo, Consolas, monospace'; const w = Math.ceil(c.measureText(text).width) + 8, bx = Math.round(Math.max(2, Math.min(G.W - w - 2, x + 8 - w / 2))), by = Math.round(y - 20); c.fillStyle = '#f6f0e2'; c.strokeStyle = '#2a2230'; c.lineWidth = 1; c.beginPath(); c.roundRect(bx + 0.5, by + 0.5, w, 11, 3); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x + 6, by + 11); c.lineTo(x + 8, by + 15); c.lineTo(x + 10, by + 11); c.fill(); c.fillStyle = '#2a2230'; c.textBaseline = 'top'; c.fillText(text, bx + 4, by + 3); c.restore(); } }
};
})();
