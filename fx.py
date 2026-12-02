"""SalesPilot animation layer (v12) for the Streamlit edition.

Everything here is plain HTML5 <canvas> + Web Animations, delivered through
streamlit.components.v1.html, so no extra pip package is needed.

The JS lives in ./fx_assets (motion.js = the 12-principles engine).  This module only assembles pages:
    hero(...)        animated banner at the top of every page
    kpis(...)        count-up KPI cards (canvas sparklines)
    chart(...)       animated bar / line / donut charts
    tracker(...)     order tracker (truck follows an arc between stations)
    auth_banner(...) sign-in / register banner with a hopping mascot
    mount(...)       global effects: button squash & stretch, fly-to-cart, confetti, shake...
"""
import json
import os
from functools import lru_cache

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fx_assets")

# page key -> (scene, gradient start, gradient end)
THEMES = {
    "shop": ("shop", "#4c1d95", "#be185d"),
    "cart": ("cart", "#be185d", "#f97316"),
    "my_orders": ("orders", "#1d4ed8", "#7c3aed"),
    "dashboard": ("dashboard", "#312e81", "#7c3aed"),
    "products": ("products", "#0f766e", "#2563eb"),
    "pos": ("pos", "#b45309", "#db2777"),
    "orders": ("orders", "#1e40af", "#0f766e"),
    "returns": ("returns", "#be123c", "#6d28d9"),
    "reviews": ("reviews", "#b45309", "#7c3aed"),
    "analytics": ("analytics", "#0f172a", "#5b21b6"),
    "assistant": ("assistant", "#4c1d95", "#0f766e"),
}


@lru_cache(maxsize=None)
def asset(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as fh:
        return fh.read()


def _js(obj):
    """JSON that is safe to drop inside a <script> block."""
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def _doc(css, body, js, extra_js=""):
    return (f"<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
            f"<style>html,body{{margin:0;background:transparent;font-family:Inter,system-ui,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased}}"
            f"*{{box-sizing:border-box}}{css}</style></head><body>{body}"
            f"<script>{asset('motion.js')}</script><script>{extra_js}</script><script>{js}</script></body></html>")


# --------------------------------------------------------------------------- hero banner
HERO_CSS = """
#hero{position:relative;margin:4px 4px 16px;border-radius:22px;overflow:hidden;cursor:pointer;
  background:linear-gradient(120deg,var(--c1),var(--c2));box-shadow:0 14px 36px rgba(60,20,120,.28)}
#hero::after{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 8% 0%,rgba(255,255,255,.24),transparent 55%);pointer-events:none}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#tx{position:absolute;left:22px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;color:#fff;pointer-events:none;max-width:54%;z-index:2}
#tx small{letter-spacing:.28em;font-size:11px;opacity:.85;font-weight:600}
#ti{margin:4px 0 2px;font-size:clamp(24px,5.4vw,38px);font-weight:800;line-height:1.1;text-shadow:0 3px 14px rgba(0,0,0,.28)}
#tx p{margin:0;font-size:13px;opacity:.93;line-height:1.35}
@media (max-width:420px){#tx{left:16px}#tx p{font-size:12px}}
"""


def hero_html(page, title, sub, height=150):
    scene, c1, c2 = THEMES.get(page, THEMES["shop"])
    body = (f"<div id='hero' style='height:{height}px;--c1:{c1};--c2:{c2}'><canvas id='cv'></canvas>"
            f"<div id='tx'><small>✦ SALESPILOT</small><h1 id='ti'></h1><p id='sb'></p></div></div>")
    js = f"document.getElementById('sb').textContent={_js(sub)};M.hero({_js({'scene': scene, 'title': title})});"
    return _doc(HERO_CSS, body, js, asset("scenes.js"))


def hero(page, title, sub, height=150):
    import streamlit.components.v1 as components
    components.html(hero_html(page, title, sub, height), height=height + 22)


# --------------------------------------------------------------------------- KPI cards
KPI_CSS = """
#wrap{position:relative;padding:6px 4px 16px}
#grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
#fx{position:absolute;left:4px;top:6px;pointer-events:none;z-index:5}
.k{position:relative;background:#fff;border-radius:18px;padding:14px 16px 6px;box-shadow:0 8px 24px rgba(76,29,149,.10);cursor:pointer;overflow:hidden;
  transition:transform .35s cubic-bezier(.34,1.56,.64,1),box-shadow .3s;user-select:none;-webkit-tap-highlight-color:transparent}
.k:hover{transform:translateY(-6px) scale(1.02);box-shadow:0 20px 40px rgba(124,58,237,.22)}
.k::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,var(--h1),var(--h2))}
.ic{width:34px;height:34px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:17px;background:linear-gradient(135deg,var(--h1),var(--h2));box-shadow:0 6px 14px rgba(0,0,0,.15)}
.lb{margin-top:8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8b86a8;font-weight:700}
.vl{font-size:25px;font-weight:800;color:#1e1b4b;line-height:1.25;font-variant-numeric:tabular-nums}
.sp{display:block;width:100%;height:34px;margin-top:2px}
"""


def kpis_html(items):
    body = "<div id='wrap'><div id='grid'></div><canvas id='fx'></canvas></div>"
    return _doc(KPI_CSS, body, f"M.kpis({_js(items)});", asset("kpi.js"))


def kpis(items):
    """items: [{label, value, prefix, suffix, decimals, icon, c1, c2, spark:[...]}]"""
    import streamlit.components.v1 as components
    rows = (len(items) + 1) // 2
    components.html(kpis_html(items), height=rows * 126 + 24)


# --------------------------------------------------------------------------- charts
CARD_CSS = """
#card{margin:4px 4px 16px;background:#fff;border-radius:20px;padding:14px 14px 10px;box-shadow:0 10px 30px rgba(76,29,149,.10)}
#ct{font-weight:800;color:#1e1b4b;font-size:15px;margin:0 4px 8px}
#wr{position:relative}
canvas{display:block;width:100%}
#lg{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 4px 0}
.li{display:flex;align-items:center;gap:6px;font-size:12px;color:#4c1d95;animation:li .5s cubic-bezier(.34,1.56,.64,1) backwards}
.li i{width:12px;height:12px;border-radius:4px;display:inline-block}.li b{color:#8b86a8;font-weight:600}
@keyframes li{from{opacity:0;transform:translateX(-12px) scale(.9)}}
"""


def chart_html(kind, labels, values, title="", prefix="", suffix="", decimals=0, height=240):
    cfg = {"kind": kind, "labels": [str(x) for x in labels], "values": [float(v or 0) for v in values],
           "prefix": prefix, "suffix": suffix, "decimals": decimals}
    h = 230 if kind == "donut" else height
    body = (f"<div id='card'><div id='ct'></div><div id='wr'><canvas id='cv' style='height:{h}px'></canvas></div>"
            f"{'<div id=lg></div>' if kind == 'donut' else ''}</div>")
    js = f"document.getElementById('ct').textContent={_js(title)};M.chart({_js(cfg)});"
    return _doc(CARD_CSS, body, js, asset("charts.js"))


def chart(kind, labels, values, title="", prefix="", suffix="", decimals=0, height=240):
    """kind: 'bar' | 'line' | 'donut'"""
    import streamlit.components.v1 as components
    extra = 70 if kind == "donut" else 0
    components.html(chart_html(kind, labels, values, title, prefix, suffix, decimals, height),
                    height=(230 if kind == "donut" else height) + 90 + extra)


# --------------------------------------------------------------------------- order tracker
def tracker_html(status):
    steps = ["Pending", "Confirmed", "Shipped", "Delivered"]
    cancelled = status == "Cancelled"
    idx = 0 if cancelled else (steps.index(status) if status in steps else 3)   # Completed -> Delivered
    body = "<div id='card'><canvas id='cv' style='height:120px'></canvas></div>"
    css = CARD_CSS + "#card{padding:8px 10px 4px}"
    return _doc(css, body, f"M.tracker({_js({'steps': steps, 'idx': idx, 'cancelled': cancelled})});", asset("tracker.js"))


def tracker(status):
    import streamlit.components.v1 as components
    components.html(tracker_html(status), height=160)


# --------------------------------------------------------------------------- sign-in / register banner
AUTH_PAL = {("customer", "login"): ("#4c1d95", "#be185d"), ("customer", "register"): ("#be185d", "#f97316"),
            ("owner", "login"): ("#0f172a", "#312e81"), ("owner", "register"): ("#312e81", "#0f766e")}


def auth_html(mode, role):
    icons = ["🎧", "👟", "⌚", "☕", "🎒", "💡"] if role == "customer" else ["₹", "📦", "📈", "⭐", "🏪", "💰"]
    title = "Welcome back" if mode == "login" else ("Open your shop" if role == "owner" else "Join SalesPilot")
    sub = "Sign in to continue" if mode == "login" else "Create your account in 30 seconds"
    c1, c2 = AUTH_PAL[(role, mode)]
    css = (f"#w{{position:relative;margin:4px 4px 14px;height:190px;border-radius:22px;overflow:hidden;cursor:pointer;background:linear-gradient(135deg,{c1},{c2});box-shadow:0 12px 34px rgba(0,0,0,.3)}}"
           "canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y}"
           "#t{position:absolute;left:0;right:0;top:14px;display:flex;flex-direction:column;align-items:center;color:#fff;text-align:center;pointer-events:none}"
           "#t i{font-style:normal;font-size:12px;letter-spacing:3px;opacity:.85;margin-bottom:4px}"
           "#ti{font-size:26px;font-weight:800;text-shadow:0 3px 14px rgba(0,0,0,.35)}#t span{font-size:13px;opacity:.9;margin-top:3px}")
    body = "<div id='w'><canvas id='cv'></canvas><div id='t'><i>✦ SALESPILOT</i><b id='ti'></b><span id='sb'></span></div></div>"
    js = f"document.getElementById('sb').textContent={_js(sub)};M.auth({_js({'mode': mode, 'icons': icons, 'title': title})});"
    return _doc(css, body, js, asset("auth.js"))


def auth_banner(mode, role):
    import streamlit.components.v1 as components
    components.html(auth_html(mode, role), height=212)


# --------------------------------------------------------------------------- global effects
def global_css():
    return f"<style>{asset('global.css')}</style>"


def mount(commands=()):
    """Inject the effects script into the page once, then run queued commands, e.g. [("celebrate",), ("bounceNav", "Orders")]."""
    import streamlit.components.v1 as components
    code = json.dumps(asset("global.js"))
    cmds = json.dumps([list(c) for c in commands])
    html_doc = (
        "<script>(function(){try{var P=window.parent,D=P.document;"
        "if(!D.getElementById('sp-fx-js')){var s=D.createElement('script');s.id='sp-fx-js';s.textContent=" + code + ";D.head.appendChild(s);}"
        "var C=" + cmds + ";setTimeout(function(){C.forEach(function(c){try{P.__spFX[c[0]].apply(null,c.slice(1))}catch(e){}})},350);"
        "}catch(e){}})();</script>")
    try:
        components.html(html_doc, height=0)
    except Exception:  # some Streamlit versions reject height=0; a 1px frame is harmless
        components.html(html_doc, height=1)
