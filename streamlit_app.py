"""SalesPilot - Streamlit edition v12 (animated, mobile friendly).

Run:  python streamlit_app.py      (opens your default browser by itself)
 or:  streamlit run streamlit_app.py
It re-uses the database and business rules from app.py, so both versions share the same data.
Animation layer: fx.py + fx_assets/ (HTML5 canvas, see docs/16_Animation_System.md).
"""
import os
import sys


def _inside_streamlit():
    try:
        from streamlit.runtime.scriptrunner import get_script_run_ctx
        return get_script_run_ctx() is not None
    except Exception:  # streamlit missing or too old for this helper
        return False


if __name__ == "__main__" and not _inside_streamlit():
    # started with plain "python streamlit_app.py": launch the server and open the external browser
    import launch
    launch.main()
    sys.exit(0)

import csv, hmac, html, io, sqlite3, time, uuid  # noqa: E402
from datetime import datetime, timedelta, timezone  # noqa: E402

import pandas as pd  # noqa: E402
import streamlit as st  # noqa: E402
from werkzeug.security import check_password_hash, generate_password_hash  # noqa: E402

# page_icon must be a real emoji (the old "✦" is not one and can crash set_page_config)
st.set_page_config(page_title="SalesPilot", page_icon="✨", layout="wide", initial_sidebar_state="collapsed")

import app as core  # noqa: E402  (database, create_sale, parse_rows ... live here)
import fx  # noqa: E402  (canvas animation components)

STATIC = os.path.dirname(core.UPLOADS)
esc = html.escape
TERMS_VERSION = "2026-11"

TERMS = """
**SalesPilot - Terms & Conditions** (version 2026-11)

**1. Accepting the terms.** By creating an account or signing in you confirm that you have read and agree to these terms.

**2. Accounts.** Give true information and keep your password private. You are responsible for everything done from your account. Owners must not share the owner access code.

**3. Orders and prices.** Prices and stock are set by the shop and can change. An order is confirmed only when the shop marks it *Confirmed*.

**4. Cancellation.** You may cancel an order while it is *Pending* or *Confirmed*. Items then return to stock and nothing is charged.

**5. Refund and replacement.** After delivery you may ask for a refund or a replacement for an item. The shop reviews each request and may approve or reject it with a reason.

**6. Reviews and photos.** Post honest feedback only. Do not upload illegal, abusive or other people's private content. The shop may delete reviews that break this rule.

**7. Your data.** We store your name, email, address (when you order), orders and reviews to run the shop. Passwords are stored as one-way hashes. We do not sell your data.

**8. Acceptable use.** No hacking, scraping, spamming or trying many passwords. Accounts that do this can be blocked.

**9. Changes.** These terms may be updated; continuing to use the app means you accept the new version.

*This is a general template for a small shop. Have it checked by a legal adviser before commercial use.*
"""

# --------------------------------------------------------------------------- styling
BASE_CSS = """
<style>
#MainMenu, footer {visibility:hidden}
.block-container{padding-top:1.2rem;padding-bottom:5rem;max-width:1100px}
input,textarea,select,[data-baseweb="select"] *{font-size:16px !important}       /* stops iPhone zoom */
.stButton>button,.stDownloadButton>button,[data-testid="stFormSubmitButton"]>button{
  width:100%;min-height:46px;border-radius:14px;font-weight:600;transition:transform .12s ease, box-shadow .2s ease}
.stButton>button:active,[data-testid="stFormSubmitButton"]>button:active{transform:scale(.96)}
button[kind="primary"],button[kind="primaryFormSubmit"],[data-testid="stBaseButton-primary"],[data-testid="stBaseButton-primaryFormSubmit"]{
  background:linear-gradient(135deg,#7c3aed,#ec4899) !important;border:0 !important;color:#fff !important;
  box-shadow:0 6px 18px rgba(124,58,237,.35)}
[data-testid="stImage"] img{width:100%;border-radius:14px;object-fit:cover;max-height:220px}
.emo{font-size:64px;text-align:center;padding:14px 0;background:linear-gradient(135deg,#ede9fe,#fce7f3);border-radius:14px}
.price{font-size:1.25rem;font-weight:700;color:#7c3aed}
.pill{display:inline-block;padding:2px 10px;border-radius:99px;background:#ede9fe;color:#5b21b6;font-size:.78rem;margin-right:4px}
.brandbar{font-weight:800;font-size:1.25rem;background:linear-gradient(90deg,#7c3aed,#ec4899);-webkit-background-clip:text;color:transparent}
/* menu = horizontally scrollable pills (works on a phone with one thumb) */
div[data-testid="stRadio"] div[role="radiogroup"]{flex-wrap:nowrap;overflow-x:auto;gap:8px;padding-bottom:6px;scrollbar-width:none}
div[data-testid="stRadio"] div[role="radiogroup"]::-webkit-scrollbar{display:none}
div[data-testid="stRadio"] label{white-space:nowrap;padding:8px 14px;border-radius:99px;background:rgba(124,58,237,.10);margin:0 !important}
div[data-testid="stRadio"] label>div:first-child{display:none}
div[data-testid="stRadio"] label:has(input:checked){background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff}
div[data-testid="stRadio"] label:has(input:checked) *{color:#fff !important}
@media (max-width:640px){
  .block-container{padding:.7rem .7rem 4rem !important}
  h1{font-size:1.55rem !important} h2,h3{font-size:1.25rem !important}
  [data-testid="stMetricValue"]{font-size:1.35rem !important}
  .stDataFrame{max-width:100%}
}
@media (prefers-reduced-motion:reduce){*{animation:none !important;transition:none !important}}
</style>
"""

AUTH_CSS = """
<style>
.block-container{max-width:480px !important}
.stApp{background:linear-gradient(120deg,%(c1)s,%(c2)s,%(c3)s,%(c1)s);background-size:300%% 300%%;animation:bgmove 16s ease infinite}
@keyframes bgmove{0%%{background-position:0%% 50%%}50%%{background-position:100%% 50%%}100%%{background-position:0%% 50%%}}
div[data-testid="stForm"]{background:rgba(255,255,255,.94);border:0;border-radius:22px;padding:18px 16px;
  box-shadow:0 18px 50px rgba(0,0,0,.28);%(card_anim)s}
div[data-testid="stForm"] label,div[data-testid="stForm"] p{color:#1e1b4b}
@keyframes slideUp{from{opacity:0;transform:translateY(60px) scale(.96)}to{opacity:1;transform:none}}
@keyframes flipIn{from{opacity:0;transform:perspective(700px) rotateX(-70deg) translateY(30px)}to{opacity:1;transform:perspective(700px) rotateX(0)}}
@keyframes floaty{0%%,100%%{transform:translateY(0)}50%%{transform:translateY(-6px)}}
div[data-testid="stRadio"] label{background:rgba(255,255,255,.22);color:#fff}
div[data-testid="stRadio"] label p{color:#fff}
.stExpander{background:rgba(255,255,255,.92);border-radius:16px}
.hint{color:#fff;text-align:center;font-size:.85rem;opacity:.9}
</style>
"""

PALETTE = {  # (c1, c2, c3) per role / mode
    ("customer", "login"): ("#4c1d95", "#be185d", "#1d4ed8"),
    ("customer", "register"): ("#be185d", "#f97316", "#7c3aed"),
    ("owner", "login"): ("#0f172a", "#312e81", "#0f766e"),
    ("owner", "register"): ("#312e81", "#0f766e", "#b45309"),
}


# --------------------------------------------------------------------------- database helpers
def q(sql, args=()):
    con = core.db()
    try:
        return con.execute(sql, args).fetchall()
    finally:
        con.close()


def run(sql, args=()):
    con = core.db()
    try:
        cur = con.execute(sql, args)
        con.commit()
        return cur.lastrowid
    finally:
        con.close()


def money(v):
    return f"₹{float(v or 0):,.2f}"


def frame_of(rows):
    return pd.DataFrame([dict(r) for r in rows])


@st.cache_resource
def ensure_columns():
    con = core.db()
    try:
        con.execute("ALTER TABLE users ADD COLUMN terms_accepted_at TEXT")
    except sqlite3.OperationalError:
        pass
    con.commit()
    con.close()
    return True


@st.cache_resource
def _fails():
    return {}


def blocked(key):
    now = time.time()
    hits = [t for t in _fails().get(key, []) if now - t < 300]
    _fails()[key] = hits
    return len(hits) >= 8


def flash(msg, kind="success", *cmds):
    """Queue a message (and optional effects such as ("celebrate",)) for the NEXT run, so it survives st.rerun()."""
    st.session_state.setdefault("_flash", []).append((kind, msg, [list(c) for c in cmds]))


def pop_flashes():
    return st.session_state.pop("_flash", [])


def utc_today():
    return datetime.now(timezone.utc).date()


def looks_like_image(b):
    return b[:4] == b"\x89PNG" or b[:3] == b"\xff\xd8\xff" or b[:4] == b"GIF8" or (b[:4] == b"RIFF" and b[8:12] == b"WEBP")


def show_img(p):
    im = p["image"] or ""
    path = os.path.join(STATIC, im) if im and not im.startswith("http") else ""
    if im.startswith("http"):
        st.image(im)
    elif path and os.path.exists(path):
        st.image(path)
    else:
        st.markdown(f"<div class='emo'>{esc(core.emoji(p['category']))}</div>", unsafe_allow_html=True)


# --------------------------------------------------------------------------- auth
def login_user(role, email, pw):
    if blocked(email):
        return "Too many wrong attempts. Please wait 5 minutes and try again."
    if role == "owner" and email == os.getenv("ADMIN_USER", "admin").lower() and \
            hmac.compare_digest(pw.encode(), os.getenv("ADMIN_PASSWORD", "admin123").encode()):
        st.session_state.user = {"role": "owner", "uid": None, "uname": "Owner", "shop": ""}
        flash("Welcome back, Owner!", "success")
        return None
    rows = q("SELECT * FROM users WHERE email=? AND role=?", (email, role))
    if rows and check_password_hash(rows[0]["password"], pw):
        r = rows[0]
        st.session_state.user = {"role": role, "uid": r["id"], "uname": r["name"], "shop": r["shop"] or ""}
        flash(f"Welcome back, {r['name']}!", "success")
        return None
    _fails().setdefault(email, []).append(time.time())
    return "Wrong email or password for this account type."


def register_user(role, name, shop, email, pw, code):
    if role == "owner" and not shop:
        return "Please enter your shop name."
    if not name or "@" not in email or len(pw) < 6:
        return "Enter your name, a valid email and a password of 6+ characters."
    if role == "owner" and code.strip() != core.OWNER_CODE:
        return "Incorrect owner code."
    try:
        uid = run("INSERT INTO users(name,email,password,role,shop,terms_accepted_at) VALUES(?,?,?,?,?,?)",
                  (name, email, generate_password_hash(pw), role, shop, f"{datetime.now():%Y-%m-%d %H:%M} v{TERMS_VERSION}"))
    except sqlite3.IntegrityError:
        return "That email is already registered. Please sign in."
    st.session_state.user = {"role": role, "uid": uid, "uname": name, "shop": shop}
    flash(f"Welcome aboard, {name}! 🎉", "success", ("celebrate",))
    return None


def auth_page():
    role_label = st.radio("I am a", ["🛍 Customer", "🏪 Owner"], horizontal=True, key="auth_role", label_visibility="collapsed")
    mode_label = st.radio("Action", ["🔑 Sign in", "✨ Register"], horizontal=True, key="auth_mode", label_visibility="collapsed")
    role = "owner" if "Owner" in role_label else "customer"
    mode = "register" if "Register" in mode_label else "login"
    c1, c2, c3 = PALETTE[(role, mode)]
    card_anim = "animation:slideUp .7s cubic-bezier(.34,1.56,.64,1) both" if mode == "login" else "animation:flipIn .9s cubic-bezier(.34,1.56,.64,1) both"
    st.markdown(AUTH_CSS % dict(c1=c1, c2=c2, c3=c3, card_anim=card_anim), unsafe_allow_html=True)
    fx.auth_banner(mode, role)

    with st.expander("📄 Read Terms & Conditions"):
        st.markdown(TERMS)

    with st.form(f"auth_{role}_{mode}"):
        name = shop = code = ""
        if mode == "register":
            name = st.text_input("Full name", autocomplete="name").strip()
            if role == "owner":
                shop = st.text_input("Shop name", placeholder="My Awesome Store").strip()
        email = st.text_input("Email or owner username" if (role == "owner" and mode == "login") else "Email",
                              autocomplete="username").strip().lower()
        pw = st.text_input("Password", type="password",
                           autocomplete="current-password" if mode == "login" else "new-password")
        if role == "owner" and mode == "register":
            code = st.text_input("Owner access code", placeholder="Given by the shop admin")
        agree = st.checkbox("I have read and agree to the Terms & Conditions")
        go = st.form_submit_button("Sign in →" if mode == "login" else "Create account →", type="primary")

    if role == "owner" and mode == "login" and os.getenv("ADMIN_PASSWORD", "admin123") == "admin123":
        st.markdown("<p class='hint'>Demo owner: <b>admin</b> / <b>admin123</b></p>", unsafe_allow_html=True)
    if go:
        if not agree:
            st.error("Please tick the box to accept the Terms & Conditions first.")
            return
        err = login_user(role, email, pw) if mode == "login" else register_user(role, name, shop, email, pw, code)
        if err:
            st.error(err)
        else:
            st.rerun()


# --------------------------------------------------------------------------- shared actions
def add_to_cart(pid, qty, key="cart"):
    p = q("SELECT * FROM products WHERE id=?", (pid,))
    cart = st.session_state.setdefault(key, {})
    if not p or qty < 1 or p[0]["stock"] < 1:
        st.warning("Product unavailable.")
        return
    have = cart.get(str(pid), {}).get("quantity", 0)
    cart[str(pid)] = {"id": pid, "name": p[0]["name"], "price": p[0]["price"], "quantity": min(have + qty, p[0]["stock"])}
    st.toast(f"{p[0]['name']} added 🛒")


def cart_table(key, removable=True):
    cart = st.session_state.get(key, {})
    total = 0
    for k, i in list(cart.items()):
        a, b = st.columns([3, 1])
        a.markdown(f"**{esc(i['name'])}** × {i['quantity']} - {money(i['price'] * i['quantity'])}")
        if removable and b.button("✕", key=f"rm_{key}_{k}"):
            cart.pop(k)
            st.rerun()
        total += i["price"] * i["quantity"]
    return total


# --------------------------------------------------------------------------- customer pages
def page_shop():
    c1, c2 = st.columns([2, 1])
    text = c1.text_input("Search", placeholder="🔍 Search products", label_visibility="collapsed")
    cats = [r[0] for r in q("SELECT DISTINCT category FROM products ORDER BY category")]
    cat = c2.selectbox("Category", ["All"] + cats, label_visibility="collapsed")
    sort = st.radio("Sort", ["Newest", "Price ↑", "Price ↓"], horizontal=True, label_visibility="collapsed")
    order = {"Newest": "id DESC", "Price ↑": "price ASC", "Price ↓": "price DESC"}[sort]
    rows = q(f"""SELECT p.*, (SELECT ROUND(AVG(rating),1) FROM reviews WHERE product_id=p.id) rating,
                 (SELECT COUNT(*) FROM reviews WHERE product_id=p.id) rcount FROM products p
                 WHERE (name LIKE ? OR description LIKE ?) AND (?='' OR category=?) ORDER BY {order}""",
             (f"%{text}%", f"%{text}%", "" if cat == "All" else cat, "" if cat == "All" else cat))
    if not rows:
        st.info("No products found.")
    for start in range(0, len(rows), 3):
        cols = st.columns(3)
        for col, p in zip(cols, rows[start:start + 3]):
            with col, st.container(border=True):
                show_img(p)
                st.markdown(f"**{esc(p['name'])}**")
                st.markdown(f"<span class='pill'>{esc(p['category'])}</span>"
                            f"{'⭐ %s (%s)' % (p['rating'], p['rcount']) if p['rcount'] else ''}", unsafe_allow_html=True)
                st.markdown(f"<div class='price'>{money(p['price'])}</div>", unsafe_allow_html=True)
                st.caption((p["description"] or "")[:110])
                if p["stock"] < 1:
                    st.error("Out of stock")
                else:
                    st.caption(f"{p['stock']} in stock")
                    qty = st.number_input("Qty", 1, int(p["stock"]), 1, key=f"q{p['id']}", label_visibility="collapsed")
                    if st.button("🛒 Add to cart", key=f"a{p['id']}", type="primary"):
                        add_to_cart(p["id"], int(qty))
                with st.expander(f"⭐ Reviews ({p['rcount']})"):
                    reviews_block(p["id"])


def reviews_block(pid):
    revs = q("SELECT * FROM reviews WHERE product_id=? ORDER BY id DESC", (pid,))
    for r in revs[:5]:
        st.markdown(f"**{esc(r['name'])}** {core.stars(r['rating'])}")
        if r["text"]:
            st.caption(r["text"])
        if r["reply"]:
            st.caption(f"↳ Shop reply: {r['reply']}")
    u = st.session_state.user
    if u["role"] == "customer":
        with st.form(f"rev{pid}"):
            rating = st.select_slider("Your rating", [1, 2, 3, 4, 5], 5)
            text = st.text_area("Comment", max_chars=600)
            if st.form_submit_button("Post feedback"):
                old = q("SELECT id FROM reviews WHERE product_id=? AND user_id=?", (pid, u["uid"]))
                if old:
                    run("UPDATE reviews SET name=?, rating=?, text=?, created_at=CURRENT_TIMESTAMP WHERE id=?", (u["uname"], rating, text.strip(), old[0]["id"]))
                else:
                    run("INSERT INTO reviews(product_id,user_id,name,rating,text) VALUES(?,?,?,?,?)", (pid, u["uid"], u["uname"], rating, text.strip()))
                st.toast("Thanks for your feedback! ⭐")
                st.rerun()


def page_cart():
    cart = st.session_state.setdefault("cart", {})
    for k, i in list(cart.items()):          # keep price/stock in sync with the shop
        p = q("SELECT price, stock FROM products WHERE id=?", (i["id"],))
        if not p or p[0]["stock"] < 1:
            cart.pop(k)
        else:
            i["price"] = p[0]["price"]
            i["quantity"] = min(i["quantity"], p[0]["stock"])
    if not cart:
        st.info("Your cart is empty. Open the Shop tab to add items.")
        return
    total = cart_table("cart")
    st.markdown(f"### Total: {money(total)}")
    with st.form("place_order"):
        addr = st.text_area("Delivery address", placeholder="House no, street, city, PIN")
        pay = st.selectbox("Payment", ["Cash on Delivery", "UPI on Delivery", "Card on Delivery"])
        if st.form_submit_button("✅ Place order", type="primary"):
            if not addr.strip():
                st.error("Please enter your delivery address.")
            else:
                u = st.session_state.user
                try:
                    sid, tot = core.create_sale(cart, u["uname"], pay, "Pending", u["uid"], addr.strip())
                except ValueError as e:
                    st.error(str(e))
                else:
                    st.session_state.cart = {}
                    flash(f"Order #{sid} placed! Total {money(tot)}.", "success", ("celebrate",), ("bounceNav", "Orders"))
                    st.rerun()


def page_my_orders():
    u = st.session_state.user
    orders = q("SELECT * FROM sales WHERE user_id=? ORDER BY id DESC", (u["uid"],))
    if not orders:
        st.info("No orders yet.")
    steps = ["Pending", "Confirmed", "Shipped", "Delivered"]
    for n, o in enumerate(orders):
        with st.expander(f"#{o['id']} · {money(o['total'])} · {o['status']} · {str(o['created_at'])[:10]}", expanded=(n == 0)):
            if n < 3:                                   # canvas tracker for the 3 newest orders (each one is a small canvas)
                fx.tracker(o["status"])
            elif o["status"] == "Cancelled":
                st.error("Cancelled")
            else:
                idx = min(steps.index(o["status"]) if o["status"] in steps else 3, 3)
                st.progress((idx + 1) / 4, text=" → ".join(f"[{s}]" if i == idx else s for i, s in enumerate(steps)))
            items = q("SELECT * FROM sale_items WHERE sale_id=?", (o["id"],))
            for it in items:
                st.markdown(f"• {esc(it['product_name'])} × {it['quantity']} - {money(it['price'] * it['quantity'])}")
                if o["status"] in core.RETURNABLE:
                    rets = q("SELECT * FROM returns WHERE item_id=? ORDER BY id DESC", (it["id"],))
                    if rets:
                        st.caption(f"{rets[0]['kind']} request: {rets[0]['status']}" + (f" - {rets[0]['note']}" if rets[0]["note"] else ""))
                    else:
                        with st.popover("↩ Refund or replace"):
                            kind = st.radio("Choose", ["Refund", "Replace"], key=f"k{it['id']}", horizontal=True)
                            why = st.text_input("Reason", key=f"w{it['id']}")
                            if st.button("Send request", key=f"s{it['id']}"):
                                run("INSERT INTO returns(sale_id,item_id,user_id,kind,reason) VALUES(?,?,?,?,?)", (o["id"], it["id"], u["uid"], kind, why[:300]))
                                st.rerun()
            if o["status"] in core.CANCELLABLE:
                why = st.text_input("Reason for cancelling (optional)", key=f"cr{o['id']}")
                if st.button("✕ Cancel order", key=f"c{o['id']}"):
                    con = core.db()
                    try:
                        core.restock_order(con, o["id"])
                        con.execute("UPDATE sales SET status='Cancelled', cancel_reason=?, cancelled_at=CURRENT_TIMESTAMP WHERE id=?", (why[:200], o["id"]))
                        con.commit()
                    finally:
                        con.close()
                    flash(f"Order #{o['id']} cancelled. Nothing was charged.", "warning")
                    st.rerun()


# --------------------------------------------------------------------------- owner pages
def last_days(n=7):
    today = utc_today()
    return [(today - timedelta(days=i)).isoformat() for i in range(n - 1, -1, -1)]


def page_dashboard():
    nc = core.NOT_CANCELLED
    rev = q(f"SELECT COALESCE(SUM(total),0) FROM sales WHERE {nc}")[0][0]
    orders = q(f"SELECT COUNT(*) FROM sales WHERE {nc}")[0][0]
    prods = q("SELECT COUNT(*) FROM products")[0][0]
    stock = q("SELECT COALESCE(SUM(stock),0) FROM products")[0][0]
    pending = q("SELECT COUNT(*) FROM sales WHERE status='Pending'")[0][0]
    custs = q("SELECT COUNT(*) FROM users WHERE role='customer'")[0][0]
    days = last_days(7)
    since = days[0]
    rmap = {r["day"]: r["revenue"] for r in q(f"SELECT date(created_at) day, SUM(total) revenue FROM sales WHERE date(created_at) >= ? AND {nc} GROUP BY day", (since,))}
    omap = {r["day"]: r["n"] for r in q(f"SELECT date(created_at) day, COUNT(*) n FROM sales WHERE date(created_at) >= ? AND {nc} GROUP BY day", (since,))}
    rseries = [float(rmap.get(d, 0)) for d in days]
    oseries = [float(omap.get(d, 0)) for d in days]
    fx.kpis([
        dict(label="Revenue", value=float(rev), prefix="₹", decimals=2, icon="💰", c1="#7c3aed", c2="#ec4899", spark=rseries),
        dict(label="Orders", value=orders, icon="🧾", c1="#0ea5e9", c2="#6366f1", spark=oseries),
        dict(label="Products", value=prods, icon="📦", c1="#10b981", c2="#0ea5e9"),
        dict(label="Units in stock", value=stock, icon="🏷", c1="#f59e0b", c2="#ef4444"),
        dict(label="Pending orders", value=pending, icon="⏳", c1="#ec4899", c2="#f97316"),
        dict(label="Customers", value=custs, icon="👥", c1="#6366f1", c2="#7c3aed"),
    ])
    if any(rseries):
        fx.chart("bar", [d[5:] for d in days], rseries, "Last 7 days revenue", prefix="₹")
    else:
        st.caption("No sales in the last 7 days.")
    low = q("SELECT name, stock FROM products WHERE stock <= 5 ORDER BY stock")
    if low:
        st.warning("Low stock: " + ", ".join(f"{r['name']} ({r['stock']})" for r in low))
    recent = q("SELECT id, customer, total, status, created_at FROM sales ORDER BY id DESC LIMIT 6")
    if recent:
        st.markdown("**Recent sales**")
        st.dataframe(frame_of(recent), hide_index=True)


def save_upload(f):
    ext = f.name.rsplit(".", 1)[-1].lower() if "." in f.name else ""
    if ext in {"png", "jpg", "jpeg", "webp", "gif"} and looks_like_image(f.getvalue()[:16]):
        name = f"prod_{uuid.uuid4().hex[:12]}.{ext}"
        with open(os.path.join(core.UPLOADS, name), "wb") as fh:
            fh.write(f.getvalue())
        return "uploads/" + name
    return ""


def page_products():
    t1, t2, t3 = st.tabs(["List", "Add / Edit", "Auto import"])
    with t1:
        text = st.text_input("Search", placeholder="🔍 name or category", label_visibility="collapsed")
        rows = q("SELECT id,name,category,price,stock FROM products WHERE name LIKE ? OR category LIKE ? ORDER BY id DESC", (f"%{text}%", f"%{text}%"))
        if rows:
            st.dataframe(frame_of(rows), hide_index=True)
        else:
            st.info("No products.")
    with t2:
        allp = q("SELECT * FROM products ORDER BY name")
        pick = st.selectbox("Product", ["➕ New product"] + [f"{p['id']} · {p['name']}" for p in allp])
        cur = next((p for p in allp if pick.startswith(f"{p['id']} ·")), None)
        with st.form("prod_form", clear_on_submit=cur is None):
            name = st.text_input("Name", cur["name"] if cur else "")
            category = st.text_input("Category", cur["category"] if cur else "")
            price = st.number_input("Price (₹)", 0.0, 10_000_000.0, float(cur["price"]) if cur else 0.0, step=1.0)
            stock = st.number_input("Stock", 0, 1_000_000, int(cur["stock"]) if cur else 0)
            desc = st.text_area("Description", cur["description"] if cur else "")
            feats = st.text_input("Features (comma separated)", cur["features"] if cur else "")
            photo = st.file_uploader("Photo (made in Canva? upload the PNG/JPG here)", type=["png", "jpg", "jpeg", "webp", "gif"])
            url = st.text_input("…or image link (https)", cur["image"] if cur and (cur["image"] or "").startswith("http") else "")
            if st.form_submit_button("💾 Save product", type="primary"):
                if not name.strip() or not category.strip():
                    st.error("Please enter a product name and a category.")
                elif price <= 0:
                    st.error("Price must be greater than 0.")
                else:
                    img = (cur["image"] if cur else "") or ""
                    if url.strip().startswith("http"):
                        img = url.strip()
                    if photo:
                        saved = save_upload(photo)
                        if saved:
                            img = saved
                        else:
                            st.warning("That file is not a valid PNG / JPG / WEBP / GIF image, so the old photo was kept.")
                    data = (name.strip(), category.strip(), desc.strip(), float(price), int(stock), feats.strip(), img)
                    if cur:
                        run("UPDATE products SET name=?,category=?,description=?,price=?,stock=?,features=?,image=?,updated_at=CURRENT_TIMESTAMP WHERE id=?", (*data, cur["id"]))
                    else:
                        run("INSERT INTO products(name,category,description,price,stock,features,image,updated_at) VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)", data)
                    flash("Saved - customers see it instantly.", "success", ("celebrate",) if not cur else ("bounceNav", "Products"))
                    st.rerun()
        if cur:
            sure = st.checkbox("Yes, delete this product")
            if st.button("🗑 Delete product"):
                if sure:
                    run("DELETE FROM products WHERE id=?", (cur["id"],))
                    flash(f"Deleted {cur['name']}.", "warning")
                    st.rerun()
                else:
                    st.warning("Tick “Yes, delete this product” first to confirm.")
    with t3:
        st.caption("Paste rows (name, category, price, stock …) or upload CSV / TXT / Excel. Columns are detected automatically.")
        raw = st.text_area("Paste data", height=140)
        up = st.file_uploader("…or upload a file", type=["csv", "txt", "xlsx"])
        if st.button("⚡ Import now", type="primary"):
            done = ""
            try:
                if up and up.name.lower().endswith(".xlsx"):
                    from openpyxl import load_workbook
                    rws = [["" if c is None else str(c) for c in r] for r in load_workbook(up, read_only=True).active.iter_rows(values_only=True)]
                elif up:
                    rws = core.text_rows(up.getvalue().decode("utf-8-sig", errors="ignore"))
                else:
                    rws = core.text_rows(raw)
                items = core.parse_rows(rws)
                added = updated = 0
                for it in items:
                    ex = q("SELECT id FROM products WHERE lower(name)=lower(?)", (it["name"],))
                    if ex:
                        run("UPDATE products SET price=?, stock=stock+?, image=COALESCE(NULLIF(?,''),image) WHERE id=?", (it["price"], it["stock"], it["image"], ex[0]["id"]))
                        updated += 1
                    else:
                        run("INSERT INTO products(name,category,description,price,stock,features,image) VALUES(?,?,?,?,?,?,?)",
                            (it["name"], it["category"], it["description"], it["price"], it["stock"], it["features"], it["image"]))
                        added += 1
                if items:
                    done = f"{added} added, {updated} updated."
                else:
                    st.error("No usable rows found. Each row needs at least a name and a price.")
            except Exception as e:  # noqa: BLE001
                st.error(f"Could not read the data: {e}")
            if done:                       # rerun outside the try-block so it can never be swallowed
                flash(done, "success", ("celebrate",))
                st.rerun()


def page_pos():
    prods = q("SELECT * FROM products WHERE stock > 0 ORDER BY name")
    if not prods:
        st.info("No products in stock.")
        return
    pick = st.selectbox("Product", [f"{p['id']} · {p['name']} - {money(p['price'])} ({p['stock']} left)" for p in prods])
    qty = st.number_input("Quantity", 1, 10_000, 1)
    if st.button("➕ Add to sale"):
        add_to_cart(int(pick.split(" · ")[0]), int(qty), key="pos_cart")
    total = cart_table("pos_cart")
    if st.session_state.get("pos_cart"):
        st.markdown(f"### Total: {money(total)}")
        with st.form("checkout"):
            cust = st.text_input("Customer name", placeholder="Walk-in Customer")
            pay = st.selectbox("Payment", ["Cash", "UPI", "Card"])
            if st.form_submit_button("✅ Complete sale", type="primary"):
                try:
                    sid, tot = core.create_sale(st.session_state.pos_cart, cust.strip() or "Walk-in Customer", pay)
                except ValueError as e:
                    st.error(str(e))
                else:
                    st.session_state.pos_cart = {}
                    flash(f"Sale #{sid} completed. Total {money(tot)}", "success", ("celebrate",))
                    st.rerun()


def page_orders():
    everything = q("SELECT id, customer, total, payment, status, created_at FROM sales ORDER BY id DESC")
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "customer", "total", "payment", "status", "date"])
    w.writerows([tuple(s) for s in everything])
    st.download_button("⬇ Download sales CSV", buf.getvalue(), "sales.csv", "text/csv")
    flt = st.selectbox("Filter", ["All"] + list(core.STATUSES))
    limit = st.session_state.get("ord_limit", 20)
    sales = q("SELECT * FROM sales WHERE (?='All' OR status=?) ORDER BY id DESC LIMIT ?", (flt, flt, limit + 1))
    more = len(sales) > limit
    sales = sales[:limit]
    if not sales:
        st.info("No orders match this filter.")
    for s in sales:
        with st.expander(f"#{s['id']} · {s['customer']} · {money(s['total'])} · {s['status']}"):
            if s["address"]:
                st.caption(f"📍 {s['address']}")
            for it in q("SELECT * FROM sale_items WHERE sale_id=?", (s["id"],)):
                st.markdown(f"• {esc(it['product_name'])} × {it['quantity']}")
            if s["status"] == "Cancelled":
                st.caption("Cancelled orders cannot be re-opened.")
                continue
            new = st.selectbox("Status", core.STATUSES, index=core.STATUSES.index(s["status"]) if s["status"] in core.STATUSES else 0, key=f"st{s['id']}")
            if st.button("Update status", key=f"us{s['id']}") and new != s["status"]:
                con = core.db()
                try:
                    if new == "Cancelled":
                        core.restock_order(con, s["id"])
                    con.execute("UPDATE sales SET status=? WHERE id=?", (new, s["id"]))
                    con.commit()
                finally:
                    con.close()
                flash(f"Order #{s['id']} marked {new}.", "success")
                st.rerun()
    if more and st.button("Show more orders ↓"):
        st.session_state.ord_limit = limit + 20
        st.rerun()


def page_returns():
    rows = q("""SELECT r.*, i.product_name, i.quantity, i.product_id, s.customer FROM returns r
                JOIN sale_items i ON i.id=r.item_id JOIN sales s ON s.id=r.sale_id
                ORDER BY CASE r.status WHEN 'Requested' THEN 0 ELSE 1 END, r.id DESC""")
    if not rows:
        st.info("No refund or replace requests.")
    for r in rows:
        with st.expander(f"#{r['id']} · {r['kind']} · {r['product_name']} · {r['status']}"):
            st.caption(f"Customer: {r['customer']} · Reason: {r['reason'] or '-'}")
            if r["status"] != "Requested":
                st.caption(f"Note: {r['note'] or '-'}")
                continue
            note = st.text_input("Reply to customer", key=f"n{r['id']}")
            a, b = st.columns(2)
            if a.button("✅ Approve", key=f"ap{r['id']}"):
                err = None
                con = core.db()
                try:
                    if r["kind"] == "Refund":
                        new = "Refunded"
                        if r["product_id"]:
                            con.execute("UPDATE products SET stock=stock+? WHERE id=?", (r["quantity"], r["product_id"]))
                    else:
                        p = con.execute("SELECT stock FROM products WHERE id=?", (r["product_id"],)).fetchone() if r["product_id"] else None
                        if not p or p["stock"] < r["quantity"]:
                            err = "Not enough stock to replace. Refund instead or add stock first."
                        else:
                            new = "Replaced"
                            con.execute("UPDATE products SET stock=stock-? WHERE id=?", (r["quantity"], r["product_id"]))
                    if not err:
                        con.execute("UPDATE returns SET status=?, note=?, updated_at=CURRENT_TIMESTAMP WHERE id=?", (new, note[:200], r["id"]))
                        con.commit()
                finally:
                    con.close()
                if err:
                    st.error(err)
                else:
                    flash(f"Request #{r['id']} {new.lower()}.", "success")
                    st.rerun()
            if b.button("✕ Reject", key=f"rj{r['id']}"):
                run("UPDATE returns SET status='Rejected', note=?, updated_at=CURRENT_TIMESTAMP WHERE id=?", (note[:200], r["id"]))
                flash(f"Request #{r['id']} rejected.", "warning")
                st.rerun()


def page_reviews():
    rows = q("SELECT r.*, p.name pname FROM reviews r LEFT JOIN products p ON p.id=r.product_id ORDER BY r.id DESC")
    if rows:
        st.metric("Average rating", f"{sum(r['rating'] for r in rows) / len(rows):.1f} / 5  ({len(rows)} reviews)")
    else:
        st.info("No reviews yet.")
    for r in rows:
        with st.container(border=True):
            st.markdown(f"**{esc(r['pname'] or 'Deleted product')}** · {esc(r['name'])} {core.stars(r['rating'])}")
            if r["text"]:
                st.caption(r["text"])
            reply = st.text_input("Your reply", r["reply"] or "", key=f"rp{r['id']}")
            a, b = st.columns(2)
            if a.button("💬 Save reply", key=f"sr{r['id']}"):
                run("UPDATE reviews SET reply=?, replied_at=? WHERE id=?", (reply.strip()[:500], datetime.now().strftime("%Y-%m-%d %H:%M") if reply.strip() else None, r["id"]))
                st.rerun()
            if b.button("🗑 Delete", key=f"dl{r['id']}"):
                run("DELETE FROM reviews WHERE id=?", (r["id"],))
                st.rerun()


def page_analytics():
    nc = core.NOT_CANCELLED
    total = q(f"SELECT COALESCE(SUM(total),0) FROM sales WHERE {nc}")[0][0]
    count = q(f"SELECT COUNT(*) FROM sales WHERE {nc}")[0][0]
    fx.kpis([dict(label="Total revenue", value=float(total), prefix="₹", decimals=2, icon="💰", c1="#7c3aed", c2="#ec4899"),
             dict(label="Avg order value", value=float(total / count if count else 0), prefix="₹", decimals=2, icon="🧮", c1="#0ea5e9", c2="#10b981")])
    bycat = q("""SELECT COALESCE(p.category,'Other') category, SUM(si.quantity*si.price) revenue FROM sale_items si
                 JOIN sales s ON s.id=si.sale_id AND COALESCE(s.status,'')!='Cancelled'
                 LEFT JOIN products p ON p.id=si.product_id GROUP BY COALESCE(p.category,'Other') ORDER BY revenue DESC""")
    monthly = q(f"SELECT strftime('%Y-%m',created_at) month, SUM(total) revenue FROM sales WHERE {nc} GROUP BY month ORDER BY month DESC LIMIT 6")[::-1]
    top = q("""SELECT si.product_name product, SUM(si.quantity) units, SUM(si.quantity*si.price) revenue FROM sale_items si
               JOIN sales s ON s.id=si.sale_id WHERE COALESCE(s.status,'')!='Cancelled' GROUP BY si.product_name ORDER BY revenue DESC LIMIT 10""")
    if bycat:
        fx.chart("donut", [r["category"] for r in bycat], [r["revenue"] for r in bycat], "Revenue by category", prefix="₹")
    if monthly:
        fx.chart("line" if len(monthly) > 1 else "bar", [r["month"] for r in monthly], [r["revenue"] for r in monthly], "Revenue by month", prefix="₹")
    if top:
        fx.chart("bar", [r["product"] for r in top[:6]], [r["revenue"] for r in top[:6]], "Top products by revenue", prefix="₹")
        st.dataframe(frame_of(top), hide_index=True)
    if not (bycat or monthly or top):
        st.info("No sales yet.")


def page_assistant():
    tips = core.build_insights()
    ask = st.text_input("Ask about sales, stock, best sellers…", placeholder="Which product sells best?")
    if ask.strip():
        t = ask.lower()
        if any(x in t for x in ["best", "top", "popular"]):
            ans = tips[1] if len(tips) > 1 else tips[0]
        elif any(x in t for x in ["stock", "inventory", "reorder"]):
            ans = next((x for x in tips if "stock" in x.lower()), "Inventory looks healthy (low-stock limit is 5 units).")
        elif any(x in t for x in ["revenue", "sales", "income"]):
            ans = tips[0]
        elif any(x in t for x in ["promotion", "marketing", "slow"]):
            ans = next((x for x in tips if "no recorded sales" in x.lower()), "Try a limited-time bundle and track it in Analytics.")
        else:
            ans = "Based on the current business data: " + " ".join(tips)
        st.success(ans)
    st.markdown("**Today's insights**")
    for t in tips:
        st.markdown(f"- {t}")


# --------------------------------------------------------------------------- router
CUSTOMER_PAGES = {"🛍 Shop": page_shop, "🧺 Cart": page_cart, "📦 Orders": page_my_orders}
OWNER_PAGES = {"📊 Dashboard": page_dashboard, "📦 Products": page_products, "🧾 POS": page_pos, "🚚 Orders": page_orders,
               "↩ Returns": page_returns, "⭐ Reviews": page_reviews, "📈 Analytics": page_analytics, "🤖 Assistant": page_assistant}
HEROES = {  # menu label -> (fx theme, title, subtitle)
    "🛍 Shop": ("shop", "Shop", "Fresh picks, one tap away"),
    "🧺 Cart": ("cart", "My Cart", "Review items and place your order"),
    "📦 Orders": ("my_orders", "My Orders", "Watch your parcel on its way"),
}
OWNER_HEROES = {
    "📊 Dashboard": ("dashboard", "Dashboard", "Your shop at a glance"),
    "📦 Products": ("products", "Products", "Add, edit and import your catalogue"),
    "🧾 POS": ("pos", "Sales POS", "Ring up a sale in seconds"),
    "🚚 Orders": ("orders", "Orders & Sales", "Confirm, ship and deliver"),
    "↩ Returns": ("returns", "Returns", "Refund and replace requests"),
    "⭐ Reviews": ("reviews", "Reviews", "Reply to what customers say"),
    "📈 Analytics": ("analytics", "Analytics", "Numbers that grow your shop"),
    "🤖 Assistant": ("assistant", "Business Assistant", "Ask about sales, stock and best sellers"),
}
KIND = {"success": st.success, "error": st.error, "warning": st.warning, "info": st.info}


def main():
    ensure_columns()
    st.markdown(BASE_CSS, unsafe_allow_html=True)
    st.markdown(fx.global_css(), unsafe_allow_html=True)
    queued = pop_flashes()
    fx.mount([tuple(c) for _, _, cl in queued for c in cl])      # effects layer (first element = stable position)
    user = st.session_state.get("user")
    if not user:
        auth_page()
        for kind, msg, _ in queued:
            KIND.get(kind, st.info)(msg)
        return
    pages = OWNER_PAGES if user["role"] == "owner" else CUSTOMER_PAGES
    heroes = OWNER_HEROES if user["role"] == "owner" else HEROES
    left, right = st.columns([4, 1])
    with left:
        st.markdown(f"<div class='brandbar'>✦ SalesPilot</div><small>Hi, {esc(user['uname'])}"
                    f"{' · ' + esc(user['shop']) if user.get('shop') else ''}</small>", unsafe_allow_html=True)
    with right:
        want_out = st.button("🚪 Logout", key="logout_btn")      # always visible (it used to be the last, hidden menu pill)
    if want_out:
        st.session_state.clear()
        flash("You have been signed out.", "info")
        st.rerun()
    choice = st.radio("Menu", list(pages), horizontal=True, key=f"nav_{user['role']}", label_visibility="collapsed")
    fx.hero(*heroes[choice])
    for kind, msg, _ in queued:
        KIND.get(kind, st.info)(msg)
    pages[choice]()


if __name__ == "__main__" or _inside_streamlit():
    main()
