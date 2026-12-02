/* SalesPilot KPI cards (v12): cards pop in with anticipation + overshoot, numbers count up, sparklines draw themselves. */
(function () {
  const { clamp, lerp, ease, track, rr, rgba, grad, TAU } = M;
  M.kpis = items => {
    const grid = document.getElementById('grid'), fx = document.getElementById('fx'), fc = fx.getContext('2d'), parts = new M.Parts();
    const fmt = (it, v) => (it.prefix || '') + v.toLocaleString('en-IN', { minimumFractionDigits: it.decimals || 0, maximumFractionDigits: it.decimals || 0 }) + (it.suffix || '');
    const cards = items.map((it, i) => {
      const d = document.createElement('div'); d.className = 'k'; d.style.setProperty('--h1', it.c1 || '#7c3aed'); d.style.setProperty('--h2', it.c2 || '#ec4899');
      d.innerHTML = '<div class="ic"></div><div class="lb"></div><div class="vl">0</div><canvas class="sp"></canvas>';
      d.querySelector('.ic').textContent = it.icon || '✦'; d.querySelector('.lb').textContent = it.label;
      grid.appendChild(d);
      const card = { it, d, vl: d.querySelector('.vl'), cv: d.querySelector('canvas'), born: performance.now() + i * 80, shown: -1, t0: 0, count0: 0 };
      d.animate([
        { opacity: 0, transform: 'translateY(38px) scale(.92,1.08)', offset: 0 },
        { opacity: 1, transform: 'translateY(46px) scale(1.07,.9)', offset: .2, easing: 'cubic-bezier(.3,0,.2,1)' },          // anticipation: duck
        { transform: 'translateY(-10px) scale(.95,1.06)', offset: .55, easing: 'cubic-bezier(.4,0,.6,1)' },                    // stretch up
        { transform: 'translateY(2px) scale(1.03,.97)', offset: .78 },                                                         // squash on landing
        { transform: 'none', offset: 1 }], { duration: 720, delay: i * 80, fill: 'backwards' });
      d.addEventListener('pointerenter', () => d.querySelector('.ic').animate([{ transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(-18deg) translateY(-4px)' }, { transform: 'rotate(12deg) translateY(-1px)' }, { transform: 'rotate(-5deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }));
      d.addEventListener('pointerdown', e => {                                      // exaggerated jelly feedback + sparkles
        d.animate([{ transform: 'scale(1)' }, { transform: 'scale(.93,.9)', offset: .18 }, { transform: 'scale(1.1,1.12)', offset: .42 }, { transform: 'scale(.97,.98)', offset: .66 }, { transform: 'scale(1.015)', offset: .85 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)' });
        const r = fx.getBoundingClientRect(); parts.burst(e.clientX - r.left, e.clientY - r.top, 14, { k: 'star', c: [it.c1 || '#7c3aed', it.c2 || '#ec4899', '#fde047'], speed: 150, r: 2.6 });
        card.count0 = performance.now(); card.replay = true;
      });
      return card;
    });
    function size() { const g = grid.getBoundingClientRect(); fx.width = g.width * (devicePixelRatio || 1); fx.height = g.height * (devicePixelRatio || 1); fx.style.width = g.width + 'px'; fx.style.height = g.height + 'px'; fc.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); cards.forEach(k => { const r = k.cv.getBoundingClientRect(); k.w = r.width; k.h = r.height; k.cv.width = r.width * 2; k.cv.height = r.height * 2; }); }
    size(); new ResizeObserver(size).observe(grid); M.autoFit(document.getElementById('wrap'));
    let last = performance.now(), raf = 0; const reduce = M.reduced();
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; parts.step(dt); fc.clearRect(0, 0, 4000, 4000); parts.draw(fc);
      cards.forEach((k, i) => {
        const age = (now - k.born - 380) / 1000, it = k.it;
        const cp = reduce ? 1 : ease.snap(clamp(((k.replay ? now - k.count0 : now - k.born - 380) / 1000) / .95)); k.vl.textContent = fmt(it, (it.value || 0) * (k.replay || age > 0 ? cp : 0));
        if (k.replay && cp >= 1) k.replay = false;
        const c = k.cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, k.w, k.h);
        const sp = it.spark, p = reduce ? 1 : ease.inOut(clamp((age - .1) / 1.1)), col = it.c1 || '#7c3aed';
        if (sp && sp.length > 1) {                                              // sparkline draws itself, end dot pulses (secondary action)
          const mx = Math.max(...sp, 1), mn = Math.min(...sp, 0), pts = sp.map((v, j) => [3 + (k.w - 6) * j / (sp.length - 1), k.h - 4 - (k.h - 10) * (v - mn) / Math.max(1e-6, mx - mn)]);
          const f = p * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(f)), r = f - a;
          c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j <= a; j++) c.lineTo(pts[j][0], pts[j][1]); const hx = lerp(pts[a][0], pts[a + 1][0], r), hy = lerp(pts[a][1], pts[a + 1][1], r); c.lineTo(hx, hy);
          c.save(); c.lineTo(hx, k.h); c.lineTo(pts[0][0], k.h); c.closePath(); c.fillStyle = grad(c, 0, 0, 0, k.h, [rgba(col, .22), rgba(col, 0)]); c.fill(); c.restore();
          c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j <= a; j++) c.lineTo(pts[j][0], pts[j][1]); c.lineTo(hx, hy); c.strokeStyle = col; c.lineWidth = 2.4; c.lineJoin = c.lineCap = 'round'; c.stroke();
          if (p > 0) { c.fillStyle = rgba(col, .25); c.beginPath(); c.arc(hx, hy, 6 + Math.sin(now / 160), 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(hx, hy, 3, 0, TAU); c.fill(); }
        } else {                                                                 // decorative drifting wave
          c.strokeStyle = rgba(col, .35); c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (let x = 0; x <= k.w; x += 3) { const y = k.h / 2 + Math.sin(x / 14 + now / 600 + i) * 5 * clamp(age + .2); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
        }
      });
      raf = requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } });
    if (reduce) { frame(performance.now() + 3000); cancelAnimationFrame(raf); raf = 0; } else raf = requestAnimationFrame(frame);
    window.__spKpi = { frame };
  };
})();
