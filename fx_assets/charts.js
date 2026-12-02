/* SalesPilot animated charts (v12): bar / line / donut drawn on <canvas>.
   Bars: squash (wind-up) -> stretch up with overshoot -> settle, staggered (overlapping action).
   Hover/touch = STAGING: the focused item pops, everything else dims.                                  */
(function () {
  const { clamp, lerp, ease, track, Spring, rr, star, rgba, grad, TAU } = M;
  const PALETTE = [['#7c3aed', '#c084fc'], ['#ec4899', '#f9a8d4'], ['#0ea5e9', '#7dd3fc'], ['#f59e0b', '#fcd34d'], ['#10b981', '#6ee7b7'], ['#6366f1', '#a5b4fc'], ['#ef4444', '#fca5a5']];

  M.chart = cfg => {
    const cv = document.getElementById('cv'), L = cfg.labels, V = cfg.values, n = V.length, max = Math.max(...V, 1);
    const fmt = (v, short) => { const d = cfg.decimals || 0; if (short && Math.abs(v) >= 1000) return (cfg.prefix || '') + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'K'; return (cfg.prefix || '') + v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }) + (cfg.suffix || ''); };
    const fo = V.map(() => new Spring(260, 18, 0)), tip = new Spring(420, 16, 0), pop = new Spring(300, 12, 0);
    const parts = new M.Parts(); let focus = -1, last = -1, W = 0, H = 0, ev = {};
    const m = { l: 40, r: 10, t: 30, b: 28 };
    const slot = () => (W - m.l - m.r) / n;
    const yOf = v => m.t + (H - m.t - m.b) * (1 - v / (max * 1.12));

    function layout(w, h) { W = w; H = h; m.l = cfg.kind === 'donut' ? 0 : (W < 420 ? 34 : 44); ev = {}; }
    function hit(p) {
      if (!p.inside) return -1;
      if (cfg.kind === 'donut') { const cx = W / 2, cy = H / 2, d = Math.hypot(p.x - cx, p.y - cy), R = Math.min(W, H) / 2 - 10; if (d < R * .55 || d > R * 1.12) return -1; let a = Math.atan2(p.y - cy, p.x - cx) + Math.PI / 2; if (a < 0) a += TAU; let acc = 0; const tot = V.reduce((x, y) => x + y, 0) || 1; for (let i = 0; i < n; i++) { acc += V[i] / tot * TAU; if (a <= acc) return i; } return -1; }
      const i = Math.floor((p.x - m.l) / slot()); return i >= 0 && i < n && p.y > m.t - 10 && p.y < H - m.b + 8 ? i : -1;
    }
    function drawGrid(c) {
      c.font = '11px Inter,system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
      for (let i = 0; i <= 4; i++) { const v = max * 1.12 * i / 4, y = yOf(v); c.strokeStyle = 'rgba(124,58,237,.10)'; c.lineWidth = 1; c.beginPath(); c.moveTo(m.l, y); c.lineTo(W - m.r, y); c.stroke(); c.fillStyle = '#8b86a8'; c.fillText(fmt(v, true), m.l - 6, y); }
    }
    function labels(c, xs) {
      c.font = '11px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
      xs.forEach((x, i) => { const a = focus < 0 ? 1 : (i === focus ? 1 : .45), s = slot(), mx = Math.floor(s / 6.2); let t = String(L[i]); if (t.length > mx + 1) t = t.slice(0, Math.max(3, mx)) + '…'; c.fillStyle = `rgba(76,29,149,${.75 * a + (i === focus ? .25 : 0)})`; c.fillText(t, x, H - m.b + 8); });
    }
    function tooltip(c, x, y, text, sub) {
      const s = Math.max(0, tip.x); if (s < .02) return; c.save(); c.translate(x, y); c.scale(s, s);
      c.font = '700 12px Inter,system-ui,sans-serif'; const w = Math.max(c.measureText(text).width, c.measureText(sub).width) + 22;
      let ox = 0; if (x - w / 2 < 4) ox = 4 - (x - w / 2); if (x + w / 2 > W - 4) ox = W - 4 - (x + w / 2);
      c.fillStyle = '#1e1b4b'; c.shadowColor = 'rgba(30,27,75,.35)'; c.shadowBlur = 14; rr(c, -w / 2 + ox, -44, w, 38, 10); c.fill(); c.shadowBlur = 0;
      c.beginPath(); c.moveTo(-6, -7); c.lineTo(0, -1); c.lineTo(6, -7); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, ox, -33); c.font = '11px Inter,system-ui,sans-serif'; c.fillStyle = '#c4b5fd'; c.fillText(sub, ox, -17); c.restore();
    }

    /* ------------------------------------------------------------------ BAR */
    const hT = track([[0, 0], [.14, .02, 'inOut'], [.55, 1.1, 'snap'], [.8, .97, 'inOut'], [1, 1, 'inOut']]);   // wind-up -> overshoot -> settle
    const wT = track([[0, 1], [.13, 1.2, 'inOut'], [.42, .9, 'out'], [.8, 1, 'inOut']]);                           // squash wide, stretch thin, settle
    function bars(c, t) {
      drawGrid(c); const s = slot(), bw = Math.min(54, s * .58), xs = [], top = V.indexOf(Math.max(...V));
      for (let i = 0; i < n; i++) {
        const lt = t - .15 - i * .08, x = m.l + s * (i + .5), f = fo[i].x; xs.push(x);
        const dim = focus < 0 ? 1 : (i === focus ? 1 : .42);
        const h = (H - m.t - m.b) * (V[i] / (max * 1.12)) * hT(lt) * (1 + .035 * f), w = bw * wT(lt) * (1 + .1 * f);
        if (h <= .5) continue;
        c.globalAlpha = dim; const g = PALETTE[i % PALETTE.length]; c.fillStyle = grad(c, 0, H - m.b - h, 0, H - m.b, i === focus || focus < 0 ? [g[1], g[0]] : [g[1], g[0]]);
        if (f > .02) { c.shadowColor = rgba(g[0], .45 * f); c.shadowBlur = 18 * f; }
        rr(c, x - w / 2, H - m.b - h, w, h, Math.min(10, w / 2)); c.fill(); c.shadowBlur = 0;
        c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, x - w / 2 + 3, H - m.b - h + 3, Math.max(0, w * .22), Math.max(0, h - 8), 4); c.fill(); c.globalAlpha = 1;
        const vp = clamp((lt - .5) / .22); if (vp > 0 && i !== focus) { c.save(); c.translate(x, H - m.b - h - 9); const sc = ease.back(vp); c.scale(sc, sc); c.fillStyle = `rgba(76,29,149,${dim * .9})`; c.font = '700 11px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(fmt(V[i] * ease.out(vp), true), 0, 0); c.restore(); }
        if (!ev[i] && lt >= .5) { ev[i] = 1; if (i === top) parts.burst(x, H - m.b - h, 10, { k: 'star', c: ['#fde047', '#f9a8d4', '#c4b5fd'], dir: -1.57, spread: 3, speed: 110, r: 2.4 }); }   // secondary action: sparkle on the best bar
      }
      labels(c, xs);
      if (focus >= 0) { const x = xs[focus], hh = (H - m.t - m.b) * (V[focus] / (max * 1.12)); tooltip(c, x, H - m.b - hh - 8, fmt(V[focus]), L[focus]); }
    }

    /* ----------------------------------------------------------------- LINE */
    let P = [];
    function buildLine() { P = V.map((v, i) => [m.l + (W - m.l - m.r) * (n === 1 ? .5 : i / (n - 1)) * .96 + 6, yOf(v)]); }
    const seg = i => { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)]; return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]; };
    const at = (q, w) => { const u = 1 - w; return [u * u * u * q[0][0] + 3 * u * u * w * q[1][0] + 3 * u * w * w * q[2][0] + w * w * w * q[3][0], u * u * u * q[0][1] + 3 * u * u * w * q[1][1] + 3 * u * w * w * q[2][1] + w * w * w * q[3][1]]; };
    function curve(c, upto) {                                     // smooth Catmull-Rom style path, drawn up to a fractional point index
      c.beginPath(); c.moveTo(P[0][0], P[0][1]); let head = P[0];
      for (let i = 0; i < n - 1; i++) { const k = clamp(upto - i); if (k <= 0) break; const q = seg(i), steps = 14; for (let j = 1; j <= steps; j++) { const w = j / steps; if (w > k + 1e-6) break; head = at(q, w); c.lineTo(head[0], head[1]); } }
      return head;
    }
    function line(c, t) {
      drawGrid(c); buildLine(); const prog = ease.inOut(clamp((t - .15) / 1.5)) * (n - 1);
      c.save(); const head = curve(c, prog); c.lineTo(head[0], H - m.b); c.lineTo(P[0][0], H - m.b); c.closePath(); c.fillStyle = grad(c, 0, m.t, 0, H - m.b, ['rgba(124,58,237,.30)', 'rgba(124,58,237,0)']); c.fill(); c.restore();
      c.strokeStyle = '#7c3aed'; c.lineWidth = 3.2; c.lineJoin = c.lineCap = 'round'; c.shadowColor = 'rgba(124,58,237,.35)'; c.shadowBlur = 8; curve(c, prog); c.stroke(); c.shadowBlur = 0;
      const xs = [];
      P.forEach((p, i) => { xs.push(p[0]); const lt = prog - i; if (lt < 0) return; const f = fo[i].x, sc = ease.back(clamp(lt / .35)) * (1 + .6 * f), dim = focus < 0 || i === focus ? 1 : .45;
        c.globalAlpha = dim; c.fillStyle = '#fff'; c.strokeStyle = '#7c3aed'; c.lineWidth = 2.6; c.beginPath(); c.arc(p[0], p[1], 4.5 * sc, 0, TAU); c.fill(); c.stroke(); c.globalAlpha = 1; });
      if (prog < n - 1) { c.fillStyle = 'rgba(124,58,237,.25)'; c.beginPath(); c.arc(head[0], head[1], 9 + Math.sin(t * 10), 0, TAU); c.fill(); }
      labels(c, xs);
      if (focus >= 0) { c.strokeStyle = 'rgba(124,58,237,.35)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(P[focus][0], m.t); c.lineTo(P[focus][0], H - m.b); c.stroke(); c.setLineDash([]); tooltip(c, P[focus][0], P[focus][1] - 8, fmt(V[focus]), L[focus]); }
    }

    /* ---------------------------------------------------------------- DONUT */
    function donut(c, t) {
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 12, tot = V.reduce((a, b) => a + b, 0) || 1; let a0 = -Math.PI / 2;
      const sweep = ease.inOut(clamp((t - .1) / 1.2));
      for (let i = 0; i < n; i++) {
        const seg = V[i] / tot * TAU, local = clamp((sweep * TAU - (a0 + Math.PI / 2)) / Math.max(seg, .001)), f = fo[i].x, g = PALETTE[i % PALETTE.length];
        const a1 = a0 + seg * ease.back(local), mid = (a0 + a1) / 2, r = R * (1 + .07 * f), dx = Math.cos(mid) * 8 * f, dy = Math.sin(mid) * 8 * f;     // focused slice pops out
        if (local > 0) { c.save(); c.globalAlpha = focus < 0 || i === focus ? 1 : .4; c.translate(dx, dy); c.fillStyle = grad(c, cx - r, cy - r, cx + r, cy + r, [g[1], g[0]]); c.beginPath(); c.arc(cx, cy, r, a0, Math.max(a0 + .001, a1)); c.arc(cx, cy, r * .62, Math.max(a0 + .001, a1), a0, true); c.closePath(); c.fill(); c.restore(); }
        a0 += seg;
      }
      c.textAlign = 'center'; c.textBaseline = 'middle'; const k = focus >= 0 ? focus : -1;
      c.fillStyle = '#1e1b4b'; c.font = '800 ' + (R > 70 ? 19 : 15) + 'px Inter,system-ui,sans-serif'; c.fillText(k >= 0 ? fmt(V[k], true) : fmt(tot, true), cx, cy - 6);
      c.fillStyle = '#8b86a8'; c.font = '600 11px Inter,system-ui,sans-serif'; c.fillText(k >= 0 ? `${L[k]} · ${Math.round(V[k] / tot * 100)}%` : 'Total', cx, cy + 14);
    }

    const scene = {
      init(w, h) { layout(w, h); if (cfg.kind === 'line') buildLine(); this.t0 = 0; },
      update(dt, t, p) {
        parts.step(dt); const f = hit(p); if (f !== focus) { focus = f; if (f >= 0) { tip.x = 0; tip.v = 9; tip.t = 1; fo[f].kick(5); } else tip.t = 0; }   // tooltip pops with overshoot
        fo.forEach((s, i) => { s.t = i === focus ? 1 : 0; s.step(dt); }); tip.step(dt);
      },
      draw(c, w, h, t) { if (cfg.kind === 'line') line(c, t); else if (cfg.kind === 'donut') donut(c, t); else bars(c, t); parts.draw(c); },
      tap() { if (focus >= 0) fo[focus].kick(9); }
    };
    const legend = document.getElementById('lg');
    if (legend && cfg.kind === 'donut') { const tot = V.reduce((a, b) => a + b, 0) || 1; L.forEach((l, i) => { const d = document.createElement('div'); d.className = 'li'; d.innerHTML = `<i style="background:linear-gradient(135deg,${PALETTE[i % 7][1]},${PALETTE[i % 7][0]})"></i><span></span><b></b>`; d.children[1].textContent = l; d.children[2].textContent = Math.round(V[i] / tot * 100) + '%'; d.style.animationDelay = (.25 + i * .07) + 's'; legend.appendChild(d); }); }
    const card = document.getElementById('card');
    card.animate([{ opacity: 0, transform: 'translateY(30px) scale(.96)' }, { opacity: 1, transform: 'translateY(-5px) scale(1.01)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.9,.3,1)' });
    M.autoFit(card);
    return M.run(cv, scene);
  };
})();
