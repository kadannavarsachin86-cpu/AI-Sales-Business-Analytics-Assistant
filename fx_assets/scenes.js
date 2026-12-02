/* SalesPilot hero scenes (v12): one small canvas "short film" per page.
   Every scene mixes the 12 principles: anticipation -> action -> follow-through, arcs, squash & stretch, secondary action. */
(function () {
  const { clamp, lerp, ease, track, Spring, arc, rr, star, rgba, grad, body, shadow, Parts, Hopper, dropY, dropS, TAU } = M;
  const S = {};
  const PAL = ['#fde68a', '#a7f3d0', '#fbcfe8', '#93c5fd', '#c4b5fd'];

  function layout(s, W, H) { s.W = W; s.H = H; s.ax = Math.max(W * .5, W - 250); s.aw = W - s.ax; s.gy = H - 24; s.u = clamp(H / 150, .8, 1.15); }
  function floor(c, s) { c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, s.ax - 6, s.gy + 1, s.aw + 6, 3, 2); c.fill(); }
  function star5(c, x, y, R, r, rot) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fill(); }
  function box(c, w, col, ribbon) {                       // a gift-wrapped product box standing on y=0
    c.fillStyle = col; rr(c, -w / 2, -w, w, w, w * .22); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-w * .08, -w, w * .16, w);
    if (ribbon !== false) { c.beginPath(); c.ellipse(-w * .14, -w - 1, w * .15, w * .09, -.5, 0, TAU); c.ellipse(w * .14, -w - 1, w * .15, w * .09, .5, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.07)'; rr(c, -w / 2, -w * .28, w, w * .28, w * .2); c.fill();
  }
  function coin(c, x, y, r, ang) { c.save(); c.translate(x, y); c.scale(Math.max(.12, Math.abs(Math.cos(ang))), 1); c.fillStyle = '#fbbf24'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#f59e0b'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * .7, 0, TAU); c.stroke(); c.fillStyle = '#b45309'; c.font = `700 ${r * 1.1}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 0, 1); c.restore(); }

  /* ------------------------------------------------------------------ SHOP: boxes do "the wave" */
  S.shop = () => {
    const s = { parts: new Parts(), hs: [] };
    s.init = (W, H) => {
      layout(s, W, H); s.hs = [];
      for (let i = 0; i < 4; i++) {
        const h = new Hopper(s.ax + s.aw * (.14 + .72 * i / 3), s.gy); h.i = i; h.cyc = -1;
        h.onland = hh => { s.parts.dust(hh.x - 14, s.gy); s.parts.dust(hh.x + 14, s.gy); s.parts.burst(hh.x, s.gy - 34 * s.u, 3, { k: 'star', speed: 80, dir: -1.57, spread: 2.4, r: 2 }); };
        s.hs.push(h);
      }
    };
    s.update = (dt, t) => {
      s.parts.step(dt); const cyc = Math.floor(t / 3.1), ph = t - cyc * 3.1;
      s.hs.forEach((h, i) => { if (h.cyc !== cyc && ph >= .3 + i * .27) { h.cyc = cyc; h.hop(h.x, 52 * s.u, .55); } h.step(dt); });
    };
    s.tap = (x) => { s.hs.forEach((h, i) => setTimeout(() => h.hop(h.x, 70 * s.u, .6), i * 90)); };
    s.draw = (c) => {
      floor(c, s); const w = 36 * s.u;
      s.hs.forEach((h, i) => { shadow(c, h.x, s.gy + 2, w + 10, h.h); body(c, h.x, s.gy - h.h, h.sx, h.sy, h.rot, () => { box(c, w, PAL[i]); c.font = `${w * .5}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(['🎧', '⌚', '🎒', '☕'][i], 0, -w * .5); }); });
      s.parts.draw(c);
    };
    return s;
  };

  /* ---------------------------------------------------------------- CART: catch, wobble, roll away */
  S.cart = () => {
    const s = { parts: new Parts(), sq: new Spring(240, 9, 0), rot: new Spring(200, 7, 0), CY: 5.5, ev: [] };
    const off = track([[0, -1.25], [.6, 0, 'back'], [4.3, 0], [4.55, -.07, 'inOut'], [5.2, 1.6, 'in'], [5.5, 1.6]]);   // enter w/ overshoot, anticipate, exit
    const LAND = [1.75, 2.75, 3.75], FLY = .78;
    s.init = (W, H) => { layout(s, W, H); s.ev = [false, false, false]; s.last = 0; };
    s.cx = ph => s.ax + s.aw * .64 + off(ph) * s.aw * .9;
    s.update = (dt, t) => {
      const ph = t % s.CY; if (ph < s.last) s.ev = [false, false, false]; s.last = ph;
      s.parts.step(dt); s.sq.step(dt); s.rot.step(dt);
      LAND.forEach((L, i) => { if (!s.ev[i] && ph >= L) { s.ev[i] = true; s.sq.kick(-11); s.rot.kick(i % 2 ? 6 : -6); s.parts.burst(s.cx(ph), s.gy - 50 * s.u, 6, { k: 'star', dir: -1.57, spread: 2.6, speed: 100, r: 2.2 }); } });
    };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, cx = s.cx(ph); floor(c, s);
      let dip = 0; LAND.forEach(L => { if (ph > L - .16 && ph < L) dip -= .06 * ease.inOut((ph - (L - .16)) / .16); });   // anticipation: cart ducks before the catch
      const sy = Math.max(.6, 1 + s.sq.x * .045 + dip), sx = 1 / sy;
      shadow(c, cx, s.gy + 2, 70 * u, 0);
      const landed = LAND.filter(L => ph >= L).length;
      body(c, cx, s.gy, sx, sy, s.rot.x * .012, () => {
        c.save(); c.scale(u, u);
        for (let i = 0; i < landed; i++) { const lt = ph - LAND[i]; const by = -40 - Math.min(6, 8 * Math.exp(-lt * 6) * Math.abs(Math.cos(lt * 18))); c.fillStyle = PAL[(i * 2) % 5]; rr(c, -20 + i * 15, by - 14, 16, 16, 5); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.moveTo(-30, -44); c.lineTo(30, -44); c.lineTo(22, -14); c.lineTo(-22, -14); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(124,58,237,.25)'; c.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 12, -43); c.lineTo(i * 9, -15); c.stroke(); }
        c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-30, -44); c.lineTo(-38, -58); c.lineTo(-50, -58); c.stroke();
        for (const wx of [-13, 13]) { c.save(); c.translate(wx, -6); c.rotate(cx / 5); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.fillStyle = 'rgba(124,58,237,.5)'; c.fillRect(-1, -5, 2, 10); c.restore(); }
        c.restore();
      });
      LAND.forEach((L, i) => {                                      // flying items travel on ARCS and stretch along their speed
        const lt = ph - (L - FLY); if (lt < 0 || lt > FLY) return;
        const u2 = lt / FLY, tx = s.cx(L), x0 = s.ax + s.aw * .04, y0 = s.gy - 78 * u, y1 = s.gy - 48 * u;
        const [x, y] = arc(x0, y0, tx, y1, 46 * u, ease.inOut(u2) * .3 + u2 * .7), [xn, yn] = arc(x0, y0, tx, y1, 46 * u, Math.min(1, ease.inOut(u2 + .02) * .3 + (u2 + .02) * .7));
        const ang = Math.atan2(yn - y, xn - x), st = 1 + .55 * Math.abs(Math.sin(u2 * Math.PI)) * .6;
        c.save(); c.translate(x, y); c.rotate(ang); c.scale(st, 1 / st); c.fillStyle = PAL[(i * 2) % 5]; rr(c, -9, -9, 18, 18, 5); c.fill(); c.restore();
      });
      s.parts.draw(c);
    };
    return s;
  };

  /* ---------------------------------------------------- ORDERS: truck delivers a parcel to a house */
  S.orders = () => {
    const s = { parts: new Parts(), lean: new Spring(220, 7, 0), house: new Spring(300, 9, 0), CY: 5.6, ev: {}, last: 0, dustT: 0 };
    const X = track([[0, -.6], [1.5, .16, 'inOut'], [3.45, .16], [3.75, .125, 'inOut'], [4.7, 1.6, 'in'], [5.6, 1.6]]);   // slow in/out, wind-up, exit
    s.init = (W, H) => { layout(s, W, H); s.ev = {}; };
    s.update = (dt, t) => {
      const ph = t % s.CY; if (ph < s.last) s.ev = {}; s.last = ph; s.parts.step(dt); s.lean.step(dt); s.house.step(dt);
      const fire = (k, T, fn) => { if (!s.ev[k] && ph >= T) { s.ev[k] = 1; fn(); } };
      fire('stop', 1.5, () => s.lean.kick(5));            // follow-through: body nods forward when braking
      fire('wind', 3.45, () => s.lean.kick(-6));          // anticipation: rocks back before leaving
      fire('go', 3.85, () => s.lean.kick(4));
      fire('hit', 2.85, () => { s.house.kick(-9); s.parts.burst(s.ax + s.aw * .84, s.gy - 34 * s.u, 12, { k: 'star', c: ['#fde68a', '#fff', '#a7f3d0'], dir: -1.57, spread: 3.4, speed: 130, r: 2.4 }); });
      const mv = Math.abs(X(ph + .02) - X(ph - .02)) > .001; s.dustT -= dt;
      if (mv && s.dustT <= 0) { s.dustT = .07; s.parts.dust(s.ax + s.aw * X(ph) - 34 * s.u, s.gy, Math.PI); }
    };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, f = X(ph), tx = s.ax + s.aw * f; floor(c, s);
      const hx = s.ax + s.aw * .84, hs = Math.max(.7, 1 + s.house.x * .04);       // the house squashes when the parcel lands
      body(c, hx, s.gy, 1 / hs, hs, 0, () => { c.save(); c.scale(u, u); c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, -22, -36, 44, 36, 5); c.fill(); c.fillStyle = '#fbcfe8'; c.beginPath(); c.moveTo(-28, -35); c.lineTo(0, -58); c.lineTo(28, -35); c.closePath(); c.fill(); c.fillStyle = '#7c3aed'; rr(c, -6, -22, 12, 22, 4); c.fill(); c.restore(); });
      const bp = track([[2.7, 0], [2.95, 1.35, 'snap'], [3.2, .95, 'inOut'], [3.4, 1, 'inOut']])(ph);   // delivered badge pops with overshoot
      if (bp > 0) { c.save(); c.translate(hx + 20 * u, s.gy - 62 * u); c.scale(bp, bp); c.fillStyle = '#34d399'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(-1, 3.5); c.lineTo(5, -3.5); c.stroke(); c.restore(); }
      const spd = X(ph + .02) - X(ph - .02), bob = Math.abs(spd) > .001 ? Math.sin(tx * .28) * 1.3 : 0;
      shadow(c, tx, s.gy + 2, 84 * u, 0);
      body(c, tx, s.gy + bob, 1, 1, s.lean.x * .008, () => {
        c.save(); c.scale(u, u);
        c.fillStyle = '#fff'; rr(c, -36, -40, 44, 30, 6); c.fill();                                       // cargo box
        for (let i = 0; i < 2; i++) { const b = Math.abs(Math.sin(t * 7 + i * 1.7)) * (Math.abs(spd) > .001 ? 3 : 0); c.fillStyle = PAL[i * 2]; rr(c, -30 + i * 17, -49 - b, 14, 12, 3); c.fill(); }   // secondary action: parcels jiggle
        c.fillStyle = '#fde68a'; rr(c, 10, -32, 26, 22, 6); c.fill(); c.fillStyle = 'rgba(124,58,237,.35)'; rr(c, 22, -29, 11, 10, 3); c.fill();
        c.fillStyle = 'rgba(124,58,237,.9)'; c.font = '800 11px system-ui'; c.textAlign = 'center'; c.fillText('SP', -14, -21);
        for (const wx of [-22, 22]) { c.save(); c.translate(wx, -8); c.rotate(tx / 6); c.fillStyle = '#312e81'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-1, -6, 2, 12); c.fillRect(-6, -1, 12, 2); c.restore(); }
        c.restore();
      });
      const pt = (ph - 2.0) / .85;                                                                          // parcel flies on an ARC from truck to door
      if (pt > 0 && pt < 1) { const [x, y] = arc(s.ax + s.aw * .16 + 14 * u, s.gy - 50 * u, hx, s.gy - 22 * u, 52 * u, ease.inOut(pt)); c.save(); c.translate(x, y); c.rotate(pt * 5); const st = 1 + .25 * Math.sin(pt * Math.PI); c.scale(st, 1 / st); c.fillStyle = '#fbcfe8'; rr(c, -8, -8, 16, 16, 4); c.fill(); c.restore(); }
      s.parts.draw(c);
    };
    return s;
  };

  /* -------------------------------------------------- DASHBOARD: bars wind up, shoot up, settle */
  S.dashboard = () => {
    const s = { parts: new Parts(), V: [.42, .66, .5, .92, .74], CY: 5.6, ev: {}, last: 0 };
    const hT = track([[0, 0], [.13, .02, 'inOut'], [.55, 1.1, 'snap'], [.8, .97, 'inOut'], [1, 1, 'inOut']]);
    const wT = track([[0, 1], [.12, 1.22, 'inOut'], [.4, .88, 'out'], [.75, 1, 'inOut']]);
    s.init = (W, H) => { layout(s, W, H); s.ev = {}; };
    s.update = (dt, t) => { const ph = t % s.CY; if (ph < s.last) s.ev = {}; s.last = ph; s.parts.step(dt); s.V.forEach((v, i) => { const L = ph - i * .12; if (!s.ev[i] && L >= .55) { s.ev[i] = 1; s.parts.burst(s.ax + s.aw * (.1 + .8 * i / 4), s.gy - v * 84 * s.u, 3, { k: 'star', dir: -1.57, spread: 2.4, speed: 70, r: 1.8 }); } }); };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, maxH = 88 * u, pts = [];
      floor(c, s); const fall = 1 - ease.in(clamp((ph - 4.7) / .6));
      s.V.forEach((v, i) => {
        const x = s.ax + s.aw * (.1 + .8 * i / 4), L = ph - i * .12, h = Math.max(0, v * maxH * hT(L) * fall), w = 22 * u * wT(L);
        c.fillStyle = grad(c, 0, s.gy - h, 0, s.gy, ['rgba(255,255,255,.98)', 'rgba(255,255,255,.55)']); rr(c, x - w / 2, s.gy - h, w, h, 7); c.fill();
        pts.push([x, s.gy - v * maxH - 10 * u]);
      });
      const p = ease.inOut(clamp((ph - 1.7) / 1.3)) * fall;                                    // a line follows the bar tops on a smooth path
      if (p > 0) {
        const total = pts.length - 1, f = p * total, k = Math.min(total - 1, Math.floor(f)), r = f - k;
        c.strokeStyle = '#fde68a'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < k; i++) c.lineTo(pts[i + 1][0], pts[i + 1][1]);
        const hx = lerp(pts[k][0], pts[k + 1][0], r), hy = lerp(pts[k][1], pts[k + 1][1], r); c.lineTo(hx, hy); c.stroke();
        c.fillStyle = 'rgba(253,230,138,.35)'; c.beginPath(); c.arc(hx, hy, 9 + 2 * Math.sin(t * 8), 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, 4.5, 0, TAU); c.fill();   // glow head = secondary action
      }
      const cb = Math.sin(t * 2.4) * 3, ca = t * 3.2; coin(c, s.ax + s.aw * .9, s.gy - 108 * u + cb, 10 * u, ca);
      s.parts.draw(c);
    };
    return s;
  };

  /* --------------------------------------------------------- PRODUCTS: boxes drop, squash, stack */
  S.products = () => {
    const s = { parts: new Parts(), CY: 6.2, ev: {}, last: 0 };
    s.init = (W, H) => { layout(s, W, H); s.ev = {}; };
    const slots = [[.25, 0], [.5, 0], [.75, 0], [.375, 1], [.625, 1], [.5, 2]];
    s.update = (dt, t) => { const ph = t % s.CY; if (ph < s.last) s.ev = {}; s.last = ph; s.parts.step(dt);
      slots.forEach((sl, i) => { const L = ph - (.3 + i * .38); if (!s.ev[i] && L >= .3) { s.ev[i] = 1; const x = s.ax + s.aw * sl[0], y = s.gy - sl[1] * 34 * s.u; s.parts.dust(x - 12, y); s.parts.dust(x + 12, y); } });
      if (!s.ev.top && ph >= 3.4) { s.ev.top = 1; s.parts.burst(s.ax + s.aw * .5, s.gy - 100 * s.u, 14, { k: 'star', c: ['#fde68a', '#fff', '#fbcfe8'], dir: -1.57, spread: 4, speed: 150, r: 2.4 }); } };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, w = 34 * u; floor(c, s);
      const bye = 1 - ease.in(clamp((ph - 5.3) / .45)) + .08 * Math.sin(clamp((ph - 5.3) / .45) * Math.PI);   // anticipation puff then vanish
      slots.forEach((sl, i) => {
        const L = ph - (.3 + i * .38); if (L < 0) return;
        const x = s.ax + s.aw * sl[0], base = s.gy - sl[1] * (w - 1); let y = base + dropY(L) * 120 * u, sy = dropS(L);
        if (i === 5) { const j = clamp((ph - 3.4) / .6); y -= Math.sin(j * Math.PI) * 26 * u; if (j > 0 && j < 1) sy = 1 + .18 * Math.cos(j * Math.PI * 2) * -1; }   // top box "tada" hop
        const sc = Math.max(0, bye);
        shadow(c, x, base + 2, w + 8, base - y);
        body(c, x, y, sc / sy, sc * sy, 0, () => box(c, w, PAL[i % 5], i === 5));
      });
      s.parts.draw(c);
    };
    return s;
  };

  /* -------------------------------------------------------------- POS: coins into the till */
  S.pos = () => {
    const s = { parts: new Parts(), sq: new Spring(260, 9, 0), CY: 5.8, ev: {}, last: 0, shown: 0, tgt: 0 };
    const COIN = [.5, 1.4, 2.3], FLY = .72, AMT = [120, 460, 1040];
    s.init = (W, H) => { layout(s, W, H); s.ev = {}; s.shown = 0; s.tgt = 0; };
    s.update = (dt, t) => {
      const ph = t % s.CY; if (ph < s.last) { s.ev = {}; s.tgt = 0; s.shown = 0; } s.last = ph; s.parts.step(dt); s.sq.step(dt); s.shown += (s.tgt - s.shown) * Math.min(1, dt * 9);
      COIN.forEach((L, i) => { if (!s.ev[i] && ph >= L + FLY) { s.ev[i] = 1; s.sq.kick(-10); s.tgt = AMT[i]; s.parts.burst(s.ax + s.aw * .66, s.gy - 52 * s.u, 6, { k: 'star', c: ['#fde68a', '#fff'], dir: -1.57, spread: 2.8, speed: 110, r: 2.2 }); } });
      if (!s.ev.ding && ph >= 3.1) { s.ev.ding = 1; s.parts.burst(s.ax + s.aw * .66, s.gy - 70 * s.u, 14, { k: 'star', c: ['#fde68a', '#a7f3d0', '#fff'], dir: -1.57, spread: 3.6, speed: 150, r: 2.6 }); }
    };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, tx = s.ax + s.aw * .66; floor(c, s);
      const rh = track([[3.1, 0], [3.7, 40, 'snap'], [4.7, 40], [5.2, 0, 'in']])(ph) * u;                      // receipt slides out: slow in / slow out
      if (rh > 1) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(tx + 8 * u, s.gy - 46 * u); c.lineTo(tx + 8 * u, s.gy - 46 * u - rh); for (let i = 0; i < 6; i++) c.lineTo(tx + (8 + 4 * (i + 1)) * u * 1, s.gy - 46 * u - rh - (i % 2 ? 0 : 3)); c.lineTo(tx + 32 * u, s.gy - 46 * u); c.closePath(); c.fill(); c.fillStyle = 'rgba(124,58,237,.35)'; for (let i = 0; i < Math.floor(rh / 8); i++) c.fillRect(tx + 11 * u, s.gy - 50 * u - i * 8, 17 * u, 2); }
      const sy = Math.max(.7, 1 + s.sq.x * .04);
      shadow(c, tx, s.gy + 2, 84 * u, 0);
      body(c, tx, s.gy, 1 / sy, sy, 0, () => {
        c.save(); c.scale(u, u); c.fillStyle = '#fff'; rr(c, -36, -44, 72, 44, 9); c.fill(); c.fillStyle = '#4c1d95'; rr(c, -28, -39, 56, 15, 4); c.fill();
        c.fillStyle = '#a7f3d0'; c.font = '700 11px ui-monospace,Consolas,monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('₹' + Math.round(s.shown).toLocaleString('en-IN'), 24, -31.5);
        c.fillStyle = 'rgba(124,58,237,.25)'; for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) rr(c, -28 + k * 14.5, -18 + r * 9, 11, 6, 2), c.fill();
        c.restore();
      });
      COIN.forEach(L => {
        const lt = (ph - L) / FLY; if (lt < 0 || lt > 1) return;
        const [x, y] = arc(s.ax + s.aw * .06, s.gy - 90 * u, tx, s.gy - 50 * u, 52 * u, ease.inOut(lt) * .3 + lt * .7); coin(c, x, y, 9 * u, lt * 14);
      });
      s.parts.draw(c);
    };
    return s;
  };

  /* ---------------------------------------------- RETURNS: wind-up, whip around, overshoot, settle */
  S.returns = () => {
    const s = { parts: new Parts(), CY: 4.8, ev: {}, last: 0 };
    const A = track([[0, 0], [.5, 0], [.9, -.6, 'inOut'], [1.65, TAU + .4, 'snap'], [2.15, TAU, 'inOut'], [4.6, TAU], [4.8, TAU]]);
    s.init = (W, H) => { layout(s, W, H); s.ev = {}; };
    s.update = (dt, t) => { const ph = t % s.CY; if (ph < s.last) s.ev = {}; s.last = ph; s.parts.step(dt); if (!s.ev.a && ph > 1.65) { s.ev.a = 1; s.parts.burst(s.ax + s.aw * .5, s.H * .5, 10, { k: 'star', c: ['#fff', '#fde68a'], speed: 110, r: 2.2 }); } };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, cx = s.ax + s.aw * .5, cy = H * .5, R = 40 * u, a = A(ph), av = (A(ph) - A(ph - .03)) / .03;
      const wind = clamp(-a / .6), stretch = clamp(Math.abs(av) / 16) * .2;
      for (let g = 4; g >= 0; g--) {                                                                    // motion smear while spinning
        const aa = a - Math.sign(av) * g * Math.min(.28, Math.abs(av) * .018), al = g === 0 ? 1 : (.28 - g * .05) * clamp(Math.abs(av) / 8);
        if (al <= 0) continue; c.strokeStyle = `rgba(255,255,255,${al})`; c.lineWidth = 5 * u; c.lineCap = 'round';
        for (let k = 0; k < 2; k++) { const st = aa + k * Math.PI + .5; c.beginPath(); c.arc(cx, cy, R, st, st + 1.9); c.stroke(); if (g === 0) { const e = st + 1.9; c.fillStyle = '#fff'; c.save(); c.translate(cx + Math.cos(e) * R, cy + Math.sin(e) * R); c.rotate(e + Math.PI / 2); c.beginPath(); c.moveTo(0, -8 * u); c.lineTo(7 * u, 5 * u); c.lineTo(-7 * u, 5 * u); c.closePath(); c.fill(); c.restore(); } }
      }
      const bob = Math.sin(t * 2.1) * 2.5, sy = 1 - .14 * wind + stretch, sx = 1 / sy + .02;
      body(c, cx, cy + 15 * u + bob, sx, sy, Math.sin(clamp((ph - 1.2) / 1.2) * Math.PI) * -.12, () => box(c, 30 * u, PAL[2]));
      s.parts.draw(c);
    };
    return s;
  };

  /* -------------------------------------------------- REVIEWS: stars shrink, pop, then do the wave */
  S.reviews = () => {
    const s = { parts: new Parts(), CY: 5.6, ev: {}, last: 0 };
    s.init = (W, H) => { layout(s, W, H); s.ev = {}; };
    s.update = (dt, t) => { const ph = t % s.CY; if (ph < s.last) s.ev = {}; s.last = ph; s.parts.step(dt); for (let i = 0; i < 5; i++) { if (!s.ev[i] && ph >= .55 + i * .3) { s.ev[i] = 1; s.parts.burst(s.ax + s.aw * (.12 + .72 * i / 4), s.H * .52, 9, { k: 'star', c: ['#fde68a', '#fff', '#fbbf24'], speed: 120, r: 2.3 }); } } };
    s.tap = () => { };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, R = 19 * u;
      for (let i = 0; i < 5; i++) {
        const x = s.ax + s.aw * (.12 + .72 * i / 4), t0 = .35 + i * .3;
        let sc = track([[t0 - .15, .62], [t0, .46, 'inOut'], [t0 + .2, 1.4, 'snap'], [t0 + .42, .94, 'inOut'], [t0 + .6, 1, 'inOut']])(ph);   // anticipation shrink -> pop -> settle
        const rot = track([[t0, 0], [t0 + .2, -.3, 'out'], [t0 + .42, .15, 'inOut'], [t0 + .62, 0, 'inOut']])(ph);
        const w = ph - (2.7 + i * .11), hop = w > 0 && w < .55 ? Math.sin(w / .55 * Math.PI) : 0;                                           // wave = overlapping action
        const out = ease.in(clamp((ph - 4.9 - i * .05) / .4)); sc *= 1 - out * .5;
        const on = clamp((ph - t0 - .1) / .08) * (1 - out), y = s.H * .52 - hop * 22 * u, stt = 1 + hop * .12;
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc / stt, sc * stt);
        c.fillStyle = on > .5 ? '#fde047' : 'rgba(255,255,255,.35)'; c.shadowColor = on > .5 ? 'rgba(253,224,71,.8)' : 'transparent'; c.shadowBlur = on > .5 ? 14 : 0; star5(c, 0, 0, R, R * .46, 0); c.restore();
      }
      s.parts.draw(c);
    };
    return s;
  };

  /* ---------------------------------------------- ANALYTICS: a line draws itself, bubble pops in */
  S.analytics = () => {
    const s = { parts: new Parts(), CY: 5.8, ev: {}, last: 0, P: [] };
    const D = [.2, .36, .28, .5, .42, .62, .8];
    s.init = (W, H) => {
      layout(s, W, H); s.ev = {}; const raw = D.map((v, i) => [s.ax + s.aw * (.06 + .88 * i / 6), s.gy - 8 - v * 88 * s.u]); s.P = [];
      for (let i = 0; i < raw.length - 1; i++) { const p0 = raw[Math.max(0, i - 1)], p1 = raw[i], p2 = raw[i + 1], p3 = raw[Math.min(raw.length - 1, i + 2)]; for (let k = 0; k < 20; k++) { const q = k / 20, q2 = q * q, q3 = q2 * q; s.P.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * q + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * q2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * q3), .5 * (2 * p1[1] + (-p0[1] + p2[1]) * q + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * q2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * q3)]); } }
      s.P.push(raw[raw.length - 1]); s.raw = raw;
    };
    s.update = (dt, t) => { const ph = t % s.CY; if (ph < s.last) s.ev = {}; s.last = ph; s.parts.step(dt); if (!s.ev.a && ph >= 2.45) { s.ev.a = 1; const p = s.raw[6]; s.parts.burst(p[0], p[1], 12, { k: 'star', c: ['#fde68a', '#fff', '#a7f3d0'], speed: 120, r: 2.3 }); } };
    s.draw = (c, W, H, t) => {
      const ph = t % s.CY, u = s.u, n = s.P.length, out = 1 - ease.in(clamp((ph - 4.9) / .6));
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { const y = s.gy - i * 30 * u; c.beginPath(); c.moveTo(s.ax, y); c.lineTo(W - 8, y); c.stroke(); }
      const p = ease.inOut(clamp((ph - .3) / 2)), idx = Math.max(1, Math.floor(p * (n - 1)));
      c.globalAlpha = out; c.fillStyle = grad(c, 0, s.gy - 100 * u, 0, s.gy, ['rgba(255,255,255,.45)', 'rgba(255,255,255,0)']); c.beginPath(); c.moveTo(s.P[0][0], s.gy); for (let i = 0; i <= idx; i++) c.lineTo(s.P[i][0], s.P[i][1]); c.lineTo(s.P[idx][0], s.gy); c.closePath(); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3.2; c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= idx; i++) i ? c.lineTo(s.P[i][0], s.P[i][1]) : c.moveTo(s.P[i][0], s.P[i][1]); c.stroke();
      s.raw.forEach((r, i) => { const pp = track([[0, 0], [.04, 1.5, 'snap'], [.12, 1, 'inOut']])(p - i / 6 + .0); if (p >= i / 6 - .001 && pp > 0) { c.fillStyle = '#fde68a'; c.beginPath(); c.arc(r[0], r[1], 4.2 * pp, 0, TAU); c.fill(); } });   // markers pop as the line passes
      for (let g = 0; g < 9; g++) { const q = s.P[Math.max(0, idx - g * 2)]; c.fillStyle = `rgba(255,255,255,${.28 - g * .028})`; c.beginPath(); c.arc(q[0], q[1], 6 - g * .5, 0, TAU); c.fill(); }   // glowing trail = secondary action
      const hp = s.P[idx]; c.fillStyle = '#fff'; c.beginPath(); c.arc(hp[0], hp[1], 5.5 + Math.sin(t * 9), 0, TAU); c.fill(); c.globalAlpha = 1;
      const bp = track([[2.4, 0], [2.6, 1.3, 'snap'], [2.85, .93, 'inOut'], [3.1, 1, 'inOut'], [4.8, 1], [5.2, 0, 'in']])(ph);
      if (bp > .01) { const r = s.raw[6]; c.save(); c.translate(r[0] - 14, r[1] - 22 * u); c.scale(bp, bp); c.fillStyle = '#34d399'; rr(c, -24, -13, 48, 24, 12); c.fill(); c.beginPath(); c.moveTo(-4, 11); c.lineTo(2, 17); c.lineTo(6, 11); c.fill(); c.fillStyle = '#fff'; c.font = '800 12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+24%', 0, -1); c.restore(); }
      s.parts.draw(c);
    };
    return s;
  };

  /* --------------------------------------------- ASSISTANT: robot with lagging antenna + blink + typing */
  S.assistant = () => {
    const s = { parts: new Parts(), tx: new Spring(120, 6, 0), ty: new Spring(120, 6, 0), tilt: new Spring(160, 12, 0), jump: new Spring(300, 8, 0), CY: 5 };
    s.init = (W, H) => { layout(s, W, H); s.tx.x = s.tx.t = s.ax + s.aw * .64; s.ty.x = s.ty.t = s.gy - 100; };
    s.tap = () => { s.jump.kick(-420); s.parts.burst(s.ax + s.aw * .64, s.gy - 70 * s.u, 10, { k: 'star', c: ['#fff', '#fde68a', '#a7f3d0'], speed: 130, r: 2.4 }); };
    s.update = (dt, t, ptr) => {
      const u = s.u, cx = s.ax + s.aw * .64, bob = Math.sin(t * 2.2) * 3;
      s.parts.step(dt); s.jump.step(dt);
      s.tx.t = cx + Math.sin(t * 1.1) * 2; s.ty.t = s.gy - 98 * u - 16 * u + bob + s.jump.x * .06; s.tx.step(dt); s.ty.step(dt);               // antenna tip follows late = FOLLOW-THROUGH
      s.tilt.t = ptr.inside ? clamp((ptr.x - cx) / 240, -.25, .25) : Math.sin(t * .9) * .06; s.tilt.step(dt);
    };
    s.draw = (c, W, H, t, ptr) => {
      const u = s.u, cx = s.ax + s.aw * .64, ph = t % s.CY, bob = Math.sin(t * 2.2) * 3, lift = s.jump.x * .06;
      shadow(c, cx, s.gy + 2, 64 * u, -lift + 4);
      const hy = s.gy - 100 * u + bob + lift;
      c.fillStyle = 'rgba(255,255,255,.9)'; rr(c, cx - 22 * u, s.gy - 44 * u + bob * .4 + lift * .5, 44 * u, 30 * u, 10 * u); c.fill();     // body
      c.fillStyle = 'rgba(124,58,237,.35)'; rr(c, cx - 10 * u, s.gy - 36 * u + bob * .4 + lift * .5, 20 * u, 6 * u, 3); c.fill();
      c.save(); c.translate(cx, hy + 24 * u); c.rotate(s.tilt.x);                                                                                // head tilts toward the pointer
      c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -24 * u); c.quadraticCurveTo((s.tx.x - cx) * .5, -34 * u, s.tx.x - cx - Math.sin(s.tilt.x) * 8, s.ty.x - (hy + 24 * u)); c.stroke();
      c.fillStyle = '#fde68a'; c.beginPath(); c.arc(s.tx.x - cx - Math.sin(s.tilt.x) * 8, s.ty.x - (hy + 24 * u), 5 * u, 0, TAU); c.fill();
      c.fillStyle = '#fff'; rr(c, -32 * u, -24 * u, 64 * u, 48 * u, 16 * u); c.fill(); c.fillStyle = '#312e81'; rr(c, -25 * u, -16 * u, 50 * u, 28 * u, 11 * u); c.fill();
      const bl = track([[3.0, 1], [3.06, .08, 'in'], [3.16, 1, 'out']])(t % 3.2), look = ptr.inside ? clamp((ptr.x - cx) / 120, -1, 1) : -.6;
      c.fillStyle = '#a7f3d0'; for (const ex of [-11, 11]) { c.beginPath(); c.ellipse(ex * u + look * 3, -4 * u, 4.6 * u, 5.4 * u * bl, 0, 0, TAU); c.fill(); }   // blink = secondary action
      c.strokeStyle = '#a7f3d0'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4 * u, 6 * u, .2, Math.PI - .2); c.stroke();
      c.restore();
      const bx = cx - 100 * u, by = hy - 4 * u, pop = track([[0, 0], [.22, 1.18, 'snap'], [.38, .95, 'inOut'], [.5, 1, 'inOut'], [4.4, 1], [4.8, 0, 'in']])(ph), sw = track([[2.2, 1], [2.3, .7, 'in'], [2.45, 1.2, 'snap'], [2.6, 1, 'inOut']])(ph);
      if (pop > .01) {
        c.save(); c.translate(bx, by); c.scale(pop * (ph > 2.2 ? 1 / sw * 1.0 : 1), pop * (ph > 2.2 ? sw : 1)); c.fillStyle = '#fff'; rr(c, -34 * u, -18 * u, 68 * u, 36 * u, 15 * u); c.fill(); c.beginPath(); c.moveTo(26 * u, 10 * u); c.lineTo(40 * u, 22 * u); c.lineTo(18 * u, 17 * u); c.fill();
        if (ph < 2.3) for (let i = 0; i < 3; i++) { const q = Math.max(0, Math.sin(t * 7 - i * .9)); c.fillStyle = '#7c3aed'; c.beginPath(); c.arc((-14 + i * 14) * u, (-q * 5) * u, 3.6 * u, 0, TAU); c.fill(); }
        else { const hs = [.45, .8, .6]; c.fillStyle = '#7c3aed'; hs.forEach((h, i) => { const g = clamp((ph - 2.45 - i * .08) / .25); rr(c, (-16 + i * 12) * u, (12 - h * 22 * ease.back(g)) * u, 8 * u, h * 22 * ease.back(g) * u, 3); c.fill(); }); }
        c.restore();
      }
      s.parts.draw(c);
    };
    return s;
  };

  /* --------------------------------------------------------------------- hero shell */
  M.hero = cfg => {
    const cv = document.getElementById('cv'), ti = document.getElementById('ti');
    M.splitLetters(ti, cfg.title); const popLetters = M.popLetters;
    const intro = document.getElementById('hero').animate([{ opacity: 0, transform: 'translateY(26px) scale(.96)' }, { opacity: 1, transform: 'translateY(-4px) scale(1.01)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.9,.3,1)' });
    popLetters(ti); document.getElementById('hero').addEventListener('click', () => popLetters(ti));
    document.querySelectorAll('#tx small,#tx p').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 300 + i * 120, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1)' }));
    return M.run(cv, (S[cfg.scene] || S.shop)());
  };
  M.scenes = S;
})();
