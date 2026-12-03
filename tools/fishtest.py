"""Checks the fishing spots (src/pastimes.js): every map where fishing is allowed (D.fishWhere) gets one rod on each
   body of water (or ice, up north) of 12 squares or more; each rod stands on dry, walkable ground beside that water, can be walked up to
   from a way in (once its foes are beaten and its obstacles cleared), and does not cut off any ground; it sits in the same place every time the map loads. Facing the rod
   starts the fishing game and casts into the water; facing plain water does nothing. Run: python3 tools/fishtest.py"""
import asyncio, json, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = r"""(async () => {
  G.newGame(); Object.assign(G.S.flags, { tut: 1, joined: 1, chapter: 5 }); G.fast = true; G.autoPick = null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = {}, fails = [];
  for (const id of Object.keys(G.D.fishWhere)) {
    if (!G.D.maps[id]) { fails.push(id + ': not a map'); continue; }
    Field.load(id); const m = Field.map, W = m.w, H = m.h, wet = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (m.t[y][x] === 'water' || m.t[y][x] === 'ice');
    const spots = Field.fishSpots().map(th => [th.x, th.y, th.dir, th.def.water]);
    Field.load(id); const again = JSON.stringify(Field.fishSpots().map(th => [th.x, th.y, th.dir, th.def.water]));
    if (again !== JSON.stringify(spots)) fails.push(id + ': spots move between loads');
    // bodies of water
    const mark = new Int32Array(W * H).fill(-1), sizes = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!wet(x, y) || mark[y * W + x] >= 0) continue; let n = 0; const q = [[x, y]]; mark[y * W + x] = sizes.length;
      while (q.length) { const [cx, cy] = q.pop(); n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (wet(nx, ny) && mark[ny * W + nx] < 0) { mark[ny * W + nx] = sizes.length; q.push([nx, ny]); } } } sizes.push(n); }
    const big = sizes.map((n, i) => n >= 12 ? i : -1).filter(i => i >= 0);
    const covered = new Set();
    for (const [x, y, dir, wv] of spots) {
      if (wet(x, y) || (G.D.tiles[m.t[y][x]] || {}).solid) fails.push(id + ': rod at ' + x + ',' + y + ' is not on dry ground');
      if (!wv || !wet(wv[0], wv[1])) fails.push(id + ': rod at ' + x + ',' + y + ' casts onto dry ground'); else covered.add(mark[wv[1] * W + wv[0]]);
      // can a hero stand next to it, reached from a way in?
      const seen = new Set(), q = m.things.filter(t => t.def.type === 'warp').map(t => [t.x, t.y]); q.forEach(p => seen.add(p + ''));
      // (foes, puzzle pieces and obstacles that can be cleared count as passable: the ground behind them opens up later)
      const clearable = t => /^(foe|roamer)$/.test(t.def.type) || t.def.pz || (t.def.type === 'obj' && (t.def.script || t.def.abil)) || t.def.if || t.def.unless || t.def.wander || t.def.ambient;
      const free = (a, b) => a >= 0 && b >= 0 && a < W && b < H && (m.things.some(t => t.def.type === 'warp' && t.x === a && t.y === b) ||
        (!(G.D.tiles[m.t[b][a]] || {}).solid && !m.things.some(t => t.x === a && t.y === b && Field.isSolid(t) && !clearable(t))));
      while (q.length) { const [a, b] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [a + dx, b + dy]; if (seen.has(k + '') || !free(k[0], k[1])) continue; seen.add(k + ''); q.push(k); } }
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has([x + dx, y + dy] + ''))) fails.push(id + ': rod at ' + x + ',' + y + ' cannot be walked up to');
    }
    for (const i of big) if (!covered.has(i)) fails.push(id + ': a body of ' + sizes[i] + ' water squares has no rod');
    if (spots.length > big.length) fails.push(id + ': more rods than bodies of water');
    out[id] = spots.length + '/' + big.length;
  }
  // playing it: facing water does nothing; facing the rod starts the game, casting where the rod points
  const id = Object.keys(G.D.fishWhere).find(k => { Field.load(k); return Field.fishSpots().length; });
  await Field.enter(id, null, { noFade: true, noSave: true }); await wait(100);
  const pole = Field.fishSpots()[0], m = Field.map;
  const water = (() => { for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) for (const [dx, dy, d] of [[1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down'], [0, -1, 'up']]) if (m.t[y][x] !== 'water' && !Field.blocked(x, y) && m.t[y + dy][x + dx] === 'water' && !Field.thingsAt(x + dx, y + dy).length && Math.abs(x - pole.x) + Math.abs(y - pole.y) > 3) return [x, y, d]; })();
  if (water) { Object.assign(Field.p, { x: water[0], y: water[1], tx: water[0], ty: water[1], dir: water[2], moving: false }); Field.interact(); await wait(300); if (Field.fishState.on) fails.push('facing plain water started fishing'); }
  const side = [[1, 0, 'left'], [-1, 0, 'right'], [0, 1, 'up'], [0, -1, 'down']].find(([dx, dy]) => !Field.blocked(pole.x + dx, pole.y + dy));
  Object.assign(Field.p, { x: pole.x + side[0], y: pole.y + side[1], tx: pole.x + side[0], ty: pole.y + side[1], dir: side[2], moving: false });
  Field.interact(); await wait(400);
  const F = Field.fishState;
  if (!F.on) fails.push('facing the rod did not start fishing');
  else { if (F.x !== pole.def.water[0] || F.y !== pole.def.water[1]) fails.push('the line went to ' + F.x + ',' + F.y + ', not ' + pole.def.water); if (pole.def.gfx.indexOf('bare') < 0) fails.push('the rod stayed on its stand'); }
  for (let i = 0; i < 40 && F.on; i++) { G.press('b'); await wait(150); }
  if (F.on) fails.push('could not stop fishing'); if (pole.def.gfx.indexOf('bare') >= 0) fails.push('the rod did not go back on its stand');
  for (let i = 0; i < 20 && (G.busy || G.modals.length); i++) { G.press('a'); await wait(150); }
  return JSON.stringify({ out, fails, tried: id });
})()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.add_init_script('window.__NO_TITLE = true;')
        await pg.goto('file://' + os.path.join(ROOT, 'dist', 'index.html')); await pg.wait_for_timeout(300)
        r = json.loads(await pg.evaluate(JS)); await b.close()
    for f in r['fails']: print('FAIL', f)
    print('rods / bodies of water:', ', '.join(k + ' ' + v for k, v in r['out'].items()))
    print('played at', r['tried'], '| FAILS:', len(r['fails']), '| page errors:', errs)
    raise SystemExit(1 if r['fails'] or errs else 0)
asyncio.run(main())
