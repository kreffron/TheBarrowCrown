/* ---------- errands: quests that ask for a number of something ----------
   Found from the game's own turn-in checks: any script branch guarded by item.X>=N under q.Q=S is an errand (bring N of X
   while quest Q is at stage S), handed in to whoever says the lines in that script. From that:
   - the Journal shows a live count under the quest ("Palecaps: 2 of 3") and, once the set is whole, who takes it and where;
   - picking one up says the count ("Got Palecap (2 of 3)"); finishing a set, however it was finished (a pickup, a chest,
     battle spoils), gets a chime and a longer message naming where to take it, shown once the field is quiet;
   - G.errands.marks(mapId) lists the people with a quest mark over their head on a map (the same "!" the field draws),
     for the area map, which also marks doors with such a person behind them. */
(function () {
  const E = G.errands = {};
  const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const PLURAL = { seedgrain: 'Seed-grain sacks' };
  E.word = n => WORD[n] || String(n);
  E.plural = id => PLURAL[id] || (G.D.items[id] || {}).plural || ((G.D.items[id] || {}).name || id).replace(/([^s])$/, '$1s');

  // the speaker of a script: the first 'say' that is not one of the heroes or the Dungeon Master
  const speaker = (script, d) => {
    const party = new Set(Object.values(G.D.classes || {}).map(c => c.name).concat(['The Dungeon Master'])); let n = null;
    const walk = x => { if (n || !Array.isArray(x)) return; if (x[0] === 'say' && typeof x[1] === 'string' && x[1] && !party.has(x[1])) { n = x[1]; return; } x.forEach(walk); };
    walk(script); return n || (d.sprite ? d.sprite[0].toUpperCase() + d.sprite.slice(1) : 'someone');
  };
  let index = null;
  E.index = function () {
    if (index) return index; index = []; const seen = new Set();
    for (const [mid, m] of Object.entries(G.D.maps || {})) for (const [ch, d] of Object.entries(m.things || {})) {
      if (!d || !d.script) continue;
      const runs = new Set();
      const walk = (s, conds) => {
        if (!Array.isArray(s)) return;
        if (typeof s[0] === 'string') {
          if (s[0] === 'if' && typeof s[1] === 'string') {
            const all = conds.concat([s[1]]).join('&'), it = /(?:^|&)item\.(\w+)>=(\d+)/.exec(s[1]), q = /(?:^|&)q\.(\w+)=(\d+)(?:&|$)/.exec(all);
            if (it && q && !seen.has(q[1] + ':' + q[2])) { seen.add(q[1] + ':' + q[2]); index.push({ q: q[1], stage: +q[2], item: it[1], need: +it[2], map: mid, ch, who: speaker(d.script, d) }); }
            walk(s[2], conds.concat([s[1]])); walk(s[3], conds);
          } else if (s[0] === 'topics' || s[0] === 'choice') (s[3] || []).forEach(o => { if (Array.isArray(o)) walk(o[1], o[2] ? conds.concat([o[2]]) : conds); });
          else if (s[0] === 'run' && G.D.scripts && G.D.scripts[s[1]] && !runs.has(s[1])) { runs.add(s[1]); walk(G.D.scripts[s[1]], conds); }
          return;
        }
        s.forEach(x => walk(x, conds));
      };
      walk(d.script, []);
    }
    return index;
  };
  // the errand a quest is on now, if any; and the one an item counts toward
  E.forQuest = q => E.index().find(e => e.q === q && (G.flag('q.' + e.q) || 0) === e.stage) || null;
  E.forItem = id => E.index().find(e => e.item === id && (G.flag('q.' + e.q) || 0) === e.stage) || null;
  // "Odo's Sundries, in Brackenford": a room whose doors all lead to one place is in that place
  E.place = function (mid) {
    const M = G.D.maps[mid]; if (!M) return '';
    const outs = new Set(Object.values(M.things || {}).filter(d => d && d.type === 'warp' && d.to && d.to !== mid).map(d => d.to));
    const up = outs.size === 1 ? G.D.maps[[...outs][0]] : null;
    return M.name + (up && up.name && up.name !== M.name ? ', in ' + up.name : '');
  };
  E.doneText = e => {
    const pl = E.place(e.map), at = / in |'s /.test(pl) || (G.D.maps[e.map] || {}).indoor ? ' at ' : ' in ';
    return 'That is all ' + E.word(e.need) + '. Take them to ' + e.who + at + pl + '.';
  };
  E.countLine = function (e) {
    const have = Math.min(G.has(e.item), e.need);
    return '<div class="qcount"><b>' + UI.esc(E.plural(e.item)) + ': ' + have + ' of ' + e.need + '</b>' +
      (have >= e.need ? '<br>' + UI.esc(E.doneText(e)) : '') + '</div>';
  };

  // finishing a set, by any road: noticed in G.give, said once the field is quiet (after a battle, a chest, a scene)
  const pending = [];
  const give0 = G.give;
  G.give = function (id, n = 1) {
    const e = n > 0 ? E.forItem(id) : null, before = e ? G.has(id) : 0;
    const r = give0.apply(this, arguments);
    if (e && before < e.need && G.has(id) >= e.need && !E.quiet) pending.push(e);
    return r;
  };
  setInterval(() => {
    if (!pending.length || G.fast) { if (G.fast) pending.length = 0; return; }
    if (!Field.map || G.busy || (G.modals && G.modals.length) || (typeof B !== 'undefined' && B.active)) return;
    const e = pending.shift(); if (!E.forItem(e.item) || G.has(e.item) < e.need) return;
    G.audio.sfx('quest'); UI.toast(E.doneText(e), 6000);
  }, 300);

  // picking one up says the count; the last one of a set says where to go (with the chime)
  Field.pickup = function (th) {
    const d = th.def, n = d.n || 1, it = G.D.items[d.item], e = E.forItem(d.item), before = G.has(d.item);
    G.setFlag('x.' + th.key); E.quiet = true; try { G.give(d.item, n); } finally { E.quiet = false; }
    const got = 'Got ' + it.name + (n > 1 ? ' ×' + n : '');
    if (e && before < e.need && G.has(d.item) >= e.need) { G.audio.sfx('quest'); UI.toast(got + '. ' + E.doneText(e), 6000); }
    else { G.audio.sfx('item'); UI.toast(got + (e && G.has(d.item) < e.need ? ' (' + G.has(d.item) + ' of ' + e.need + ')' : '')); }
  };

  // a soft glint on things lying about to be picked up: every couple of seconds, each on its own beat, a small
  // four-pointed star swells and fades over it
  const at0 = Field.afterThings;
  Field.afterThings = function (c, cx, cy) {
    if (at0) at0.apply(this, arguments);
    const m = Field.map; if (!m || G.opts.sparkle === false) return;
    const t = G.time || performance.now();
    for (const th of m.things) {
      if (th.def.type !== 'pickup' || !Field.visible(th)) continue;
      const seed = (th.x * 7919 + th.y * 104729) % 1000, ph = ((t + seed * 2.3) % 2600) / 2600;
      if (ph > 0.28) continue;
      const k = Math.sin(ph / 0.28 * Math.PI), x = Math.round(th.x * 16 - cx) + 4 + (seed % 9), y = Math.round(th.y * 16 - cy) + 2 + (seed % 5), r = 1 + k * 3.2;
      c.save(); c.globalAlpha = 0.35 + k * 0.6; c.fillStyle = '#fff6c8';
      c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.28, y - r * 0.28); c.lineTo(x + r, y); c.lineTo(x + r * 0.28, y + r * 0.28);
      c.lineTo(x, y + r); c.lineTo(x - r * 0.28, y + r * 0.28); c.lineTo(x - r, y); c.lineTo(x - r * 0.28, y - r * 0.28); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.fillRect(x - 0.5, y - 0.5, 1, 1); c.restore();
    }
  };

  // who on a map has a quest mark over their head (people only; signs keep theirs to the field)
  E.marks = function (mid) {
    const M = G.D.maps[mid]; if (!M) return [];
    const out = [];
    for (const [ch, d] of Object.entries(M.things || {})) {
      if (!d || d.type !== 'npc' || (d.if && !G.cond(d.if))) continue;
      const k = Field.questMark({ def: d, key: mid + '.' + ch }); if (k) out.push({ ch, kind: k });
    }
    return out;
  };
})();
