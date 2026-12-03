/* The fight as a game on the DM's table (diamond board, table on; nothing here changes a roll or a rule).
   - Dice: every attack throws a d20 onto the table, in the roller's colours (Runa red, Dask green, Maren ivory and
     gold, Finch purple; the DM's black and red, rolled on his side of the table). It tumbles face over face, bounces,
     settles on the real roll; a slip beside it shows the sum against the armour, stamped HIT, MISS or CRIT. On a hit
     the real damage dice follow, each its own shape (d4 to d12, doubled on a critical), with their sum on a second
     slip. Saving throws roll too, stamped RESISTS or FAILS. A natural 20 glows and sparks; a natural 1 lands cracked.
   - Scars: what the fight leaves on the board until it ends, drawn on the squares under the figures (B.boardMarks,
     called by the board after it paints its squares): scorch where fire burned, a stain of poison, a pale mark of holy
     light, arrows and knives stuck where they struck, a stone, scuffs where blows landed, bones where skeletons fell.
   - The DM's candle: a warm pool of light follows whoever's turn it is; the rest of the board dims a little.
   - Conditions shown on the figures: poison bubbles, a sleeper's Zs, a stunned figure's circling stars, a rattled one's
     trembling, rage's red glow, a blessing's halo, a mark's crosshair, a charm's hearts, regrowth's pluses, a guard's
     shimmer, a taunt's anger, inspiration's notes, weakness's sweat. */
(function () {
const T = B.table;
const on = () => T && T.dmOn && T.dmOn() && !G.fast;
const H = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };

// ================= dice =================
const DICE = { runa: ['#8e2a1c', '#f3e6cf'], dask: ['#2c5a3c', '#efe6cc'], maren: ['#ece3cd', '#a0700a'], finch: ['#5a2c6c', '#f1e2f4'], guest: ['#34507a', '#eef0f6'], dm: ['#1c1618', '#d8402c'] };
const roll = { on: false };
let depth = 0;
const colourOf = u => !u ? 'dm' : u.side !== 0 ? 'dm' : DICE[u.id] ? u.id : 'guest';
function start(u, v) { Object.assign(roll, { on: true, t0: G.time, who: colourOf(u), d20: v, lines: null, stamp: null, dmg: [], dmgBonus: 0, skip: 0, dealt: null, save: false }); }
const d0 = G.d20; G.d20 = function () { const v = d0.apply(this, arguments); if (depth === 1 && roll.wantD20 && on()) { roll.wantD20 = false; start(roll.user, v); if (roll.skipNext) roll.skip = roll.skipNext; } return v; };
const r0 = G.roll; G.roll = function (spec, crit) {
  const m = typeof spec === 'string' && /^(\d+)d(\d+)([+-]\d+)?$/.exec(spec);
  if (!m || depth !== 1 || !roll.on || !roll.collect) return r0.apply(this, arguments);
  if (roll.skip > 0) { roll.skip--; return r0.apply(this, arguments); }   // Finch's inspiration die adds to the attack, not the damage
  let n = +m[1]; if (crit) n *= 2; let t = 0; for (let i = 0; i < n; i++) { const v = G.ri(1, +m[2]); t += v; if (roll.dmg.length < 8) roll.dmg.push({ n: +m[2], v }); }
  roll.dmgBonus += m[3] ? +m[3] : 0; return t + (m[3] ? +m[3] : 0);
};
const att0 = B.attack; B.attack = async function (user, target) {
  depth++; const top = depth === 1;
  if (top) { roll.user = user; roll.wantD20 = true; roll.collect = true; roll.skipNext = B.has(user, 'inspired') ? 1 : 0; if (B.rig && B.rig.length && on()) { roll.wantD20 = false; start(user, B.rig[0]); } }
  try { return await att0.apply(this, arguments); } finally { depth--; if (top) { roll.wantD20 = false; roll.collect = false; } }
};
const sv0 = B.save; B.save = function (target, caster, dc) {
  if (depth > 0 || !on()) return sv0.apply(this, arguments);
  let v = null; const g = G.d20; G.d20 = function () { v = d0.apply(this, arguments); return v; };
  let r; try { r = sv0.apply(this, arguments); } finally { G.d20 = g; }
  if (v != null) { const bonus = target.save + B.mod(target, 'save'), need = dc || 10 + caster.pow; start(target, v);
    roll.lines = ['save ' + v + (bonus >= 0 ? ' + ' : ' − ') + Math.abs(bonus) + ' = ' + (v + bonus), 'vs ' + need]; roll.stamp = r ? 'RESISTS' : 'FAILS'; roll.stampCol = r ? '#2f4a7a' : '#a8281c'; roll.save = true; }
  return r;
};
// the sum and the verdict come from the attack's own roll line ('d20: 13 + 8 = 21 vs AC 12'): on a miss through the
// log, on a hit through the blow itself
function verdict(text, sub, crit) {
  const k = typeof sub === 'string' && /d20: (\d+) ([+-]) (\d+) = (-?\d+) vs AC (\d+)/.exec(sub);
  if (!k || !roll.on || roll.lines || roll.save) return; const miss = /miss/i.test(text || ''); crit = crit || /critical/i.test(text || '');
  roll.lines = [k[1] + ' ' + (k[2] === '-' ? '−' : '+') + ' ' + k[3] + ' = ' + k[4], 'vs AC ' + k[5]]; roll.stamp = miss ? 'MISS' : crit ? 'CRIT' : 'HIT'; roll.stampCol = miss ? '#7a6a5a' : crit ? '#b07800' : '#a8281c';
}
const msg0 = B.msg; B.msg = function (text, sub) { verdict(text, sub); return msg0.apply(this, arguments); };
B.tableRoll = roll;   // (for the tests)

function facets(c, r, flip, col, light) {   // a d20 face-on: a hexagon of facets round a triangle
  const P = i => { const a = -Math.PI / 2 + i * Math.PI / 3; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const tri = flip ? [[0, r * 0.62], [r * 0.54, -r * 0.31], [-r * 0.54, -r * 0.31]] : [[0, -r * 0.62], [r * 0.54, r * 0.31], [-r * 0.54, r * 0.31]];
  const shade = k => 'rgba(' + (k > 0.5 ? '255,255,255,' + ((k - 0.5) * 0.5).toFixed(2) : '0,0,0,' + ((0.5 - k) * 0.6).toFixed(2)) + ')', at = i => tri[flip ? (i + 4) % 3 : Math.floor(((i + 1) % 6) / 2) % 3];
  c.fillStyle = col; c.beginPath(); for (let i = 0; i < 6; i++) { const p = P(i); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); c.fill();
  for (let i = 0; i < 6; i++) { const a = P(i), b = P(i + 1), t1 = at(i); c.fillStyle = shade(light[i]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(t1[0], t1[1]); c.closePath(); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(tri[0][0], tri[0][1]); c.lineTo(tri[1][0], tri[1][1]); c.lineTo(tri[2][0], tri[2][1]); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.5; c.beginPath(); for (let i = 0; i < 6; i++) { const p = P(i), t1 = at(i); c.moveTo(p[0], p[1]); c.lineTo(t1[0], t1[1]); }
  c.moveTo(tri[0][0], tri[0][1]); c.lineTo(tri[1][0], tri[1][1]); c.lineTo(tri[2][0], tri[2][1]); c.closePath(); c.stroke();
  c.strokeStyle = 'rgba(20,10,8,.8)'; c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i < 6; i++) { const p = P(i); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); c.stroke();
}
function smallDie(c, n, r, col) {
  c.fillStyle = col; c.strokeStyle = 'rgba(20,10,8,.85)'; c.lineWidth = 0.6; c.beginPath();
  if (n === 4) { c.moveTo(0, -r); c.lineTo(r * 0.95, r * 0.7); c.lineTo(-r * 0.95, r * 0.7); }
  else if (n === 6) c.rect(-r * 0.78, -r * 0.62, r * 1.56, r * 1.4);
  else if (n === 8) { c.moveTo(0, -r); c.lineTo(r * 0.85, 0); c.lineTo(0, r); c.lineTo(-r * 0.85, 0); }
  else if (n === 10) { c.moveTo(0, -r); c.lineTo(r * 0.9, -r * 0.1); c.lineTo(0, r); c.lineTo(-r * 0.9, -r * 0.1); }
  else for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); if (n === 6) c.rect(-r * 0.78, -r * 0.62, r * 1.56, r * 0.35); else { c.moveTo(0, -r); c.lineTo(r * 0.5, -r * 0.2); c.lineTo(-r * 0.5, -r * 0.2); } c.fill();
  if (n === 8 || n === 10) { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-r * 0.85, n === 8 ? 0 : -r * 0.1); c.lineTo(r * 0.85, n === 8 ? 0 : -r * 0.1); c.stroke(); }
}
function chit(c, x, y, lines, stamp, stampCol) {   // a slip of paper: the sum, and the verdict stamped on a line of its own
  c.save(); c.font = '4.6px Georgia, serif'; c.textBaseline = 'top';
  const sw = stamp ? (c.font = 'bold 5.6px Georgia, serif', c.measureText(stamp).width + 4) : 0; c.font = '4.6px Georgia, serif';
  const w = Math.max(sw + 6, ...lines.map(l => c.measureText(l).width + 7)), h = 5.6 * lines.length + 4 + (stamp ? 7 : 0);
  x = Math.max(2, Math.min(G.W - w - 3, x)); y = Math.max(2, y);
  c.translate(x, y); c.rotate(-0.035); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(1, 1.2, w, h); c.fillStyle = '#f1e6c8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 0.4; c.strokeRect(0, 0, w, h);
  c.fillStyle = '#2a2230'; lines.forEach((l, i) => c.fillText(l, 3.5, 2.4 + i * 5.6));
  if (stamp) { c.translate(w - 3, h - 2); c.rotate(-0.12); c.font = 'bold 5.6px Georgia, serif'; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.strokeStyle = stampCol; c.fillStyle = stampCol; c.globalAlpha *= 0.85; c.lineWidth = 0.6;
    c.strokeRect(-sw + 0.5, -5.6, sw, 6.6); c.fillText(stamp, -1.5, -0.4); }
  c.restore(); return [x, y, w, h];
}
const Pq = (x, y) => T.scr(B.isoP(x, y, 0));
function drawDice(c) {
  if (!roll.on) return; const life = roll.dmg.length ? 3400 : 2700, a = G.time - roll.t0; if (a > life || !B.N) { roll.on = false; return; }
  const N = B.N, cs = [[0, 0], [N, 0], [N, N], [0, N]].map(([x, y]) => Pq(x, y)), far = cs.reduce((s, p) => p[1] < s[1] ? p : s), right = cs.reduce((s, p) => p[0] > s[0] ? p : s);
  const hero = roll.who !== 'dm', rest = hero ? [Math.min(right[0] - 26, 262), Math.min(right[1] + 18, 168)] : [Math.min(right[0] - 34, 258), Math.max(right[1] - 34, 70)];
  const from = hero ? [rest[0] - 50, rest[1] + 22] : [far[0] + 20, far[1] - 16];
  const [col, ink] = DICE[roll.who], fade = a > life - 400 ? 1 - (a - (life - 400)) / 400 : 1, T1 = 760;
  c.save(); c.globalAlpha *= fade;
  const k = Math.min(1, a / T1), e = 1 - Math.pow(1 - k, 2.2), bounce = k < 1 ? Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k) * 16 : 0;
  const x = from[0] + (rest[0] - from[0]) * e, y = from[1] + (rest[1] - from[1]) * e - bounce, r = 7.2, landed = k >= 1;
  const wob = landed ? Math.sin((a - T1) / 40) * Math.max(0, 1 - (a - T1) / 260) * 0.12 : 0, spin = landed ? wob : (1 - k) * 11, face = Math.floor(a / 55);
  const nat20 = roll.d20 === 20, nat1 = roll.d20 === 1;
  c.fillStyle = 'rgba(0,0,0,' + Math.max(0.1, 0.35 - bounce * 0.01).toFixed(2) + ')'; c.beginPath(); c.ellipse(x + 1.5, rest[1] + 6.5, Math.max(3, 7.5 - bounce * 0.15), 2.4, 0, 0, 7); c.fill();
  if (landed && nat20) { const g = c.createRadialGradient(x, y, 2, x, y, 22); g.addColorStop(0, 'rgba(255,220,110,.75)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); }
  c.save(); c.translate(x, y); c.rotate(spin);
  facets(c, r, !landed && face % 2 === 1, nat1 && landed ? '#8a8078' : col, landed ? [0.75, 0.6, 0.35, 0.25, 0.4, 0.65] : [0.3 + (face % 3) * 0.2, 0.7 - (face % 2) * 0.3, 0.5, 0.2 + (face % 4) * 0.12, 0.6, 0.4]);
  c.rotate(-spin * (landed ? 1 : 0.6)); const shown = landed ? roll.d20 : 1 + (face * 7) % 20;
  c.fillStyle = nat20 && landed ? '#b07800' : ink; c.font = 'bold ' + (shown > 9 ? 5 : 5.8) + 'px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(shown), 0, 0.9);
  c.font = '2.4px Georgia, serif'; c.globalAlpha *= 0.65;
  [(shown + 6) % 20 + 1, (shown + 12) % 20 + 1, (shown + 3) % 20 + 1].forEach((v, i) => { const aa = -Math.PI / 2 + Math.PI / 3 + i * 2.094; c.save(); c.translate(Math.cos(aa) * r * 0.62, Math.sin(aa) * r * 0.62); c.rotate(aa + Math.PI / 2); c.fillText(String(v), 0, 0); c.restore(); });
  c.restore();
  if (landed && nat1) { c.strokeStyle = '#2a1a14'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x - 1.5, y - 0.5); c.lineTo(x - 3.5, y + 2); c.lineTo(x + 2, y + 6); c.stroke(); }
  if (landed && nat20) for (let i = 0; i < 8; i++) { const aa = i * 0.785 + a / 300, rr = 10 + ((a - T1) / 30) % 8; c.fillStyle = 'rgba(255,230,140,' + Math.max(0, 1 - (a - T1) / 1400).toFixed(2) + ')'; c.fillRect(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr * 0.7, 1.2, 1.2); }
  let slip = null;
  if (landed && a > T1 + 120 && roll.lines) slip = chit(c, x + 10, y - 17, roll.lines, roll.stamp, roll.stampCol);
  if (roll.dmg.length && a > T1 + 380) { const b = a - (T1 + 380), kk = Math.min(1, b / 520), n = roll.dmg.length;
    roll.dmg.forEach((d, i) => { const ex = rest[0] - 15 - (i % 4) * 11, ey = rest[1] + 3 + Math.floor(i / 4) * 11, sx = ex - 26, sy = ey + 14, ee = 1 - Math.pow(1 - kk, 2), bb = kk < 1 ? Math.abs(Math.sin(kk * Math.PI * 2)) * (1 - kk) * 8 : 0;
      const dx = sx + (ex - sx) * ee, dy = sy + (ey - sy) * ee - bb, rot = kk < 1 ? (1 - kk) * 8 + i : (i % 2 ? 0.12 : -0.1);
      c.save(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(dx + 1, ey + 4.5, 4.5, 1.6, 0, 0, 7); c.fill(); c.translate(dx, dy); c.rotate(rot); smallDie(c, d.n, 4.6, col); c.rotate(-rot);
      c.fillStyle = ink; c.font = 'bold 4.4px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(kk < 1 ? 1 + Math.floor(b / 50 + i) % d.n : d.v), 0, d.n === 4 ? 1.2 : 0.4); c.restore(); });
    if (kk >= 1) { const sum = roll.dmg.reduce((s, d) => s + d.v, 0), total = roll.dealt != null ? roll.dealt : sum + roll.dmgBonus, bon = total - sum;   // bonuses, rage, resistances: whatever the blow added or lost
      const line = roll.dmg.map(d => d.v).join(' + ') + (bon ? (bon > 0 ? ' + ' : ' − ') + Math.abs(bon) : '') + ' = ' + total;
      chit(c, x + 10, slip ? slip[1] + slip[3] + 2 : y + 1, ['damage', line], null); } }
  c.restore();
}

// ================= scars on the board =================
let scars = [], scarsFor = null;
const fight = () => B.c && B.c.find(u => u.side === 0);   // the fight, known by its first hero's piece (B.c itself is rebuilt as pieces fall)
const sc = (t, kind) => { if (!on() || !t || t.gx == null) return; if (scarsFor !== fight()) { scars = []; scarsFor = fight(); } if (scars.length > 46) scars.shift();
  if (/^(stain|scorch|holy|scuff)$/.test(kind) && scars.some(o => o.kind === kind && o.x === t.gx && o.y === t.gy)) return;   // one of a kind to a square
  scars.push({ x: t.gx, y: t.gy, kind, k: H(t.gx * 31 + scars.length, t.gy * 17 + G.time % 997) % 1000 / 1000 * 6.28 }); };
const hurt0 = B.hurt; B.hurt = async function (t, dmg, o) {
  o = o || {}; const src = o.from || B.active, gx = t && t.gx, gy = t && t.gy;
  if (depth > 0 && roll.on && o.sub) { verdict(o.text, o.sub, o.crit); if (roll.dealt == null) { roll.dealt = dmg; roll.collect = false; } }   // the damage the blow really does
  const r = await hurt0.apply(this, arguments);
  if (dmg > 0 && t) { const spot = { gx, gy };
    if (o.kind === 'fire') sc(spot, 'scorch'); else if (o.kind === 'poison') sc(spot, 'stain'); else if (o.kind === 'holy') sc(spot, 'holy');
    else if (src && src !== t && depth > 0) { const style = B.hitStyle(src), far = B.dist(src, t) > 1;
      if (far && style === 'arrow') sc(spot, 'arrow'); else if (far && (style === 'knife' || style === 'hatchet')) sc(spot, 'knife'); else if (far && style === 'stone') sc(spot, 'stone'); else if (!far && H(gx, G.time) % 2) sc(spot, 'scuff'); }
    if (t.hp <= 0 && t.death === 'bone') sc(spot, 'bones'); }
  return r;
};
B.tableScars = () => scars;   // (for the tests)
B.boardMarks = function (c, proj) {   // called by the board after its squares, before anything stands on them
  if (!on() || scarsFor !== fight()) return;
  for (const s of scars) { const p = proj(s.x + 0.5 + Math.sin(s.k) * 0.16, s.y + 0.5 + Math.cos(s.k) * 0.16, 0); c.save(); c.translate(p[0], p[1]);
    if (s.kind === 'scorch') { const g = c.createRadialGradient(0, 0, 1, 0, 0, 9); g.addColorStop(0, 'rgba(20,12,8,.7)'); g.addColorStop(0.6, 'rgba(40,22,10,.42)'); g.addColorStop(1, 'rgba(40,22,10,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 10, 5, 0, 0, 7); c.fill();
      if ((G.time / 300 + s.k) % 3 < 1) { c.fillStyle = '#ff9a40'; c.fillRect(Math.sin(s.k * 3) * 4, -1, 1, 1); } }
    else if (s.kind === 'stain') { c.fillStyle = 'rgba(90,150,60,.35)'; c.beginPath(); c.ellipse(0, 0, 7, 3.5, s.k, 0, 7); c.fill(); c.fillStyle = 'rgba(70,120,40,.35)'; c.beginPath(); c.ellipse(3, 1, 3, 1.5, 0, 0, 7); c.fill(); }
    else if (s.kind === 'holy') { c.strokeStyle = 'rgba(255,230,150,.45)'; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + s.k; c.moveTo(Math.cos(a) * 2, Math.sin(a) * 1); c.lineTo(Math.cos(a) * 7, Math.sin(a) * 3.5); } c.stroke(); }
    else if (s.kind === 'arrow' || s.kind === 'knife') { c.rotate(-0.5 + Math.sin(s.k) * 0.3); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-1, 0, 2, 1);
      if (s.kind === 'arrow') { c.strokeStyle = '#6a4a2a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(5, -6); c.stroke(); c.fillStyle = '#e8e0d0'; c.beginPath(); c.moveTo(5, -6); c.lineTo(7.5, -6.5); c.lineTo(5.5, -8.5); c.fill(); }
      else { c.strokeStyle = '#b8bcc4'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(2, -3); c.stroke(); c.strokeStyle = '#4a3020'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2, -3); c.lineTo(3.4, -5.2); c.stroke(); } }
    else if (s.kind === 'stone') { c.fillStyle = '#8a8478'; c.beginPath(); c.ellipse(0, 0, 1.8, 1.2, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-1, -1, 1, 0.6); }
    else if (s.kind === 'bones') { c.fillStyle = '#e6dcc6'; c.strokeStyle = '#8a8070'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(-2, 0, 2.2, 1.8, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#3a3028'; c.fillRect(-3, -0.5, 0.8, 0.8); c.fillRect(-1.6, -0.5, 0.8, 0.8);
      c.strokeStyle = '#e6dcc6'; c.lineWidth = 1; c.beginPath(); c.moveTo(1, 1); c.lineTo(6, -0.5); c.moveTo(2, -1.5); c.lineTo(5.5, 2); c.stroke(); }
    else { c.strokeStyle = 'rgba(50,40,30,.3)'; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-5 + i * 2, -1 + i); c.lineTo(-1 + i * 2.5, 1.5 + i * 0.5); } c.stroke(); }
    c.restore(); }
};

// ================= the DM's candle =================
let lamp = null;
function drawLamp(c) {
  const a = B.active; if (!a || a.px == null || a.down) return; const tx = a.px, ty = a.py - 6;
  if (!lamp || lamp.c !== B.c) lamp = { c: B.c, x: tx, y: ty }; lamp.x += (tx - lamp.x) * 0.12; lamp.y += (ty - lamp.y) * 0.12;
  const x = lamp.x, y = lamp.y, f = 1 + Math.sin(G.time / 90) * 0.03 + Math.sin(G.time / 37) * 0.02, R = 150 * f, calm = B.calm && B.calm();
  const g = c.createRadialGradient(x, y, 18 * f, x, y, R); g.addColorStop(0, 'rgba(8,5,14,0)'); g.addColorStop(0.3, 'rgba(8,5,14,.14)'); g.addColorStop(1, 'rgba(8,5,14,' + (calm ? 0.3 : 0.48) + ')');
  c.save(); c.fillStyle = g; c.fillRect(-100, -100, 520, 440);
  c.globalCompositeOperation = 'lighter'; const w = c.createRadialGradient(x, y + 4, 2, x, y + 4, 34 * f); w.addColorStop(0, 'rgba(255,190,110,.26)'); w.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = w; c.beginPath(); c.ellipse(x, y + 4, 38 * f, 22 * f, 0, 0, 7); c.fill(); c.restore();
}

// ================= conditions on the figures =================
function drawConds(c) {
  const t = G.time;
  for (const o of B.c) { if (o.gone || o.unplaced || o.down || o.px == null || !o.statuses || !o.statuses.length) continue;
    const sz = Math.max(0.75, B.pieceSize(o)), x = o.px, top = o.py - 27 * sz, mid = o.py - 13 * sz, ph = o.gx * 7 + o.gy * 3;
    for (const s of o.statuses) { const id = s.id; c.save();
      if (id === 'poison') { c.fillStyle = 'rgba(110,200,80,' + (0.2 + 0.12 * Math.sin(t / 200 + ph)).toFixed(2) + ')'; c.beginPath(); c.ellipse(x, mid, 8 * sz, 13 * sz, 0, 0, 7); c.fill();
        for (let i = 0; i < 3; i++) { const u = (t / 1400 + i / 3 + ph * 0.1) % 1; c.strokeStyle = 'rgba(150,230,110,' + (1 - u).toFixed(2) + ')'; c.lineWidth = 0.8; c.beginPath(); c.arc(x - 4 + i * 4, mid - u * 17 * sz, 1.3 + u, 0, 7); c.stroke(); } }
      else if (id === 'asleep') { for (let i = 0; i < 3; i++) { const u = (t / 1800 + i / 3) % 1; c.fillStyle = 'rgba(225,230,255,' + (1 - u).toFixed(2) + ')'; c.strokeStyle = 'rgba(30,30,60,' + (0.6 * (1 - u)).toFixed(2) + ')'; c.lineWidth = 0.8; c.font = 'bold ' + (5.5 + u * 3.5) + 'px Georgia, serif'; c.strokeText('z', x + 4 + u * 7, top - u * 11); c.fillText('z', x + 4 + u * 7, top - u * 11); } }
      else if (id === 'stunned') { for (let i = 0; i < 3; i++) { const a = t / 260 + i * 2.1, sx = x + Math.cos(a) * 7 * sz, sy = top + 1 + Math.sin(a) * 2.4; c.fillStyle = '#ffe07a'; c.strokeStyle = 'rgba(80,50,0,.7)'; c.lineWidth = 0.4; c.beginPath();
          for (let j = 0; j < 5; j++) { const b = j * 2.513 - Math.PI / 2; c.lineTo(sx + Math.cos(b) * 2.2, sy + Math.sin(b) * 2.2); c.lineTo(sx + Math.cos(b + 1.256) * 0.95, sy + Math.sin(b + 1.256) * 0.95); } c.closePath(); c.fill(); c.stroke(); } }
      else if (id === 'rattled') { const j = Math.sin(t / 30) * 0.8; c.strokeStyle = 'rgba(230,220,255,.85)'; c.lineWidth = 0.7; c.beginPath();
        for (const sg of [-1, 1]) { c.moveTo(x + sg * 8 * sz + sg * j, top + 4); c.lineTo(x + sg * 10.5 * sz + sg * j, top + 6); c.moveTo(x + sg * 8 * sz + sg * j, top + 8.5); c.lineTo(x + sg * 11 * sz + sg * j, top + 8.5); } c.stroke();
        c.fillStyle = '#bfe0ff'; c.beginPath(); c.ellipse(x + 6 * sz, top + 2, 1, 1.6, 0, 0, 7); c.fill(); }
      else if (id === 'rage' || id === 'reckless') { const g = c.createRadialGradient(x, o.py - 2, 1, x, o.py - 2, 13 * sz); g.addColorStop(0, 'rgba(255,60,30,' + (0.4 + 0.15 * Math.sin(t / 80)).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,60,30,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, o.py - 2, 13 * sz, 5.5 * sz, 0, 0, 7); c.fill(); }
      else if (id === 'blessed' || id === 'warded' || id === 'lampward') { c.strokeStyle = 'rgba(255,230,150,' + (0.6 + 0.25 * Math.sin(t / 300)).toFixed(2) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, top - 3, 5 * sz, 1.6 * sz, 0, 0, 7); c.stroke(); }
      else if (id === 'guard') { const a = 0.25 + 0.15 * Math.sin(t / 250); c.strokeStyle = 'rgba(160,200,255,' + a.toFixed(2) + ')'; c.lineWidth = 1; c.beginPath(); c.arc(x, mid, 10 * sz, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (id === 'marked') { c.strokeStyle = 'rgba(255,80,60,.9)'; c.lineWidth = 0.8; const r = 4.5 + Math.sin(t / 200); c.beginPath(); c.arc(x, mid, r, 0, 7);
        c.moveTo(x - r - 2.5, mid); c.lineTo(x - r + 1.5, mid); c.moveTo(x + r - 1.5, mid); c.lineTo(x + r + 2.5, mid); c.moveTo(x, mid - r - 2.5); c.lineTo(x, mid - r + 1.5); c.stroke(); }
      else if (id === 'charmed') { for (let i = 0; i < 2; i++) { const u = (t / 1600 + i / 2 + ph * 0.1) % 1, hx = x + (i ? -4 : 4), hy = top - u * 9; c.fillStyle = 'rgba(255,120,175,' + (1 - u).toFixed(2) + ')';
          c.beginPath(); c.arc(hx - 1.2, hy, 1.5, 0, 7); c.arc(hx + 1.2, hy, 1.5, 0, 7); c.moveTo(hx - 2.6, hy + 0.4); c.lineTo(hx, hy + 3.2); c.lineTo(hx + 2.6, hy + 0.4); c.fill(); } }
      else if (id === 'regen') { for (let i = 0; i < 2; i++) { const u = (t / 1200 + i / 2) % 1, px = x - 5 + i * 10, py = mid - u * 15; c.fillStyle = 'rgba(140,240,140,' + (1 - u).toFixed(2) + ')'; c.fillRect(px - 1.5, py, 4, 1.2); c.fillRect(px - 0.1, py - 1.4, 1.2, 4); } }
      else if (id === 'taunt') { const u = 0.7 + 0.3 * Math.sin(t / 120); c.fillStyle = 'rgba(230,60,40,' + u.toFixed(2) + ')'; c.font = 'bold 7px Georgia, serif'; c.textAlign = 'center'; c.fillText('!', x + 7 * sz, top + 2); }
      else if (id === 'inspired') { const u = (t / 1500 + ph * 0.1) % 1; c.fillStyle = 'rgba(255,220,110,' + (1 - u).toFixed(2) + ')'; c.font = '6px Georgia, serif'; c.fillText('♪', x - 8 - u * 3, top + 4 - u * 9); }
      else if (id === 'weak') { const u = (t / 1300 + ph * 0.1) % 1; c.fillStyle = 'rgba(170,210,255,' + (1 - u).toFixed(2) + ')'; c.beginPath(); c.ellipse(x - 5 * sz, top + 3 + u * 5, 1, 1.6, 0, 0, 7); c.fill(); }
      c.restore(); } }
}

// ---------- the DM tallies a win ----------
// After a victory a scrap of paper slides onto the table: each kind of foe beaten and the XP it brought, inked in one
// line at a time; a note if the fight was an easy one or the party is at its cap; the XP gained, underlined; the gold; and what
// was found. It stays while the Victory line waits for a press, then goes. rows: [[label, xp]] (each kind's share of
// the XP gained, so they add up); o: { note, xp, gold, found }.
B.tally = function (rows, o) {
  if (G.fast || !UI.root) return null;
  const el = UI.el('div', 'tally', '<div class="th">Spoils</div><div class="tl"></div>'), tl = el.querySelector('.tl');
  UI.root.appendChild(el);
  const line = (l, n, cls) => { const r = UI.el('div', 'r' + (cls ? ' ' + cls : ''), '<span>' + UI.esc(l) + '</span>' + (n === '' ? '' : '<span class="n"><span class="ink">' + UI.esc(String(n)) + '</span></span>')); tl.appendChild(r); };
  const steps = rows.map(([l, n]) => () => line(l, n));
  if (o.note) steps.push(() => line(o.note, '', 'cut'));
  steps.push(() => line('XP', o.xp, 'tot'));
  if (o.gold) steps.push(() => line('Gold', o.gold));
  if (o.found && o.found.length) steps.push(() => line('Found: ' + o.found.join(', '), '', 'found'));
  let i = 0;
  const next = () => { if (!el.isConnected || i >= steps.length) return; steps[i++](); G.audio.sfx('move'); setTimeout(next, G.opts.textFast ? 260 : 430); };
  setTimeout(next, 380);
  return el;
};

// ---------- the DM places the boss ----------
// At the start of a boss fight (first try only), the boss's figure is not on the board: the DM's hand lowers it onto
// its square, it lands with a knock and a puff of dust, and the hand lifts away as the name plate comes up.
let hand = null;
function drawHand(c, x, yTop, open) {      // the DM's sleeve and hand, reaching in from above
  c.save(); c.fillStyle = '#1e1824'; c.beginPath(); c.moveTo(x - 9, -20); c.lineTo(x + 9, -20); c.lineTo(x + 8, yTop - 6); c.lineTo(x - 8, yTop - 6); c.closePath(); c.fill();
  c.fillStyle = '#2a2234'; c.fillRect(x - 9, yTop - 9, 18, 4);
  c.fillStyle = '#d6b49a'; c.strokeStyle = '#7a5040'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(x, yTop, 7, 5.5, 0, 0, 7); c.fill(); c.stroke();
  const sp = open ? 4 : 1.5; c.beginPath(); c.moveTo(x - 5, yTop + 2); c.lineTo(x - 3 - sp, yTop + 10); c.lineTo(x - 1 - sp, yTop + 10); c.lineTo(x - 2, yTop + 3); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x + 4, yTop + 2); c.lineTo(x + 2 + sp, yTop + 10); c.lineTo(x + 4 + sp, yTop + 10); c.lineTo(x + 6, yTop + 2); c.fill(); c.stroke();
  c.restore();
}
const DROP = 1000, LIFT = 700;
function drawPlace(c) {
  if (!hand) return; const a = G.time - hand.t0, land = hand.y - hand.bh + 3;
  if (a < DROP) { const k = a / DROP, e = 1 - Math.pow(1 - k, 3), y = -hand.bh - 20 + (land + hand.bh + 20) * e - Math.sin(k * Math.PI) * 4;
    c.drawImage(hand.img, hand.x - hand.bw / 2, y, hand.bw, hand.bh); drawHand(c, hand.x, y + 2, false); return; }
  const k = (a - DROP - 200) / LIFT; if (k >= 1) { hand = null; return; }
  drawHand(c, hand.x, land + 2 - (k > 0 ? (land + 60) * k * k : 0), true);
}
// Whether the DM will set the boss down this fight: then the boss is kept off the board from the very start
// (o.unplaced: not drawn, though in the fight in every other way) until the hand puts it down at the first round.
B.willPlaceBoss = () => !!(on() && B.boss && B.firstTry && B.bossUnit && !G.fast && !G.auto);
B.placeBoss = async function () {
  const bo = B.bossUnit; if (!bo) return;
  try {
    if (!on() || bo.down || bo.gone) return;
    for (let i = 0; i < 10 && bo.px == null; i++) await G.sleep(30);
    if (bo.px == null) return;
    const sz = B.pieceSize(bo);
    hand = { img: B.piece(bo.sprite, 3), bw: 20 * sz, bh: 32 * sz, t0: G.time, x: bo.px, y: bo.py }; bo.unplaced = true;
    G.audio.sfx('select'); await G.sleep(DROP);
  } finally { bo.unplaced = false; }   // whatever happens, the boss ends up on the board
  B.shakeT = G.time; B.shakeAmp = 3; G.audio.sfx('hit');
  if (B.spark) for (let i = 0; i < 3; i++) B.spark(hand ? hand.x + (i - 1) * 6 : bo.px, bo.py, '#c8b890', 8, 30, 500, 10);
  await G.sleep(250);
};

// the order over the board: the candle's dimming, then the conditions on the figures, then the dice on top
const ib = B.isoBoard; B.isoBoard = function (c) { const r = ib.apply(this, arguments);
  if (on() && G.opts.tablefx !== false) { drawLamp(c); drawConds(c); drawDice(c); }
  if (hand) drawPlace(c);
  return r; };
})();
