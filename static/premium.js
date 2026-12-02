/* SalesPilot premium motion: count-up numbers, mouse spotlight, tracker stagger. */
(function(){
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) (count-up numbers are handled by motion.js - running it twice made the numbers flicker)

  // 2) Soft golden spotlight follows the mouse on cards
  document.addEventListener('pointermove',e=>{
    const c = e.target.closest && e.target.closest('.stat,.panel,.product-card');
    if(!c) return; const r = c.getBoundingClientRect();
    c.style.setProperty('--mx',(e.clientX-r.left)+'px'); c.style.setProperty('--my',(e.clientY-r.top)+'px');
  },{passive:true});

  // 3) Order tracker steps light up one by one
  document.querySelectorAll('.steps').forEach(s=>s.querySelectorAll('span.done').forEach((el,i)=>el.style.setProperty('--i',i)));
})();
