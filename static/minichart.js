/* SalesPilot v10 - tiny offline replacement for Chart.js (line, bar, doughnut).
   Loaded ONLY when the Chart.js CDN cannot be reached (e.g. phone connected to a PC hotspot with no internet),
   so the dashboard and analytics pages never show an empty box. */
(() => {
  'use strict';
  if (window.Chart) return;
  const COLORS = ['#635bff', '#22b8a7', '#f5a623', '#ed6a8a', '#7c8da6', '#8b7cff', '#12b886'];
  const ease = t => 1 - Math.pow(1 - t, 4);
  const nice = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
  const fmt = v => (Math.abs(v) >= 1000 ? v.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : String(Math.round(v * 100) / 100));
  const short = l => (/^\d{4}-\d{2}-\d{2}$/.test(l) ? l.slice(5) : String(l));

  function Chart(canvas, cfg) {
    this.canvas = canvas; this.cfg = cfg || {}; this.type = this.cfg.type || 'bar'; this.t0 = 0;
    const redraw = () => { this._size(); this._paint(1); };
    this._size(); this._anim(); addEventListener('resize', redraw);
  }
  Chart.defaults = { animation: {}, font: {} };
  Chart.prototype.destroy = function () {};
  Chart.prototype.update = function () { this._paint(1); };
  Chart.prototype._size = function () {
    const c = this.canvas, box = c.parentNode, w = Math.max(200, Math.min(box.clientWidth - 44 || 320, 900));
    const h = this.type === 'doughnut' ? Math.min(w, 320) + 40 : Math.round(w / 2), d = Math.min(devicePixelRatio || 1, 2);
    c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = w * d; c.height = h * d; this.w = w; this.h = h;
    this.ctx = c.getContext('2d'); this.ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  Chart.prototype._anim = function () {
    const go = now => { if (!this.t0) this.t0 = now; const p = Math.min(1, (now - this.t0) / 900); this._paint(ease(p)); if (p < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  };
  Chart.prototype._paint = function (p) {
    const x = this.ctx, W = this.w, H = this.h, data = this.cfg.data || {}, ds = (data.datasets || [])[0] || {}, vals = (ds.data || []).map(Number), labels = data.labels || [];
    const ink = getComputedStyle(document.body).color || '#333', grid = 'rgba(128,136,160,.22)';
    x.clearRect(0, 0, W, H); x.font = '11px DM Sans, Arial, sans-serif'; x.fillStyle = ink;
    if (!vals.length || vals.every(v => !v)) { x.textAlign = 'center'; x.fillStyle = 'rgba(128,136,160,.9)'; x.font = '14px DM Sans, Arial'; x.fillText('No data yet', W / 2, H / 2); return; }
    if (this.type === 'doughnut') return this._donut(x, W, H, vals, labels, ds, p, ink);
    const L = 46, R = 12, T = 12, B = 28, pw = W - L - R, ph = H - T - B, max = nice(Math.max.apply(null, vals) * 1.05), n = vals.length;
    x.textAlign = 'right'; x.textBaseline = 'middle'; x.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const y = T + ph - ph * i / 4; x.strokeStyle = grid; x.beginPath(); x.moveTo(L, y); x.lineTo(W - R, y); x.stroke(); x.fillStyle = ink; x.fillText(fmt(max * i / 4), L - 6, y); }
    const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(pw / 56)))); x.textAlign = 'center'; x.textBaseline = 'top';
    const col = typeof ds.borderColor === 'string' ? ds.borderColor : COLORS[0];
    const bg = Array.isArray(ds.backgroundColor) ? ds.backgroundColor : ds.backgroundColor || col;
    if (this.type === 'line') {
      const px = i => L + (n === 1 ? pw / 2 : pw * i / (n - 1)), py = v => T + ph - ph * (v * p) / max;
      for (let i = 0; i < n; i += step) { x.fillStyle = ink; x.fillText(short(labels[i]), px(i), H - B + 8); }
      x.beginPath(); vals.forEach((v, i) => (i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))));
      x.strokeStyle = col; x.lineWidth = 2.5; x.lineJoin = 'round'; x.stroke();
      if (ds.fill) { x.lineTo(px(n - 1), T + ph); x.lineTo(px(0), T + ph); x.closePath(); x.fillStyle = typeof bg === 'string' ? bg : 'rgba(99,91,255,.12)'; x.fill(); }
      vals.forEach((v, i) => { x.beginPath(); x.arc(px(i), py(v), 3.5, 0, 6.283); x.fillStyle = col; x.fill(); });
    } else {
      const gap = pw / n, bw = Math.min(46, gap * .62);
      vals.forEach((v, i) => {
        const cx = L + gap * i + gap / 2, bh = ph * (v * p) / max, y = T + ph - bh, r = Math.min(7, bw / 2, bh);
        x.fillStyle = Array.isArray(bg) ? bg[i % bg.length] : bg;
        x.beginPath(); x.moveTo(cx - bw / 2, T + ph); x.lineTo(cx - bw / 2, y + r); x.quadraticCurveTo(cx - bw / 2, y, cx - bw / 2 + r, y);
        x.lineTo(cx + bw / 2 - r, y); x.quadraticCurveTo(cx + bw / 2, y, cx + bw / 2, y + r); x.lineTo(cx + bw / 2, T + ph); x.closePath(); x.fill();
        if (i % step === 0) { x.fillStyle = ink; x.fillText(short(labels[i]), cx, H - B + 8); }
      });
    }
  };
  Chart.prototype._donut = function (x, W, H, vals, labels, ds, p, ink) {
    const total = vals.reduce((a, b) => a + b, 0) || 1, cols = Array.isArray(ds.backgroundColor) ? ds.backgroundColor : COLORS;
    const R = Math.min(W, H - 40) / 2 - 6, cx = W / 2, cy = R + 8; let a = -Math.PI / 2;
    vals.forEach((v, i) => { const sw = (v / total) * 6.283 * p; x.beginPath(); x.arc(cx, cy, R, a, a + sw); x.arc(cx, cy, R * .58, a + sw, a, true); x.closePath(); x.fillStyle = cols[i % cols.length]; x.fill(); a += sw; });
    x.font = '12px DM Sans, Arial'; x.textBaseline = 'middle'; x.textAlign = 'left';
    let lx = 8, ly = cy + R + 20;
    labels.forEach((l, i) => { const t = String(l), wd = x.measureText(t).width + 26; if (lx + wd > W) { lx = 8; ly += 18; }
      x.fillStyle = cols[i % cols.length]; x.fillRect(lx, ly - 5, 11, 11); x.fillStyle = ink; x.fillText(t, lx + 16, ly); lx += wd; });
  };
  window.Chart = Chart;
})();
