/* The way from one map to the next (Field.enter): an ink wash that spreads and lifts, or a circle of candlelight that
   closes on the party, snuffs out, and opens on the new place. Option 'trans': 'ink' (default), 'candle' or 'plain'
   (the old fade). Other fades (scenes, fights) keep the plain fade. Any plain fade back in also clears the overlay,
   so the screen can never be left inked over. */
(function () {
let ov = null, oc = null, cover = 0, mode = 'ink';
const H = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
let blots = null;
function canvas() {
  if (ov && ov.parentNode === UI.root) return;
  ov = document.createElement('canvas'); ov.className = 'transfx'; ov.width = G.W; ov.height = G.H; UI.root.appendChild(ov); oc = ov.getContext('2d');
}
function newBlots() { const s = Math.floor(Math.random() * 1e6); blots = Array.from({ length: 14 }, (_, i) => ({ x: (H(i + s, 7) % 1000) / 1000 * G.W, y: (H(7, i + s) % 1000) / 1000 * G.H, d: (H(i + s, i) % 1000) / 1000 * 0.45, r: 0.6 + (H(i + s, 3) % 100) / 100 * 0.6, w: H(i, s) % 7 })); }
function here() { const p = Field.p; if (!p || !Field.view) return [G.W / 2, G.H / 2]; return [(p.x + (p.tx - p.x) * p.t) * 16 - Field.view[0] + 8, (p.y + (p.ty - p.y) * p.t) * 16 - Field.view[1] + 6]; }
function paint(u, out) {   // u: 0 clear .. 1 covered
  oc.clearRect(0, 0, G.W, G.H); if (u <= 0) return;
  if (mode === 'ink') {
    for (const b of blots) { const k = Math.max(0, Math.min(1, (u - b.d * (out ? 1 : 0.6)) / (1 - b.d * 0.6))); if (!k) continue; const R = k * k * 260 * b.r;
      const g = oc.createRadialGradient(b.x, b.y, R * 0.5, b.x, b.y, R); g.addColorStop(0, '#110b12'); g.addColorStop(0.8, 'rgba(24,15,21,.94)'); g.addColorStop(1, 'rgba(70,45,45,0)'); oc.fillStyle = g; oc.beginPath();
      for (let a = 0; a <= 6.3; a += 0.25) { const rr = R * (0.9 + Math.sin(a * (4 + b.w % 3) + b.x) * 0.06 + Math.sin(a * 9 + b.y) * 0.03); oc.lineTo(b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr); } oc.fill(); }
    if (u > 0.97) { oc.fillStyle = '#110b12'; oc.fillRect(0, 0, G.W, G.H); }
  } else {
    const [px, py] = here(), R = (1 - u) * 260;
    oc.fillStyle = '#0d0a10'; oc.beginPath(); oc.rect(0, 0, G.W, G.H); if (R > 0) { oc.moveTo(px + R, py); oc.arc(px, py, R, 0, Math.PI * 2); } oc.fill('evenodd');
    if (R > 1) { const g = oc.createRadialGradient(px, py, Math.max(0, R - 26), px, py, R); g.addColorStop(0, 'rgba(255,190,90,0)'); g.addColorStop(1, 'rgba(255,170,70,.28)'); oc.fillStyle = g; oc.beginPath(); oc.arc(px, py, R, 0, 7); oc.fill(); }
    if (out && u > 0.82 && u < 0.99) { const f = (u - 0.82) / 0.17; oc.fillStyle = 'rgba(255,214,120,' + (1 - f).toFixed(2) + ')'; oc.beginPath(); oc.ellipse(px, py - 2, 1.6 * (1 - f) + 0.3, 3 * (1 - f) + 0.5, 0, 0, 7); oc.fill(); }
    if (out && u >= 0.99) { oc.strokeStyle = 'rgba(180,170,180,.5)'; oc.lineWidth = 0.8; oc.beginPath(); for (let i = 0; i < 10; i++) oc.lineTo(px + Math.sin(i * 0.9 + performance.now() / 200) * 2, py - 2 - i * 1.6); oc.stroke(); }
  }
}
function clear() { cover = 0; if (oc) oc.clearRect(0, 0, G.W, G.H); }
UI.warpFade = async function (out, ms) {
  // coming in while the plain black fade is still up (something faded out the old way): lift that one instead
  if (!out && UI.fader && UI.fader.style.opacity === '1') { clear(); return UI.fade(false, ms); }
  const o = G.opts.trans || 'ink';
  if (o === 'plain' || G.fast || !UI.root) return UI.fade(out, ms);
  canvas(); mode = o; if (out) newBlots(); else if (!blots) newBlots();
  const dur = 340, from = cover, to = out ? 1 : 0, t0 = performance.now();
  await new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / dur); cover = from + (to - from) * (k * k * (3 - 2 * k)); paint(cover, out); if (k < 1) requestAnimationFrame(step); else res(); }; step(); });
  if (out) await G.sleep(mode === 'candle' ? 160 : 60); else clear();
};
// the menus' look: the DM's notebook (default) or the classic blue windows
G.applyLook = () => document.body.classList.toggle('nb', G.opts.menus !== 'classic');
const lo = G.loadOpts; G.loadOpts = function () { const r = lo.apply(this, arguments); G.applyLook(); return r; }; G.applyLook();
const fade0 = UI.fade; UI.fade = function (out) { if (!out) clear(); return fade0.apply(this, arguments); };
})();
