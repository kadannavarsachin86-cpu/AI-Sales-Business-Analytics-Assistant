/* SalesPilot global effects (v12) - injected ONCE into the Streamlit page.
   - buttons: anticipation (press squash) -> release stretch -> settle, + sparkles
   - "Add to cart": the product flies to the menu on an ARC, stretching with its speed; the menu pill bounces on arrival
   - alerts: success/info pop in with overshoot, errors SHAKE (exaggerated) + haptic buzz on phones
   - confetti / celebrate for orders and registration
   - tags cards + new elements so the CSS can stagger-animate them (mount animations only play once)           */
(function () {
  if (window.__spFX && window.__spFX.v >= 13) return;
  const D = document, TAU = Math.PI * 2, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BTN = 'button[data-testid^="stBaseButton"],.stButton button,.stDownloadButton button,[data-testid="stFormSubmitButton"] button';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const inOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- overlay canvas; the loop only runs while something is moving ---------- */
  let cv, cx, W = 0, H = 0, parts = [], fly = [], raf = 0, last = 0;
  function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function ensure() { if (cv && cv.isConnected) return; cv = D.createElement('canvas'); cv.id = 'sp-fx-canvas'; cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000'; D.body.appendChild(cv); cx = cv.getContext('2d'); size(); addEventListener('resize', size); }
  function kick() { ensure(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function star(x, y, R, r) { cx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, d = i % 2 ? r : R; cx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } cx.closePath(); cx.fill(); }
  function burst(x, y, n, o) {
    o = o || {}; if (reduce) return;
    for (let i = 0; i < n; i++) {
      const dir = o.dir != null ? o.dir + (Math.random() - .5) * (o.spread || 6.28) : Math.random() * TAU, s = (o.speed || 200) * (.4 + Math.random() * .8), col = o.c ? o.c[(Math.random() * o.c.length) | 0] : '#fff';
      parts.push({ x, y, vx: Math.cos(dir) * s, vy: Math.sin(dir) * s, l: 1, dec: o.dec || 1.6, g: o.g == null ? 420 : o.g, r: (o.r || 3) * (.6 + Math.random() * .8), c: col, k: o.k || 'star', rot: Math.random() * TAU, vr: (Math.random() - .5) * 12 });
    }
    kick();
  }
  function loop(ts) {
    raf = 0; const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; cx.clearRect(0, 0, W, H);
    for (const p of parts) { p.vy += p.g * dt; p.vx *= .995; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= p.dec * dt; p.rot += p.vr * dt; cx.save(); cx.globalAlpha = clamp(p.l * 1.5); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c; if (p.k === 'star') star(0, 0, p.r * 2.1, p.r * .6); else if (p.k === 'conf') cx.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); else { cx.beginPath(); cx.arc(0, 0, p.r, 0, TAU); cx.fill(); } cx.restore(); }
    parts = parts.filter(p => p.l > 0 && p.y < H + 40);
    for (const f of fly) {                                    // flying product: ARC (quadratic bezier), slow-in/slow-out, stretch along velocity
      f.t += dt / f.dur; const u = clamp(f.t), e = inOut(u), q = 1 - e, pos = (e2) => { const a = 1 - e2; return [a * a * f.a[0] + 2 * a * e2 * f.c[0] + e2 * e2 * f.b[0], a * a * f.a[1] + 2 * a * e2 * f.c[1] + e2 * e2 * f.b[1]]; };
      const [x, y] = pos(e), [x2, y2] = pos(Math.min(1, inOut(Math.min(1, u + .02)))), ang = Math.atan2(y2 - y, x2 - x), sp = Math.hypot(x2 - x, y2 - y), st = 1 + clamp(sp / 14) * .9;
      f.trail.push([x, y]); if (f.trail.length > 9) f.trail.shift(); f.trail.forEach((t, i) => { cx.fillStyle = `rgba(236,72,153,${i / 22})`; cx.beginPath(); cx.arc(t[0], t[1], 3 + i * .5, 0, TAU); cx.fill(); });
      cx.save(); cx.translate(x, y); cx.rotate(ang); cx.scale(st, 1 / st * (1 - .15 * (1 - u) * 0)); const g = cx.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#7c3aed'); g.addColorStop(1, '#ec4899'); cx.fillStyle = g; cx.shadowColor = 'rgba(236,72,153,.6)'; cx.shadowBlur = 14; cx.beginPath(); cx.arc(0, 0, 12 * (1 - .35 * u), 0, TAU); cx.fill(); cx.shadowBlur = 0; cx.restore();
      cx.font = '14px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(f.glyph, x, y + 1);
      if (u >= 1 && !f.done) { f.done = 1; f.cb && f.cb(); }
    }
    fly = fly.filter(f => !f.done);
    if (parts.length || fly.length) raf = requestAnimationFrame(loop); else cx.clearRect(0, 0, W, H);
  }

  /* ---------- squash & stretch helpers ---------- */
  const REL = [{ transform: 'scale(.94,.86)' }, { transform: 'scale(1.09,1.14)', offset: .36 }, { transform: 'scale(.97,.98)', offset: .68 }, { transform: 'scale(1.01)', offset: .86 }, { transform: 'none' }];
  function bounce(el, strong) { if (!el || reduce) return; el.animate(strong ? [{ transform: 'scale(1)' }, { transform: 'scale(.86,.8)', offset: .18 }, { transform: 'scale(1.2,1.26)', offset: .42 }, { transform: 'scale(.95,.96)', offset: .68 }, { transform: 'none' }] : REL, { duration: strong ? 560 : 420, easing: 'cubic-bezier(.3,.7,.3,1)' }); }
  function shake(el) { if (!el || reduce) { return; } el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-14px) rotate(-.6deg)' }, { transform: 'translateX(12px) rotate(.5deg)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.6,.4,1)' }); try { navigator.vibrate && navigator.vibrate([35, 30, 35]); } catch (e) { /* no haptics */ } }
  function popIn(el) { if (!el || reduce) return; el.animate([{ opacity: 0, transform: 'translateY(10px) scale(.92,1.1)' }, { opacity: 1, transform: 'translateY(-2px) scale(1.035,.97)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1)' }); }

  /* ---------- buttons: press = anticipation, release = stretch + settle ---------- */
  let held = null;
  D.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest(BTN); if (!b || b.disabled || reduce) return; held = b; b.__h && b.__h.cancel(); b.__h = b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94,.86)' }], { duration: 90, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }); }, true);
  const release = () => { if (!held) return; const b = held; held = null; b.__h && b.__h.cancel(); b.animate(REL, { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' }); };
  D.addEventListener('pointerup', release, true); D.addEventListener('pointercancel', release, true);
  D.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest(BTN); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), txt = b.textContent || '', x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    try { navigator.vibrate && navigator.vibrate(10); } catch (er) { /* ignore */ }
    if (/add to (cart|sale)/i.test(txt)) { flyTo(r, /cart/i.test(txt) ? /cart/i : /pos|sale/i); return; }
    if (b.matches('[data-testid*="primary"]')) burst(x, y, 9, { c: ['#fde047', '#fff', '#f9a8d4', '#c4b5fd'], speed: 170, r: 2.4, g: 300, dir: -1.57, spread: 5 });
  }, true);

  function navTarget(re) { return [...D.querySelectorAll('[data-testid="stRadio"] label')].find(l => re.test(l.textContent || '')); }
  function flyTo(r, re) {                                    // fly-to-cart on an ARC
    if (reduce) return; const t = navTarget(re), tr = t ? t.getBoundingClientRect() : { left: W - 60, top: 70, width: 20, height: 20 };
    const a = [r.left + r.width / 2, r.top + r.height / 2], b = [tr.left + tr.width / 2, tr.top + tr.height / 2], c = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - Math.max(90, Math.abs(a[0] - b[0]) * .25)];
    ensure(); fly.push({ a, b, c, t: 0, dur: .72, trail: [], glyph: '🛍', cb() { bounce(t, true); burst(b[0], b[1], 12, { c: ['#fde047', '#f9a8d4', '#c4b5fd', '#fff'], speed: 190, r: 2.6, dir: Math.PI, spread: 6.3, g: 200 }); } }); kick();
  }

  /* ---------- confetti / celebrate ---------- */
  const COLS = ['#7c3aed', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#fde047'];
  function celebrate() {
    if (reduce) return; ensure();
    [[0, H], [W, H]].forEach(([x, y], i) => { burst(x, y, 70, { k: 'conf', c: COLS, dir: i ? -2.3 : -.84, spread: .9, speed: 900, g: 900, dec: .55, r: 4 }); burst(x, y, 16, { k: 'star', c: ['#fde047', '#fff'], dir: i ? -2.3 : -.84, spread: 1, speed: 700, g: 700, dec: .8, r: 3 }); });
    setTimeout(() => burst(W / 2, H * .35, 40, { k: 'conf', c: COLS, speed: 420, g: 520, dec: .7, r: 3.6 }), 260);
  }

  /* ---------- tag cards + new elements so CSS can animate them once ---------- */
  let queued = 0;
  function scan() {
    queued = 0;
    D.querySelectorAll('[data-testid="stVerticalBlockBorderWrapper"]:not([data-sp])').forEach((el, i) => { el.setAttribute('data-sp', '1'); if (parseFloat(getComputedStyle(el).borderTopWidth) > 0) { el.setAttribute('data-sp-card', ''); el.style.setProperty('--i', Math.min(i, 8)); } });
    let n = 0; D.querySelectorAll('[data-testid="stElementContainer"]:not([data-sp]),.element-container:not([data-sp])').forEach(el => { el.setAttribute('data-sp', '1'); if (el.querySelector('[data-testid="stVerticalBlockBorderWrapper"],[data-testid="stHorizontalBlock"]')) return; el.setAttribute('data-sp-in', ''); el.style.setProperty('--i', Math.min(n++, 9)); });
  }
  /* menu pills: mouse wheel + drag scrolling, and keep the selected pill centred */
  function centre(g) { const on = g.querySelector('label:has(input:checked)'); if (on && g.scrollWidth > g.clientWidth + 2) g.scrollTo({ left: on.offsetLeft - (g.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }); }
  function bindMenus() {
    D.querySelectorAll('[data-testid="stRadio"] [role="radiogroup"]:not([data-sp-menu])').forEach(g => {
      g.setAttribute('data-sp-menu', '1'); let down = false, sx = 0, sl = 0, moved = false;
      g.addEventListener('wheel', e => { if (g.scrollWidth > g.clientWidth + 2 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { g.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      g.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = g.scrollLeft; });
      addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; g.scrollLeft = sl - dx; } });
      addEventListener('pointerup', () => { down = false; });
      g.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      g.addEventListener('change', () => setTimeout(() => centre(g), 60));
      setTimeout(() => centre(g), 120);
    });
  }
  const mo = new MutationObserver(ms => {
    for (const m of ms) for (const nd of m.addedNodes) {
      if (nd.nodeType !== 1) continue;
      const al = nd.matches && nd.matches('[data-testid="stAlert"]') ? nd : (nd.querySelector && nd.querySelector('[data-testid="stAlert"]'));
      if (al && !al.__sp) { al.__sp = 1; /stAlertContentError|kind="negative"/.test(al.innerHTML.slice(0, 900)) ? shake(al) : popIn(al); }
    }
    if (!queued) { queued = 1; setTimeout(() => { scan(); bindMenus(); }, 60); }
  });
  mo.observe(D.body, { childList: true, subtree: true }); scan(); bindMenus();

  window.__spFX = { v: 13, burst, celebrate, shake, bounce, popIn, flyTo, bounceNav(re) { bounce(navTarget(new RegExp(re, 'i')), true); }, welcome() { celebrate(); } };
})();
