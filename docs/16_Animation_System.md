# 16 - Animation System (v12)

All motion is HTML5 `<canvas>` + Web Animations, shipped through `streamlit.components.v1.html`. No extra pip package.

| File | Role |
|---|---|
| `fx.py` | Python API: `hero`, `kpis`, `chart`, `tracker`, `auth_banner`, `mount`, `global_css` |
| `fx_assets/motion.js` | The engine: easing, `track()` (pose-to-pose), `Spring`, `Hopper`, `Parts`, canvas runner |
| `fx_assets/scenes.js` | 10 hero scenes (one per page) |
| `fx_assets/charts.js` | Bar / line / donut charts |
| `fx_assets/kpi.js` | Count-up KPI cards with canvas sparklines |
| `fx_assets/tracker.js` | Order tracker (truck on an arc) |
| `fx_assets/auth.js` | Sign-in / register banner with the "Pilot" mascot |
| `fx_assets/global.js` + `global.css` | Page-wide effects injected once: button squash & stretch, fly-to-cart, confetti, error shake, card staging |

## The 12 principles -> where they are in the code
| Principle | Implementation |
|---|---|
| Squash & stretch | `M.ss`, `Hopper` (crouch / stretch / land), bars widen then thin, buttons (`global.js` press/release), KPI jelly click |
| Anticipation (wind-up) | `ease.wind`, `Hopper` crouch, cart ducks before a catch, truck rocks back, bars squash before rising, letters duck before popping |
| Staging (focus) | Hovered card lifts while the others dim (`global.css`), hovered bar/slice pops while others fade, current tracker station breathes |
| Pose to pose | `M.track([[time, value, ease], ...])`: key poses, engine does the in-betweens (bars, stars, receipts, bubbles) |
| Follow-through & overlap | `Spring` (antenna ball, cart wobble, house squash), per-bar stagger, star "wave" |
| Slow in / slow out | `ease.inOut` for every travelling object (truck, flyers, line drawing) |
| Arcs | `M.arc`, `bez`, hop paths, items tossed into the cart, parcel to the door, fly-to-cart curve, truck follows the road tangent |
| Secondary action | sparkles, dust puffs, blinking, coin spin, jiggling parcels, drifting background blobs, glowing trails |
| Snappy timing | `ease.snap`, durations 180-700 ms, `cubic-bezier(.2,.9,.25,1)` |
| Exaggeration | overshoot easings, error shake + phone vibration, confetti cannons, tooltip pop |

`prefers-reduced-motion` is respected everywhere (scenes jump to a settled frame, CSS animations are switched off).

## Adding a hero scene
1. In `scenes.js` add `S.myscene = () => { const s = {...}; s.init = (W,H)=>{...}; s.update = (dt,t)=>{...}; s.draw = (c,W,H,t)=>{...}; return s; };`
2. Add `"mypage": ("myscene", "#colour1", "#colour2")` to `THEMES` in `fx.py`.
3. Call `fx.hero("mypage", "Title", "Subtitle")`.

## Known limits
* Effects reach the page through `window.parent` from the component iframe (works on Streamlit's default sandbox). If a host blocks that, the app still works; only the page-wide effects (button squash, fly-to-cart, confetti, shake) are skipped.
* Each canvas is its own iframe, so the tracker is shown for the 3 newest orders only (older orders use a plain progress bar).
