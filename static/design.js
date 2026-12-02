/* Postel's law: be forgiving with what people type, be tidy with what we store.
   Only single-line text boxes are tidied. Text areas are left alone: Auto Import pastes (tab-separated data with empty cells)
   and multi-line addresses/reviews used to be damaged by the old rule. */
document.addEventListener('submit',e=>{
  e.target.querySelectorAll('input[type=text],input[type=email],input:not([type])').forEach(f=>{
    f.value=f.value.trim().replace(/ {2,}/g,' ');
    if(f.type==='email') f.value=f.value.toLowerCase();
  });
});
/* Close other open cancel / return boxes so only one choice is on screen (Miller: less to hold in mind). */
document.addEventListener('toggle',e=>{
  if(e.target.matches('details.cancel-box,details.return-box')&&e.target.open)
    document.querySelectorAll('details.cancel-box[open],details.return-box[open]').forEach(d=>{if(d!==e.target)d.open=false});
},true);
