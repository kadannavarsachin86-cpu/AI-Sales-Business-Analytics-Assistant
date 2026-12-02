/* SalesPilot v10.1 - the 🔗 button: opens the phone's Share sheet (WhatsApp, Telegram...) with the app link, or copies it. */
(() => {
  'use strict';
  function note(msg) {
    const b = document.createElement('div'); b.className = 'live-banner'; b.setAttribute('role', 'status'); b.textContent = msg;
    document.body.appendChild(b); setTimeout(() => b.remove(), 5200);
  }
  document.addEventListener('click', async e => {
    const btn = e.target.closest && e.target.closest('[data-share]'); if (!btn) return;
    const meta = document.querySelector('meta[name=public-url]'), url = (meta && meta.content) || location.origin;
    const local = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(new URL(url).hostname);
    try {
      if (navigator.share) { await navigator.share({ title: 'SalesPilot', text: 'Open SalesPilot on your phone', url }); return; }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); note(local ? 'Link copied - it only works on your Wi-Fi. Run share_link_windows.bat for a public link.' : 'Link copied ✓'); }
    catch (err) { window.prompt('Copy this link:', url); }
  });
})();
