/* SalesPilot v10 - tells customers when the owner changed prices/stock WITHOUT reloading the page.
   (The old version reloaded every 10 s, which wiped a half-written review or address.) */
(() => {
  'use strict';
  let base = null, shown = false;
  function show() {
    if (shown) return; shown = true;
    const b = document.createElement('div'); b.className = 'live-banner'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>🔔 Prices or stock just changed</span><button type="button">Refresh</button>';
    b.querySelector('button').addEventListener('click', () => location.reload());
    document.body.appendChild(b);
  }
  async function poll() {
    if (document.hidden || shown) return;
    try {
      const r = await fetch('/api/version', { cache: 'no-store', credentials: 'same-origin' }); if (!r.ok) return;
      const d = await r.json(); if (base === null) base = d.v; else if (d.v !== base) show();
    } catch (e) { /* offline - try again next time */ }
  }
  poll(); setInterval(poll, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
})();
