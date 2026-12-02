/* Day and night. A 24-minute clock, one minute to the hour, that runs only while you are walking about (not in fights,
   menus or talk): daybreak 1.5 minutes (05:00-06:30), day 15 (06:30-21:30), dusk 1.5 (21:30-23:00), night 6 (23:00-05:00).
   G.S.clock holds the minutes into the day, counted from daybreak. Resting at an inn or camp wakes you at daybreak;
   a story scene can set the hour with ['time', 'dawn'|'day'|'dusk'|'night']. Outdoors only: indoors, dungeons and caves
   have no sky. Night is a cool blue with lit windows, glowing lamps, a lantern round the party and fireflies in the
   green; dusk is amber-rose and daybreak pink-gold. A fight outdoors at night takes the night backdrop. */
(function () {
  const DAY = 24, DAWN = 1.5, DAYLEN = 15, DUSK = 1.5;        // minutes; the night is what is left (6)
  const START = { dawn: 0, day: 4, dusk: DAWN + DAYLEN, night: DAWN + DAYLEN + DUSK + 0.5 };
  G.clock = () => { const S = G.S; if (!S) return START.day; if (S.clock == null) S.clock = START.day; return ((S.clock % DAY) + DAY) % DAY; };
  G.setTime = k => { if (G.S && START[k] != null) G.S.clock = START[k]; };
  G.dawn = () => G.setTime('dawn');
  // how dark it is (0 day .. 1 night) and how warm the light is, and which part of the day
  G.sky = () => { const t = G.clock();
    if (t < DAWN) { const u = t / DAWN; return { phase: 'dawn', k: 1 - u, warm: Math.sin(Math.PI * u), tint: [255, 200, 214] }; }
    if (t < DAWN + DAYLEN) return { phase: 'day', k: 0, warm: 0 };
    if (t < DAWN + DAYLEN + DUSK) { const u = (t - DAWN - DAYLEN) / DUSK; return { phase: 'dusk', k: u, warm: Math.sin(Math.PI * u), tint: [240, 146, 96] }; }
    return { phase: 'night', k: 1, warm: 0 }; };
  G.isNight = () => G.opts.daynight !== false && G.sky().k > 0.6;   // with day and night off, it is always day
  G.hourText = () => { const h = (G.clock() + 5) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; };
  // the clock runs while you walk about
  const up0 = Field.update; Field.update = function (dt) { const r = up0.apply(this, arguments);
    if (G.S && G.scene === 'field' && !(G.modals && G.modals.length) && !Field.cutscene && dt > 0 && dt < 500) G.S.clock = G.clock() + dt / 60000;
    return r; };
  const NIGHT = [64, 78, 136], hsh = (x, y) => (Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 0);
  Field.skyFx = function (c, cx, cy, px, py) {
    const m = Field.map; if (!m || m.indoor || m.def.dark || m.def.night || G.opts.daynight === false) return;
    const s = G.sky(), k = s.k; if (k <= 0.001 && !s.warm) return;
    // the light: day white toward night blue, warmed through dusk and daybreak; pale ground (sand, stone) a shade darker
    const pale = /sand|stone|cobble|snow/.test(m.def.ground || '') ? 0.86 : 1;
    const col = [0, 1, 2].map(i => { let v = 255 + (NIGHT[i] - 255) * k; if (s.warm) v += (s.tint[i] - v) * s.warm * 0.7; return Math.round(v * (1 - (1 - pale) * k)); });
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(' + col.join(',') + ')'; c.fillRect(0, 0, G.W, G.H); c.restore();
    if (s.warm > 0.05) { const g = c.createLinearGradient(0, 0, 0, G.H), dawn = s.phase === 'dawn';   // a low sun: light from the east at daybreak, the west at dusk
      const lg = dawn ? c.createLinearGradient(G.W, 0, 0, G.H) : c.createLinearGradient(0, 0, G.W, G.H);
      lg.addColorStop(0, 'rgba(' + (dawn ? '255,214,150' : '255,140,70') + ',' + (0.22 * s.warm) + ')'); lg.addColorStop(0.6, 'rgba(255,170,110,0)');
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = lg; c.fillRect(0, 0, G.W, G.H); c.restore(); }
    if (k < 0.05) return;
    const t = G.time, glow = (x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
    c.save(); c.globalCompositeOperation = 'lighter';
    if (m.winTiles == null) { m.winTiles = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (/^(window|stonewin)$/.test(m.t[y][x])) m.winTiles.push([x, y]); }
    for (const [x, y] of m.winTiles) { const sx = x * 16 - cx + 8, sy = y * 16 - cy + 8; if (sx < -40 || sx > G.W + 40 || sy < -40 || sy > G.H + 40) continue;
      const f = 0.9 + Math.sin(t / 700 + x * 3 + y) * 0.06; glow(sx, sy, 9, '255,200,110', 0.75 * k * f); glow(sx, sy + 14, 26, '255,170,80', 0.32 * k * f); }
    if (Field.drawGlow && Field.lightsInView) Field.drawGlow(c, Field.lightsInView(cx, cy), 0.75 * k);
    if (!Field.hideP) glow(px, py, 46, '255,190,120', 0.26 * k);            // the party's lantern
    c.restore();
    if (G.fast || !(/forest/.test(m.def.bg || '') || m.def.ground === 'grass')) return;
    c.save(); c.globalCompositeOperation = 'lighter';                         // fireflies in the green
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, bx = (hsh(i, 1) % G.W) + Math.sin(t / 2100 + a) * 18, by = (hsh(i, 2) % G.H) + Math.cos(t / 1700 + a) * 12, on = Math.max(0, Math.sin(t / 600 + a * 3)) * k; if (on <= 0.05) continue;
      glow(bx, by, 5, '210,255,140', 0.8 * on); c.fillStyle = 'rgba(240,255,190,' + on + ')'; c.fillRect(bx, by, 1, 1); }
    c.restore();
  };
})();
