"""Checks that the region map (src/worldmap.js, Menu.WORLDMAP) agrees with the ground: for every exit or door out of a
   town or open country to another place on the map, the side of the map it is on points the same way as that place
   lies on the region map (within a right angle). Dungeons' own stairs back up are not checked: you leave the way you
   came in. Run: python3 tools/regiontest.py"""
import asyncio, json, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = r"""(() => {
  G.newGame(); const { WORLD, PARENT } = Menu.WORLDMAP, spot = id => WORLD[id] ? id : (PARENT[id] && WORLD[PARENT[id]] ? PARENT[id] : null);
  const out = [], fails = [];
  for (const id in G.D.maps) { if (!WORLD[id] || !/^(town|city|wild)$/.test(WORLD[id][2])) continue;
    const d = G.D.maps[id], w = d.rows[0].length, h = d.rows.length;
    for (const k in (d.things || {})) for (const t of [].concat(d.things[k])) {
      const to = t.type === 'warp' ? t.to : null; if (!to) continue; const b = spot(to); if (!b || b === id) continue;
      let pos = null; for (let y = 0; y < h && !pos; y++) { const x = d.rows[y].indexOf(k); if (x >= 0) pos = [x, y]; } if (!pos) continue;
      const vx = (pos[0] - (w - 1) / 2) / w, vy = (pos[1] - (h - 1) / 2) / h, mx = WORLD[b][0] - WORLD[id][0], my = WORLD[b][1] - WORLD[id][1];
      const dot = vx * mx + vy * my; out.push(id + '->' + to); if (dot <= 0) fails.push(id + ' -> ' + to + ': exit at ' + pos + ' of ' + w + 'x' + h + ', but the map has it ' + (Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'east' : 'west') : (my > 0 ? 'south' : 'north')));
    } }
  return JSON.stringify({ checked: out.length, fails });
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
    print('exits checked:', r['checked'], '| FAILS:', len(r['fails']), '| page errors:', errs)
    raise SystemExit(1 if r['fails'] or errs else 0)
asyncio.run(main())
