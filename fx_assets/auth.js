/* SalesPilot sign-in / register banner (v12): glowing network or rising bubbles + "Pilot", a hopping mascot.
   Pilot: anticipates (crouch) -> stretches in the air on an arc -> squashes on landing -> antenna follows through. */
(function () {
  const { clamp, lerp, ease, track, Spring, rr, rgba, body, shadow, Parts, Hopper, TAU } = M;
  M.auth = cfg => {
    const cv = document.getElementById('cv'), parts = new Parts(), isLogin = cfg.mode === 'login';
    let W = 0, H = 0, P = [], pilot, ant = new Spring(150, 7, 0), next = 1.2, blinkAt = 2.5, prevX = 0, pulse = 0;
    const gy = () => H - 20;
    const scene = {
      init(w, h) {
        W = w; H = h; P = []; const N = W < 500 ? 32 : 56;
        for (let i = 0; i < (isLogin ? N : 16); i++) P.push(isLogin ? { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, r: 1.4 + Math.random() * 2 } : { x: Math.random() * W, y: Math.random() * H, vy: -(24 + Math.random() * 50), ph: Math.random() * 6.28, r: 11 + Math.random() * 15, ic: cfg.icons[i % cfg.icons.length] });
        pilot = new Hopper(W * .5, gy()); prevX = pilot.x;
        pilot.onland = hh => { parts.dust(hh.x - 16, gy()); parts.dust(hh.x + 16, gy()); parts.burst(hh.x, gy() - 30, 5, { k: 'star', speed: 90, dir: -1.57, spread: 2.5, r: 2.2 }); };
      },
      update(dt, t, p) {
        parts.step(dt); pilot.step(dt); ant.t = clamp(-(pilot.x - prevX) * .9, -14, 14); ant.step(dt); prevX = pilot.x;   // antenna lags behind = follow-through
        if (t > next && pilot.st === 'idle') { const tx = clamp(pilot.x + (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 90), 44, W - 44); pilot.hop(tx, 46 + Math.random() * 20, .56); next = t + 2.2 + Math.random() * 1.6; }
        for (const q of P) {
          if (isLogin) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < 0 || q.x > W) q.vx *= -1; if (q.y < 0 || q.y > H) q.vy *= -1; if (p.inside) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 120) { q.x += (p.x - q.x) * 2.2 * dt; q.y += (p.y - q.y) * 2.2 * dt; } } }
          else { q.y += q.vy * dt; q.x += Math.sin(t * 1.4 + q.ph) * 14 * dt; if (q.y < -q.r * 2) { q.y = H + q.r * 2; q.x = Math.random() * W; } }
        }
      },
      tap(x, y) {
        if (!isLogin) P.forEach(b => { if (Math.hypot(b.x - x, b.y - y) < b.r + 12) { parts.burst(b.x, b.y, 14, { k: 'star', c: ['#fff', '#fde68a', '#fbcfe8'], speed: 150, r: 2.5 }); b.y = H + b.r * 2; b.x = Math.random() * W; } });
        if (pilot.st === 'idle') pilot.hop(clamp(x, 44, W - 44), 62, .62); else parts.burst(x, y, 10, { k: 'star', speed: 120, r: 2.2 });
        parts.burst(x, y, 8, { speed: 120, r: 2 });
      },
      draw(c, w, h, t, p) {
        if (isLogin) {
          for (const q of P) { c.fillStyle = 'rgba(255,255,255,.9)'; c.shadowColor = '#fff'; c.shadowBlur = 10; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); } c.shadowBlur = 0;
          for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y); if (d < 85) { c.strokeStyle = `rgba(255,255,255,${(1 - d / 85) * .5})`; c.lineWidth = 1; c.beginPath(); c.moveTo(P[i].x, P[i].y); c.lineTo(P[j].x, P[j].y); c.stroke(); } }
        } else {
          for (const b of P) { c.globalAlpha = b.y < 84 ? .28 : 1; c.fillStyle = 'rgba(255,255,255,.16)'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke(); c.font = (b.r * 1.1) + 'px "Segoe UI Emoji","Apple Color Emoji",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(b.ic, b.x, b.y + 1); c.globalAlpha = 1; }
        }
        const x = pilot.x, y = gy() - pilot.h, br = 1 + .015 * Math.sin(t * 3);
        shadow(c, x, gy() + 2, 44, pilot.h);
        body(c, x, y, pilot.sx * br, pilot.sy / br, pilot.rot, () => {
          c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(ant.x * .4, -48, ant.x, -53); c.stroke(); c.fillStyle = '#fde047'; c.beginPath(); c.arc(ant.x, -54, 4.2, 0, TAU); c.fill();     // antenna ball = secondary + follow-through
          c.fillStyle = M.grad(c, 0, -40, 0, 0, ['#ffffff', '#e9d5ff']); rr(c, -22, -40, 44, 40, 17); c.fill();
          const bl = track([[2.8, 1], [2.86, .1, 'in'], [2.95, 1, 'out']])(t % 3), look = p.inside ? clamp((p.x - x) / 70, -1, 1) : clamp((pilot.tx - x) / 60, -1, 1), up = pilot.st === 'air' ? -1.5 : 0;
          c.fillStyle = '#1e1b4b'; for (const ex of [-8, 8]) { c.beginPath(); c.ellipse(ex + look * 2.6, -22 + up, 3.6, 4.6 * bl, 0, 0, TAU); c.fill(); }
          c.fillStyle = 'rgba(244,114,182,.55)'; c.beginPath(); c.ellipse(-14, -13, 4, 2.6, 0, 0, TAU); c.ellipse(14, -13, 4, 2.6, 0, 0, TAU); c.fill();
          c.strokeStyle = '#1e1b4b'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); if (pilot.st === 'air') c.ellipse(0, -11, 3.2, 4, 0, 0, TAU); else c.arc(0, -13, 5, .2, Math.PI - .2); c.stroke();
        });
        parts.draw(c);
      }
    };
    const t = document.getElementById('ti'); M.splitLetters(t, cfg.title); M.popLetters(t); document.getElementById('w').addEventListener('click', () => M.popLetters(t));
    return M.run(cv, scene);
  };
})();
