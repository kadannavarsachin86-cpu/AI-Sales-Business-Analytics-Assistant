/* SalesPilot v10 - animated <canvas> background for the sign-in / register pages.
   Glowing network of dots that reacts to your finger or mouse, floating coins (owner) or product bubbles (customer),
   sparkles when you tap, and a "warp" burst when you press Sign in.
   Safe by design: pauses when the tab is hidden or off-screen, uses little battery, and shows one still picture
   if the phone is set to "Reduce motion". If anything fails the normal page still works. */
(() => {
  'use strict';
  const art = document.querySelector('.auth-art'); if (!art) return;
  const cv = document.createElement('canvas'); cv.className = 'fx-canvas'; cv.setAttribute('aria-hidden', 'true');
  art.insertBefore(cv, art.firstChild);
  const ctx = cv.getContext('2d'); if (!ctx) { cv.remove(); return; }

  const OWNER = !!document.querySelector('.auth.owner');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  const PAL = OWNER ? { node: '150,245,222', link: '150,245,222', glow: '23,200,160' }
                    : { node: '255,255,255', link: '255,255,255', glow: '255,111,165' };
  const GLYPHS = OWNER ? ['₹', '₹', '₹', '%'] : ['🎧', '👟', '⌚', '☕', '🎒', '💡', '🛍'];
  const FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",system-ui,sans-serif';

  let W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, boost = 0, onScreen = true;
  let nodes = [], floaters = [], sparks = [];
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, on: false };

  const small = () => W < 520;
  const wantFloaters = () => {                       // customers already have CSS emoji on wide screens; use canvas ones on phones
    if (OWNER) return true;
    const mid = art.querySelector('.art-mid');
    return !mid || getComputedStyle(mid).display === 'none';
  };

  function mkNode() { return { x: rand(0, W), y: rand(0, H), vx: rand(-14, 14), vy: rand(-14, 14), r: rand(1.1, 2.6), ph: rand(0, TAU), tw: rand(.8, 2.2) }; }
  function mkFloater(initial) {
    const s = small() ? rand(15, 22) : rand(20, 33);
    return { x: rand(s, Math.max(s + 1, W - s)), y: initial ? rand(0, H) : H + s + rand(0, 60), s, base: 0, sp: rand(16, 38), amp: rand(8, 22), sw: rand(.5, 1.2),
             ph: rand(0, TAU), rot: rand(-.3, .3), g: GLYPHS[(Math.random() * GLYPHS.length) | 0] };
  }
  function seed() {
    const target = Math.round(Math.min(60, Math.max(18, (W * H) / 14000)) * (small() ? .8 : 1));
    while (nodes.length < target) nodes.push(mkNode());
    nodes.length = Math.min(nodes.length, target);
    const fl = wantFloaters() ? (small() ? 5 : 8) : 0;
    while (floaters.length < fl) { const f = mkFloater(true); f.base = f.x; floaters.push(f); }
    floaters.length = Math.min(floaters.length, fl);
  }
  function resize() {
    const r = art.getBoundingClientRect(), nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
    if (nw === W && nh === H) return;
    const kx = W ? nw / W : 1, ky = H ? nh / H : 1;
    nodes.forEach(n => { n.x *= kx; n.y *= ky; }); floaters.forEach(f => { f.x *= kx; f.base *= kx; f.y *= ky; });
    W = nw; H = nh; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed(); if (RM || !raf) draw();
  }

  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(50, 190);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0, max: rand(.55, 1.05), s: rand(1.6, 3.6), gold: Math.random() < .45 });
    }
    if (sparks.length > 160) sparks.splice(0, sparks.length - 160);
  }

  function step(dt) {
    const sp = 1 + boost * 5; boost = Math.max(0, boost - dt * .9);
    for (const n of nodes) {
      n.x += n.vx * dt * sp; n.y += n.vy * dt * sp;
      if (n.x < -12) n.x = W + 12; else if (n.x > W + 12) n.x = -12;
      if (n.y < -12) n.y = H + 12; else if (n.y > H + 12) n.y = -12;
      if (ptr.on) {                                   // dots gently move away from your finger / cursor
        const dx = n.x - ptr.sx, dy = n.y - ptr.sy, d2 = dx * dx + dy * dy, R = 120;
        if (d2 < R * R && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / R) * 70 * dt; n.x += dx / d * f; n.y += dy / d * f; }
      }
    }
    const k = Math.min(1, dt * 9); ptr.sx += (ptr.x - ptr.sx) * k; ptr.sy += (ptr.y - ptr.sy) * k;
    for (const f of floaters) {
      f.y -= f.sp * dt * (1 + boost * 3); f.x = f.base + Math.sin(t * f.sw + f.ph) * f.amp;
      if (f.y < -f.s * 2) { Object.assign(f, mkFloater(false)); f.base = f.x; }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life += dt; if (s.life >= s.max) { sparks.splice(i, 1); continue; }
      s.vy += 240 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .985;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (ptr.on) {                                     // soft light under the finger
      const g = ctx.createRadialGradient(ptr.sx, ptr.sy, 0, ptr.sx, ptr.sy, 170);
      g.addColorStop(0, `rgba(${PAL.glow},.30)`); g.addColorStop(1, `rgba(${PAL.glow},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    const D = Math.min(150, Math.max(90, W * .22)), D2 = D * D, a0 = .28 + boost * .32;
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < D2) { ctx.strokeStyle = `rgba(${PAL.link},${((1 - Math.sqrt(d2) / D) * a0).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      if (ptr.on) {
        const dx = a.x - ptr.sx, dy = a.y - ptr.sy, d2 = dx * dx + dy * dy, R = 150;
        if (d2 < R * R) { ctx.strokeStyle = `rgba(255,224,130,${((1 - Math.sqrt(d2) / R) * .55).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(ptr.sx, ptr.sy); ctx.stroke(); }
      }
    }
    for (const n of nodes) {
      ctx.fillStyle = `rgba(${PAL.node},${(.5 + .4 * Math.sin(t * n.tw + n.ph)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, TAU); ctx.fill();
    }
    for (const f of floaters) {
      const fade = Math.min(1, Math.max(0, f.y / (H * .22)), Math.max(0, (H + f.s - f.y) / (H * .12 + 1)));
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot + Math.sin(t * f.sw + f.ph) * .18); ctx.globalAlpha = Math.max(0, Math.min(1, fade)) * .95;
      const g = ctx.createRadialGradient(-f.s * .35, -f.s * .35, f.s * .1, 0, 0, f.s);
      if (OWNER) { g.addColorStop(0, 'rgba(255,240,170,1)'); g.addColorStop(1, 'rgba(245,166,35,.92)'); }
      else { g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,.07)'); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, f.s, 0, TAU); ctx.fill();
      ctx.strokeStyle = OWNER ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.font = `${Math.round(f.s * (OWNER ? 1.15 : 1.05))}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = OWNER ? 'rgba(110,60,0,.9)' : '#fff'; ctx.fillText(f.g, 0, f.s * .06);
      ctx.restore();
    }
    for (const s of sparks) {
      const p = 1 - s.life / s.max; ctx.fillStyle = s.gold ? `rgba(255,209,102,${p.toFixed(3)})` : `rgba(255,255,255,${p.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.s * (.4 + p * .6), 0, TAU); ctx.fill();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt; step(dt); draw();
  }
  const start = () => { if (!raf && !RM && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  /* ---- touch / mouse ---- */
  const local = e => { const r = art.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  art.addEventListener('pointermove', e => {
    const p = local(e); if (!ptr.on) { ptr.sx = p.x; ptr.sy = p.y; } ptr.x = p.x; ptr.y = p.y; ptr.on = true;
    if (RM) draw();
  }, { passive: true });
  art.addEventListener('pointerdown', e => { const p = local(e); ptr.sx = ptr.x = p.x; ptr.sy = ptr.y = p.y; ptr.on = true; burst(p.x, p.y, small() ? 14 : 20); if (RM) draw(); }, { passive: true });
  ['pointerleave', 'pointercancel', 'pointerup'].forEach(ev => art.addEventListener(ev, e => { if (ev === 'pointerup' && e.pointerType === 'mouse') return; ptr.on = false; if (RM) draw(); }, { passive: true }));

  /* pressing Sign in -> the whole network "warps" for a moment */
  document.addEventListener('submit', () => { boost = 1.6; });
  /* a wrong password -> little shake of sparks near the form side */
  if (document.querySelector('.flash.error')) setTimeout(() => burst(W * .5, H * .5, 10), 450);

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; onScreen ? start() : stop(); }).observe(art);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(art); else addEventListener('resize', resize);
  addEventListener('pageshow', e => { if (e.persisted) start(); });

  resize(); if (!W) { W = 1; H = 1; } seed(); draw(); start();
})();
