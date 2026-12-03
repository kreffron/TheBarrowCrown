"""Checks that coming back to a saved game shows the game, not a black screen: make a save, reload the page as a
   player would, then take Continue (and Load Game) from the title, with each transition style (ink, candle, plain),
   on a computer and on a phone. The black fade must be gone and the field drawn. Run: python3 tools/continuetest.py"""
import asyncio, json, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'dist', 'index.html')
async def run(b, touch, trans, how, fails):
    ctx = await b.new_context(**(dict(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True) if touch else dict(viewport={'width': 1280, 'height': 800})))
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    await pg.goto(URL); await pg.wait_for_timeout(1200)
    await pg.evaluate("""(async t => { localStorage.clear(); G.opts.trans = t; G.saveOpts(); G.newGame(); Object.assign(G.S.flags, { tut: 1, joined: 1, chapter: 2, 'cs.out': 1 });
      G.fast = true; await Field.enter('brackenford', 'from_vale', { noFade: true, noSave: true }); G.fast = false; G.save(1); })(%s)""" % json.dumps(trans))
    await pg.reload(); await pg.wait_for_timeout(1500)
    press = (lambda: pg.tap('#pad [data-btn=a]')) if touch else (lambda: pg.keyboard.press('z'))
    if how == 'load': await pg.keyboard.press('ArrowDown') if not touch else await pg.tap('#pad [data-btn=down]'); await pg.wait_for_timeout(200)
    await press(); await pg.wait_for_timeout(700)
    if how == 'load': await press(); await pg.wait_for_timeout(700)
    await pg.wait_for_timeout(2500)
    st = await pg.evaluate("""JSON.stringify({ scene: G.scene, map: Field.map && Field.map.id, fade: +getComputedStyle(document.getElementById('fade')).opacity,
      ink: (() => { const c = document.querySelector('canvas.transfx'); return c ? +getComputedStyle(c).opacity : 0; })(), px: [...G.ctx.getImageData(160, 120, 1, 1).data].slice(0, 3).reduce((a, b) => a + b, 0) })""")
    s = json.loads(st); tag = ('phone' if touch else 'desk') + '/' + trans + '/' + how
    if s['scene'] != 'field' or s['map'] != 'brackenford': fails.append(tag + ': did not arrive (' + st + ')')
    elif s['fade'] > 0.05: fails.append(tag + ': the black fade is still up (' + st + ')')
    elif s['px'] < 30: fails.append(tag + ': the field is not drawn (' + st + ')')
    if errs: fails.append(tag + ': page errors ' + ' | '.join(errs))
    await ctx.close(); return tag
async def main():
    fails, done = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for touch in (False, True):
            for trans in ('ink', 'candle', 'plain'):
                for how in ('continue', 'load'):
                    done.append(await run(b, touch, trans, how, fails))
        await b.close()
    for f in fails: print('FAIL', f)
    print('checked:', len(done), '| FAILS:', len(fails))
    raise SystemExit(1 if fails else 0)
asyncio.run(main())
