/* SalesPilot order tracker (v12): a truck follows a curved road between stations.
   wind-up rock -> slow-in/slow-out drive -> squash when it stops -> station pops -> confetti on delivery. */
(function () {
  const { clamp, lerp, ease, track, Spring, rr, rgba, grad, body, Parts, TAU } = M;
  M.tracker = cfg => {
    const cv = document.getElementById('cv'), ST = cfg.steps, n = ST.length, idx = clamp(cfg.idx, 0, n - 1), bad = !!cfg.cancelled;
    const parts = new Parts(), sq = new Spring(260, 9, 0), pops = ST.map(() => new Spring(300, 9, 0)), reached = ST.map((_, i) => i === 0);
    let W = 0, H = 0, ev = {}, dist = 0;
    const X = u => 34 + (W - 68) * u, Y = u => H - 52 - 26 * Math.sin(u * Math.PI);       // road is an ARC, not a straight line
    const dur = .9 + .45 * idx, drive = track([[0, 0], [.55, 0], [.85, -.018, 'inOut'], [.85 + dur, idx / (n - 1), 'inOut'], [.85 + dur + .3, idx / (n - 1)]]);   // anticipation, slow in/out
    const END = .85 + dur;
    const scene = {
      init(w, h) { W = w; H = h; ev = {}; reached.fill(false); reached[0] = true; },
      update(dt, t) {
        parts.step(dt); sq.step(dt); pops.forEach(p => p.step(dt)); const u = drive(t);
        for (let i = 1; i <= idx; i++) if (!reached[i] && u >= i / (n - 1) - .004) { reached[i] = true; pops[i].kick(i === idx ? 12 : 7); parts.burst(X(i / (n - 1)), Y(i / (n - 1)), 8, { k: 'star', c: ['#fde047', '#c4b5fd', '#f9a8d4'], dir: -1.57, spread: 3, speed: 100, r: 2.2 }); }
        if (!ev.stop && t >= END) { ev.stop = 1; sq.kick(-9); if (!bad && idx === n - 1) { const x = X(1), y = Y(1); for (let k = 0; k < 3; k++) parts.burst(x, y - 10, 22, { k: 'conf', c: ['#7c3aed', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9'], dir: -1.57, spread: 3.4, speed: 260 - k * 50, g: 380, dec: .8, r: 3.2 }); } }
        if (bad && !ev.x && t > .6) { ev.x = 1; pops[0].kick(16); }
      },
      draw(c, w, h, t) {
        const u = bad ? 0 : drive(t), N = 60;
        c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(124,58,237,.10)'; c.beginPath(); for (let i = 0; i <= N; i++) { const q = i / N; i ? c.lineTo(X(q), Y(q)) : c.moveTo(X(q), Y(q)); } c.stroke();
        c.lineWidth = 9; c.strokeStyle = bad ? '#fca5a5' : grad(c, X(0), 0, X(1), 0, ['#7c3aed', '#ec4899']); c.beginPath(); for (let i = 0; i <= Math.max(1, Math.round(N * clamp(u))); i++) { const q = i / N; i ? c.lineTo(X(q), Y(q)) : c.moveTo(X(q), Y(q)); } c.stroke();
        c.setLineDash([2, 12]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); for (let i = 0; i <= N; i++) { const q = i / N; i ? c.lineTo(X(q), Y(q)) : c.moveTo(X(q), Y(q)); } c.stroke(); c.setLineDash([]);
        ST.forEach((name, i) => {
          const q = i / (n - 1), x = X(q), y = Y(q), cur = i === idx, done = reached[i] && !bad || (bad && i === 0), p = pops[i].x;
          const sc = 1 + .12 * p + (cur && !bad ? .08 * Math.sin(t * 4) : 0);                         // STAGING: the current station breathes, others stay calm
          if (cur && !bad) { c.fillStyle = 'rgba(124,58,237,.16)'; c.beginPath(); c.arc(x, y, 15 + 5 * (.5 + .5 * Math.sin(t * 4)), 0, TAU); c.fill(); }
          c.save(); c.translate(x, y); c.scale(sc, sc); c.fillStyle = done ? (bad ? '#ef4444' : grad(c, -11, -11, 11, 11, ['#a78bfa', '#7c3aed'])) : '#fff'; c.strokeStyle = done ? 'rgba(255,255,255,.9)' : 'rgba(124,58,237,.35)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); c.stroke();
          if (done) { c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath(); if (bad) { c.moveTo(-4, -4); c.lineTo(4, 4); c.moveTo(4, -4); c.lineTo(-4, 4); } else { c.moveTo(-4.5, 0); c.lineTo(-1.2, 3.6); c.lineTo(4.8, -3.6); } c.stroke(); }
          c.restore();
          c.font = (cur ? '700 ' : '500 ') + (w < 420 ? 10 : 12) + 'px Inter,system-ui,sans-serif'; c.textAlign = i === 0 ? 'left' : i === n - 1 ? 'right' : 'center'; c.textBaseline = 'top'; c.fillStyle = cur ? '#4c1d95' : 'rgba(76,29,149,.55)'; c.fillText(bad && i === 0 ? 'Cancelled' : name, i === 0 ? x - 18 : i === n - 1 ? x + 18 : x, H - 26);
        });
        if (!bad) {                                                                                      // the truck: rotates to follow the tangent of the arc (moving in arcs)
          const x = X(u), y = Y(u), ang = Math.atan2(Y(u + .01) - Y(u - .01), X(u + .01) - X(u - .01)), sy = Math.max(.7, 1 + sq.x * .05), wheel = x / 5, rock = t > .55 && t < .9 ? Math.sin((t - .55) / .35 * Math.PI) * -.07 : 0;
          c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(x, y + 4, 24, 4, ang, 0, TAU); c.fill();
          body(c, x, y - 2, 1 / sy, sy, ang + rock, () => {
            c.fillStyle = '#fff'; c.shadowColor = 'rgba(60,20,120,.25)'; c.shadowBlur = 8; rr(c, -22, -26, 28, 20, 5); c.fill(); c.shadowBlur = 0;
            c.fillStyle = '#fde68a'; rr(c, 7, -21, 16, 15, 5); c.fill(); c.fillStyle = 'rgba(124,58,237,.35)'; rr(c, 14, -18, 7, 7, 2); c.fill();
            c.fillStyle = '#7c3aed'; c.font = '800 8px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SP', -8, -16);
            for (const wx of [-13, 14]) { c.save(); c.translate(wx, -5); c.rotate(wheel); c.fillStyle = '#312e81'; c.beginPath(); c.arc(0, 0, 5.2, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-.8, -4, 1.6, 8); c.restore(); }
          });
          if (u > .002 && u < idx / (n - 1) - .01 && Math.random() < .35) parts.dust(x - 24 * Math.cos(ang), y + 2, Math.PI);
        } else {
          const bp = track([[.6, 0], [.8, 1.4, 'snap'], [1, .95, 'inOut'], [1.2, 1, 'inOut']])(t), sh = Math.sin(clamp((t - .6) / .6) * 20) * (1 - clamp((t - .6) / .6)) * 5;   // error = EXAGGERATED shake
          c.save(); c.translate(W / 2 + sh, 26); c.scale(bp, bp); c.fillStyle = '#fee2e2'; rr(c, -70, -15, 140, 30, 15); c.fill(); c.fillStyle = '#b91c1c'; c.font = '700 12px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Order cancelled', 0, 0); c.restore();
        }
        parts.draw(c);
      }
    };
    const card = document.getElementById('card');
    card.animate([{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'translateY(-4px)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1)' });
    return M.run(cv, scene);
  };
})();
