/* SalesPilot MOTION v6 - the behaviour half (see motion.css for the style half).
   Every effect is optional: if this file fails, the shop still works normally. */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;      // user asked for less motion
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;  // mouse (not touch)
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // slow in, slow out
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  document.documentElement.classList.add('m-ready');

  /* ---------- sparkles: tiny pieces fly out on arcs (gravity pulls them down) ---------- */
  const COLORS = ['#ffb703', '#fb5607', '#ff006e', '#8338ec', '#3a86ff', '#12b886'];
  function burst(x, y, o = {}) {
    if (RM) return;
    const n = o.n || 16, colors = o.colors || COLORS, power = o.power || 1;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'spark';
      const s = rand(6, 11);
      p.style.cssText = `width:${s}px;height:${Math.random() < .5 ? s : s / 2}px;background:${colors[i % colors.length]};border-radius:${Math.random() < .5 ? '50%' : '2px'}`;
      document.body.appendChild(p);
      const ang = o.up ? rand(-Math.PI * .95, -Math.PI * .05) : rand(0, Math.PI * 2);
      const sp = rand(90, 230) * power, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
      const g = 420, dur = rand(650, 1000), spin = rand(-540, 540), N = 18, frames = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N, sec = t * dur / 1000;
        frames.push({ transform: `translate(${x + vx * sec}px,${y + vy * sec + .5 * g * sec * sec}px) rotate(${spin * t}deg) scale(${1 - t * .8})`,
                      opacity: t > .7 ? 1 - (t - .7) / .3 : 1 });
      }
      p.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' }).onfinish = () => p.remove();
    }
  }

  /* ---------- toast message (top-right, squashes in, slides out) ---------- */
  let box;
  function toast(msg, type = 'success') {
    if (!box) { box = document.createElement('div'); box.className = 'm-toasts'; document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'm-toast ' + type; t.setAttribute('role', 'status'); t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 500); }, type === 'error' ? 4800 : 3200);
  }

  /* ---------- the product flies to the cart ON AN ARC, stretching along its path ---------- */
  function flyToCart(src, done) {
    const cart = $('.cartlink');
    if (!cart || !src || RM) return done();
    const a = center(src), b = center(cart), SZ = 64;
    const ghost = document.createElement('div'); ghost.className = 'fly-ghost';
    const im = src.querySelector('img');
    if (im) { const c = im.cloneNode(); c.removeAttribute('onerror'); c.removeAttribute('loading'); ghost.appendChild(c); }
    else ghost.textContent = (src.textContent || '🛍').trim().slice(0, 2);
    document.body.appendChild(ghost);

    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - clamp(dist * .45, 110, 260);     // control point = height of the arc
    const P = t => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x,
                      y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y });
    const first = P(.04), dx = first.x - a.x, dy = first.y - a.y, dl = Math.hypot(dx, dy) || 1;
    const frames = [];
    const put = (offset, x, y, sx, sy, ang = 0, opacity = 1) => frames.push({ offset,
      transform: `translate(${x - SZ / 2}px,${y - SZ / 2}px) rotate(${ang}rad) scale(${sx},${sy}) rotate(${-ang}rad)`, opacity });
    put(0, a.x, a.y, 1, 1);
    put(.08, a.x - dx / dl * 12, a.y - dy / dl * 12, 1.14, .84);          // anticipation: pull back + squash
    put(.15, a.x - dx / dl * 12, a.y - dy / dl * 12, 1.14, .84);
    const N = 32, path = dist * 1.3;
    for (let i = 1; i <= N; i++) {
      const t = i / N, e = easeInOut(t), p = P(e), q = P(clamp(e + .02, 0, 1));
      const vx = q.x - p.x, vy = q.y - p.y, ang = Math.atan2(vy, vx);
      const sp = clamp(Math.hypot(vx, vy) / (path * .03), 0, 1);           // fast = more stretch, slow = round
      const s = 1 - .78 * e;
      put(.15 + .85 * t, p.x, p.y, s * (1 + .6 * sp), s * (1 - .32 * sp), ang, t > .92 ? 1 - (t - .92) / .08 : 1);
    }
    ghost.animate(frames, { duration: 900, easing: 'linear', fill: 'forwards' }).onfinish = () => { ghost.remove(); done(); };
  }

  function landInCart(count) {
    const c = $('.cartlink'); if (!c) return;
    const b = c.querySelector('b'); if (b && count != null) b.textContent = count;
    c.classList.remove('bump'); if (b) b.classList.remove('pop');
    void c.offsetWidth; c.classList.add('bump'); if (b) b.classList.add('pop');          // secondary action: cart wiggles + badge pops
    const p = center(c); burst(p.x, p.y, { n: 12, power: .8, colors: ['#ffb703', '#ff6fa5', '#8b7cff'] });
  }

  /* ---------- forms: add-to-cart (fly), remove-from-cart (slide away), others (button squashes) ---------- */
  document.addEventListener('submit', e => {
    const f = e.target; if (e.defaultPrevented || !(f instanceof HTMLFormElement)) return;
    const action = f.getAttribute('action') || '';

    if (action === '/shop/add' && !RM && $('.cartlink')) {
      e.preventDefault(); if (f.dataset.busy) return; f.dataset.busy = '1';
      const btn = f.querySelector('button'), card = f.closest('.product-card');
      const src = (card && $('.pic', card)) || $('.detail .pic');
      const orig = btn ? btn.textContent : '';
      if (btn) btn.classList.add('m-go');
      const result = fetch(action, { method: 'POST', body: new FormData(f), credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } })
        .then(r => r.json()).catch(() => null);
      setTimeout(() => flyToCart(src, async () => {
        const d = await result; delete f.dataset.busy;
        if (!d) { f.submit(); return; }                                    // fetch failed -> normal page post
        if (d.ok) {
          landInCart(d.count); toast(d.message, 'success');
          if (btn) { btn.textContent = '✓ Added'; btn.classList.add('ok'); setTimeout(() => { btn.textContent = orig; btn.classList.remove('ok'); }, 1400); }
        } else { toast(d.message, 'error'); if (btn) { btn.classList.add('shake'); } }
      }), 120);
      return;
    }

    if (/^\/(shop|cart)\/remove\//.test(action) && !RM) {
      const row = f.closest('.list-row');
      if (row) { e.preventDefault(); row.classList.add('removing'); setTimeout(() => f.submit(), 330); return; }
    }

    const b = f.querySelector('button:not([type=button])');
    if (b && !b.disabled && !RM) b.classList.add('sending');               // instant feedback: button breathes while sending
  });

  /* ---------- clicks: button wind-up + smooth page exit ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : e.target.parentElement;
    const btn = t && t.closest('.btn'); if (btn && !btn.disabled && !RM) { btn.classList.remove('m-go'); void btn.offsetWidth; btn.classList.add('m-go'); }
    const a = t && t.closest('a[href]');
    if (!a || RM || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.dataset.nomotion) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    if (/\.(csv|xlsx|pdf)$/i.test(u.pathname) || u.pathname.startsWith('/export/')) return;
    e.preventDefault(); const m = $('main'); if (m) m.classList.add('leaving');
    setTimeout(() => { location.href = u.href; }, 150);
  });
  addEventListener('pageshow', e => { if (e.persisted) { const m = $('main'); if (m) m.classList.remove('leaving'); $$('.sending').forEach(b => b.classList.remove('sending')); } });

  /* clean-up so animations can replay */
  const CLEAN = { launch: 'm-go', cartBump: 'bump', badgePop: 'pop', starPop: 'pop', shake: 'shake' };
  document.addEventListener('animationend', e => { const c = CLEAN[e.animationName]; if (c && e.target.classList) e.target.classList.remove(c); });

  /* ---------- star rating: stars light up one after another, big sparkle on the chosen one ---------- */
  document.addEventListener('change', e => {
    const inp = e.target; if (RM || !inp.matches || !inp.matches('.rate input')) return;
    const v = +inp.value;
    $$('.rate label', inp.closest('.rate')).forEach(l => {
      const n = +(l.getAttribute('for') || '').replace('s', ''); if (!n || n > v) return;
      l.style.setProperty('--d', (n - 1) * 70 + 'ms'); l.classList.remove('pop'); void l.offsetWidth; l.classList.add('pop');
    });
    const lb = inp.nextElementSibling;
    setTimeout(() => { if (!lb) return; const c = center(lb); burst(c.x, c.y, { n: 8 + v * 3, up: true, power: .9, colors: ['#ffb703', '#ffd166', '#fff3b0', '#ff9f1c'] }); }, (v - 1) * 70 + 120);
  });

  /* ---------- product cards: 3D tilt that follows the mouse with spring follow-through ---------- */
  function tilt(card) {
    let rx = 0, ry = 0, vx = 0, vy = 0, tx = 0, ty = 0, lift = 0, lt = 0, active = false, raf = 0;
    const K = .14, D = .74;                                                // spring stiffness / damping -> small overshoot
    const step = () => {
      vx += (tx - rx) * K; vx *= D; rx += vx; vy += (ty - ry) * K; vy *= D; ry += vy; lift += (lt - lift) * .18;
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(${(-lift).toFixed(2)}px) scale(${(1 + lift * .0025).toFixed(4)})`;
      card.style.setProperty('--px', (ry * 1.2).toFixed(2) + 'px'); card.style.setProperty('--py', (-rx * 1.2).toFixed(2) + 'px');
      const rest = Math.abs(vx) < .01 && Math.abs(vy) < .01 && Math.abs(tx - rx) < .05 && Math.abs(ty - ry) < .05 && Math.abs(lt - lift) < .1;
      if (rest && !active) { card.style.transform = ''; card.classList.remove('tilting'); card.style.removeProperty('--px'); card.style.removeProperty('--py'); raf = 0; return; }
      raf = requestAnimationFrame(step);
    };
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      tx = -ny * 9; ty = nx * 11; lt = 8; if (!active) { active = true; card.classList.add('tilting'); } if (!raf) raf = requestAnimationFrame(step);
    });
    card.addEventListener('pointerleave', () => { active = false; tx = 0; ty = 0; lt = 0; if (!raf) raf = requestAnimationFrame(step); });
  }
  if (!RM && FINE) $$('.shop-card').forEach(tilt);

  /* ---------- numbers count up (slow out), then pop once ---------- */
  if (!RM) $$('.stat strong').forEach(el => {
    if (el.children.length) return;
    const txt = el.textContent, m = txt.match(/\d[\d,]*(\.\d+)?/); if (!m) return;
    const raw = m[0], val = parseFloat(raw.replace(/,/g, '')); if (!isFinite(val) || val === 0) return;
    const dec = (raw.split('.')[1] || '').length, comma = raw.includes(','), pre = txt.slice(0, m.index), post = txt.slice(m.index + raw.length);
    const fmt = v => (comma ? v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec));
    const T0 = performance.now() + 250, DUR = 1000; el.textContent = pre + fmt(0) + post;
    const tick = now => {
      const t = clamp((now - T0) / DUR, 0, 1); el.textContent = pre + fmt(val * easeOut(t)) + post;
      if (t < 1) requestAnimationFrame(tick); else { el.textContent = txt; el.classList.add('land'); }
    };
    requestAnimationFrame(tick);
  });

  /* ---------- staging: key blocks enter one after another ---------- */
  $$('.page-head,.hero,.welcome-banner,.filters,.detail,.rev-sum').forEach((el, i) => { el.style.setProperty('--md', i * 90 + 'ms'); el.classList.add('m-in'); });

  /* ---------- flash messages: confetti for good news, shake for bad news, auto-dismiss ---------- */
  $$('.flash').forEach((f, i) => {
    if (f.classList.contains('success') && !RM) { const r = f.getBoundingClientRect(); setTimeout(() => burst(r.left + 28, r.top + r.height / 2, { n: 18, up: true, power: 1.1 }), 380 + i * 150); }
    setTimeout(() => f.classList.add('out'), f.classList.contains('error') ? 6500 : 4600);
  });
  if ($('.flash.error') && $('.auth-box')) $('.auth-box').classList.add('shake');
})();
