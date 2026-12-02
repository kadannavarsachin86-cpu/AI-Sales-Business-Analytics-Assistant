/* SalesPilot Motion Kit (v12)
   The 12 principles of animation as small, reusable helpers:
   squash & stretch · anticipation · staging · pose-to-pose · follow-through & overlap ·
   slow in / slow out · arcs · secondary action · snappy timing · exaggeration           */
(function (g) {
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---- SLOW IN / SLOW OUT, SNAPPY TIMING, ANTICIPATION, FOLLOW-THROUGH ------------- */
  const ease = {
    lin: t => t,
    inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),   // slow in + slow out
    in: t => t * t * t,
    out: t => 1 - Math.pow(1 - t, 3),
    snap: t => 1 - Math.pow(1 - t, 5),                                         // snappy: fast start, tiny settle
    back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, // overshoot = follow-through
    wind: t => { const c = 1.70158; return (c + 1) * t * t * t - c * t * t; },  // dips backwards first = anticipation
    elastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * TAU / 3) + 1),
    bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
  };

  /* ---- POSE TO POSE: list the key poses, the engine does the in-betweens ------------
     track([[time, value, 'easeIntoThisPose'], ...]) -> f(time)                          */
  const track = keys => t => {
    const n = keys.length;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < n; i++) {
      const b = keys[i];
      if (t <= b[0]) {
        const a = keys[i - 1], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
        return lerp(a[1], b[1], ease[b[2] || 'inOut'](u));
      }
    }
    return keys[n - 1][1];
  };

  /* ---- FOLLOW-THROUGH / OVERLAPPING ACTION: a damped spring ------------------------- */
  class Spring {
    constructor(k = 180, d = 12, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; this.t = x; }
    step(dt) {
      const n = Math.ceil(dt / (1 / 120));
      const h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - this.d * this.v) * h; this.x += this.v * h; }
      return this.x;
    }
    kick(v) { this.v += v; return this; }
    get rest() { return Math.abs(this.x - this.t) < .004 && Math.abs(this.v) < .02; }
  }

  /* ---- ARCS: nothing natural moves in a straight line --------------------------------- */
  const arc = (x0, y0, x1, y1, h, t) => [lerp(x0, x1, t), lerp(y0, y1, t) - 4 * h * t * (1 - t)];
  const bez = (p0, p1, p2, t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };

  /* ---- SQUASH & STRETCH (area is preserved: wider when shorter) ----------------------- */
  const ss = a => { const sy = Math.max(.2, 1 + a); return [1 / sy, sy]; };

  /* ---- drawing helpers ---------------------------------------------------------------- */
  const rr = (c, x, y, w, h, r) => { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const star = (c, x, y, R, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, d = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fill(); };
  const rgba = (hex, a) => { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const grad = (c, x0, y0, x1, y1, stops) => { const gr = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; };
  /* draw a shape standing on (x, y) so squash/stretch keeps its feet on the ground */
  const body = (c, x, y, sx, sy, rot, fn) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); };
  const shadow = (c, x, y, w, lift) => { const k = 1 / (1 + lift / 90); c.save(); c.fillStyle = `rgba(0,0,0,${.22 * k})`; c.beginPath(); c.ellipse(x, y, w * .5 * k, 4 * k + 1, 0, 0, TAU); c.fill(); c.restore(); };

  /* ---- SECONDARY ACTION: sparkles, dust, confetti -------------------------------------- */
  class Parts {
    constructor() { this.a = []; }
    burst(x, y, n = 12, o = {}) {
      for (let i = 0; i < n; i++) {
        const dir = o.dir != null ? o.dir + (Math.random() - .5) * (o.spread || 6.28) : Math.random() * TAU;
        const s = (o.speed || 140) * (.4 + Math.random() * .8);
        const col = Array.isArray(o.c) ? o.c[(Math.random() * o.c.length) | 0] : (o.c || '#fff');
        this.a.push({ x, y, vx: Math.cos(dir) * s, vy: Math.sin(dir) * s, l: 1, dec: o.dec || 1.8, g: o.g == null ? 260 : o.g, r: (o.r || 2.4) * (.6 + Math.random() * .8), c: col, k: o.k || 'dot', rot: Math.random() * TAU, vr: (Math.random() - .5) * 9 });
      }
    }
    dust(x, y, dir = 0) { this.burst(x, y, 5, { dir: dir || -Math.PI / 2, spread: 2.2, speed: 38, g: -20, dec: 1.6, r: 3.2, c: 'rgba(255,255,255,.55)' }); }
    step(dt) { for (const p of this.a) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= p.dec * dt; p.rot += p.vr * dt; } this.a = this.a.filter(p => p.l > 0); }
    draw(c) {
      for (const p of this.a) {
        c.save(); c.globalAlpha = clamp(p.l * 1.4); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c;
        if (p.k === 'star') star(c, 0, 0, p.r * 2, p.r * .55);
        else if (p.k === 'conf') c.fillRect(-p.r, -p.r * .5, p.r * 2, p.r);
        else { c.beginPath(); c.arc(0, 0, p.r, 0, TAU); c.fill(); }
        c.restore();
      }
    }
  }

  /* ---- A hopping character with anticipation -> stretch -> squash -> settle ------------ */
  class Hopper {
    constructor(x, gy) { this.x = x; this.gy = gy; this.h = 0; this.sx = 1; this.sy = 1; this.rot = 0; this.st = 'idle'; this.tm = 0; this.fx = x; this.tx = x; this.H = 60; this.dur = .6; this.sp = new Spring(380, 13, 0); this.onland = null; this.onlaunch = null; }
    hop(toX, height = 60, dur = .6) { if (this.st !== 'idle') return false; this.st = 'wind'; this.tm = 0; this.fx = this.x; this.tx = toX; this.H = height; this.dur = dur; return true; }
    step(dt) {
      this.tm += dt;
      if (this.st === 'wind') {                              // ANTICIPATION: crouch before the jump
        const u = clamp(this.tm / .16), a = ease.inOut(u);
        this.sy = lerp(1, .66, a); this.sx = 1 / this.sy; this.rot = lerp(0, (this.tx < this.fx ? .1 : -.1), a * .6);
        if (u >= 1) { this.st = 'air'; this.tm = 0; this.onlaunch && this.onlaunch(this); }
      } else if (this.st === 'air') {                        // ARC + STRETCH along the speed
        const u = clamp(this.tm / this.dur);
        this.x = lerp(this.fx, this.tx, ease.inOut(u) * .35 + u * .65);
        this.h = 4 * this.H * u * (1 - u);
        const sp = Math.abs(1 - 2 * u); this.sy = 1 + .3 * sp; this.sx = 1 / this.sy; this.rot = (this.tx < this.fx ? -1 : 1) * (1 - 2 * u) * .22;
        if (u >= 1) { this.st = 'land'; this.h = 0; this.sp.x = -.42; this.sp.v = 0; this.sp.t = 0; this.onland && this.onland(this); }
      } else if (this.st === 'land') {                       // SQUASH, then FOLLOW-THROUGH wobble
        this.sp.step(dt); this.sy = 1 + this.sp.x; this.sx = 1 / this.sy; this.rot *= .8;
        if (this.sp.rest) { this.st = 'idle'; this.sy = this.sx = 1; this.rot = 0; }
      }
    }
  }

  /* ---- Drop-in with a proper bounce (stretch falling, squash on impact) ---------------- */
  const dropY = track([[0, -1], [.3, 0, 'in'], [.42, -.14, 'out'], [.54, 0, 'in'], [.6, 0]]);
  const dropS = track([[0, 1.2], [.29, 1.2], [.33, .68, 'out'], [.44, 1.12, 'out'], [.56, .93, 'inOut'], [.68, 1, 'inOut']]);

  /* ---- DOM helpers (iframe auto height) ------------------------------------------------ */
  function fit(el) {
    try { const f = window.frameElement; if (!f) return; const h = Math.ceil((el || document.body).getBoundingClientRect().height) + 2; f.style.height = h + 'px'; f.setAttribute('height', h); } catch (e) { /* cross-origin: keep fallback height */ }
  }
  function autoFit(el) { fit(el); try { new ResizeObserver(() => fit(el)).observe(el); } catch (e) { /* old browser */ } }

  /* ---- Canvas runner: DPR, resize, pointer, visibility, reduced-motion ----------------- */
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function run(cv, scene) {
    const ctx = cv.getContext('2d');
    const ptr = { x: -999, y: -999, down: false, inside: false };
    let W = 0, H = 0, last = 0, t = 0, raf = 0, ready = false;
    function size() {
      const d = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h || (w === W && h === H && ready)) return;
      W = w; H = h; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      scene.init && scene.init(W, H); ready = true; t = 0;
      if (reduced()) settle();
    }
    function tick(dt) { t += dt; scene.update && scene.update(dt, t, ptr); ctx.clearRect(0, 0, W, H); scene.draw(ctx, W, H, t, ptr); }
    function settle() { for (let i = 0; i < 150; i++) { t += 1 / 30; scene.update && scene.update(1 / 30, t, ptr); } ctx.clearRect(0, 0, W, H); scene.draw(ctx, W, H, t, ptr); }
    function frame(ts) { raf = 0; if (!ready) { size(); } if (ready) { const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; tick(dt); } raf = requestAnimationFrame(frame); }
    function start() { if (!raf && !reduced()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointermove', e => { [ptr.x, ptr.y] = pos(e); ptr.inside = true; });
    cv.addEventListener('pointerleave', () => { ptr.x = ptr.y = -999; ptr.inside = false; });
    cv.addEventListener('pointerdown', e => { [ptr.x, ptr.y] = pos(e); ptr.down = true; scene.tap && scene.tap(ptr.x, ptr.y); });
    addEventListener('pointerup', () => { ptr.down = false; });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));   // fixes "frozen after tab switch"
    try { new ResizeObserver(size).observe(cv); } catch (e) { addEventListener('resize', size); }
    size(); start();
    const ctl = { advance(sec) { size(); for (let i = 0; i < Math.round(sec * 60); i++) tick(1 / 60); }, ptr, scene, stop, start };
    window.__spCtl = ctl;                                    // handy for tests / debugging
    return ctl;
  }

  /* letters wind up, shoot up, squash on landing, settle (anticipation + overshoot + follow-through) */
  function popLetters(el) {
    const keys = [
      { transform: 'translateY(30px) scale(1,1)', opacity: 0, offset: 0 },
      { transform: 'translateY(34px) scale(1.18,.78)', opacity: 1, offset: .22, easing: 'cubic-bezier(.3,0,.2,1)' },
      { transform: 'translateY(-14px) scale(.86,1.24)', offset: .55, easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: 'translateY(2px) scale(1.1,.9)', offset: .76 },
      { transform: 'translateY(-2px) scale(.98,1.03)', offset: .9 },
      { transform: 'none', offset: 1 }];
    [...el.children].forEach((sp, i) => sp.animate(keys, { duration: 700, delay: 80 + i * 34, fill: 'backwards' }));
  }
  function splitLetters(el, text) { el.innerHTML = ''; [...text].forEach(ch => { const sp = document.createElement('span'); sp.textContent = ch === ' ' ? '\u00a0' : ch; sp.style.display = 'inline-block'; el.appendChild(sp); }); }

  g.M = { popLetters, splitLetters, TAU, clamp, lerp, ease, track, Spring, arc, bez, ss, rr, star, rgba, grad, body, shadow, Parts, Hopper, dropY, dropS, fit, autoFit, run, reduced };
})(window);
