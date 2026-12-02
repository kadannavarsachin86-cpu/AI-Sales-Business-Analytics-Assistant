from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify, send_from_directory
import sqlite3, os, json, csv, io, re, threading, webbrowser, uuid, math, time, hmac, secrets, socket
from urllib.parse import urlparse
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.utils import secure_filename
from markupsafe import Markup, escape
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, date, timedelta
from functools import wraps

def load_env():
    """Read simple KEY=value lines from a .env file next to app.py (no extra package needed)."""
    path = os.path.join(os.path.dirname(__file__), ".env")
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1); os.environ.setdefault(k.strip(), v.strip())
load_env()

app = Flask(__name__)
UPLOADS = os.path.join(os.path.dirname(__file__), "static", "uploads"); os.makedirs(UPLOADS, exist_ok=True)
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024
def load_secret():
    """Use SECRET_KEY from .env if it is a real value; otherwise create one random key and keep it in .secret_key."""
    key = os.getenv("SECRET_KEY", "").strip()
    if key and key not in ("change-this-secret-key", "replace-with-a-long-random-secret"): return key
    path = os.path.join(os.path.dirname(__file__), ".secret_key")
    if os.path.exists(path):
        k = open(path, encoding="utf-8").read().strip()
        if k: return k
    k = secrets.token_hex(32)
    try: open(path, "w", encoding="utf-8").write(k)
    except OSError: pass
    return k
app.secret_key = load_secret()
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax", PERMANENT_SESSION_LIFETIME=timedelta(days=30))
if os.getenv("BEHIND_PROXY") == "1":     # running behind a tunnel / hosting proxy: trust its https + host headers so links and cookies are right
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
    app.config["SESSION_COOKIE_SECURE"] = os.getenv("INSECURE_COOKIES") != "1"
ASSET_V = "11"          # bump when CSS/JS change so phones do not keep showing old cached files
NOT_CANCELLED = "COALESCE(status,'')!='Cancelled'"      # cancelled orders must not count as revenue
STATUSES = ("Pending", "Confirmed", "Shipped", "Delivered", "Completed", "Cancelled")
DATA_DIR = os.getenv("DATA_DIR", os.path.dirname(__file__)); os.makedirs(DATA_DIR, exist_ok=True)   # point DATA_DIR at a persistent disk when hosting online
DB = os.path.join(DATA_DIR, "sales_assistant.db")

def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    con = db()
    con.executescript("""
    CREATE TABLE IF NOT EXISTS products(
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL,
      description TEXT DEFAULT '', price REAL NOT NULL, stock INTEGER NOT NULL DEFAULT 0,
      features TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sales(
      id INTEGER PRIMARY KEY AUTOINCREMENT, customer TEXT NOT NULL, total REAL NOT NULL,
      payment TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sale_items(
      id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER NOT NULL, product_id INTEGER,
      product_name TEXT NOT NULL, quantity INTEGER NOT NULL, price REAL NOT NULL,
      FOREIGN KEY(sale_id) REFERENCES sales(id)
    );
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
      name TEXT NOT NULL, rating INTEGER NOT NULL, text TEXT DEFAULT '', photo TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS owners(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, shop TEXT DEFAULT '',
      email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    """)
    for col in ("image TEXT DEFAULT ''","status TEXT DEFAULT 'Completed'","user_id INTEGER","address TEXT DEFAULT ''"):
        try: con.execute("ALTER TABLE " + ("products" if col.startswith("image") else "sales") + " ADD COLUMN " + col)
        except sqlite3.OperationalError: pass
    con.execute("""CREATE TABLE IF NOT EXISTS returns(id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL, user_id INTEGER, kind TEXT NOT NULL, reason TEXT DEFAULT '', status TEXT DEFAULT 'Requested',
      note TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT)""")
    for col in ("cancel_reason TEXT DEFAULT ''","cancelled_at TEXT"):
        try: con.execute("ALTER TABLE sales ADD COLUMN "+col)
        except sqlite3.OperationalError: pass
    try: con.execute("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'customer'")
    except sqlite3.OperationalError: pass
    try: con.execute("ALTER TABLE users ADD COLUMN shop TEXT DEFAULT ''")
    except sqlite3.OperationalError: pass
    for col in ("reply TEXT DEFAULT ''", "replied_at TEXT"):          # owner reply to a customer review
        try: con.execute("ALTER TABLE reviews ADD COLUMN " + col)
        except sqlite3.OperationalError: pass
    for col in ("image TEXT DEFAULT ''","updated_at TEXT"):
        try: con.execute("ALTER TABLE products ADD COLUMN "+col)
        except sqlite3.OperationalError: pass
    if con.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
        demo = [
          ("Wireless Headphones","Electronics","Comfortable Bluetooth headphones with clear sound.",2499,24,"Bluetooth 5.3, 30-hour battery, noise reduction"),
          ("Smart Watch","Electronics","Fitness and notification smartwatch.",3299,18,"Heart-rate tracking, sleep tracking, water resistant"),
          ("Travel Backpack","Accessories","Durable everyday backpack for work and travel.",1499,35,"Water resistant, 25L capacity, laptop compartment"),
          ("Coffee Maker","Home Appliances","Compact coffee maker for home and office.",2199,12,"600ml capacity, reusable filter, auto shut-off"),
          ("LED Desk Lamp","Home & Office","Adjustable LED lamp with multiple brightness levels.",899,42,"Touch control, 3 brightness modes, USB powered"),
        ]
        con.executemany("INSERT INTO products(name,category,description,price,stock,features) VALUES(?,?,?,?,?,?)", demo)
    con.commit()
    con.close()

def customer_required(fn):
    @wraps(fn)
    def wrapper(*a, **k):
        if session.get("role") != "customer":
            flash("Please sign in or register as a customer to continue.", "error")
            return redirect(url_for("login"))
        return fn(*a, **k)
    return wrapper

@app.template_filter("stars")
def stars(n):
    n = round(n or 0); return "★"*n + "☆"*(5-n)

@app.template_filter("pic")
def pic(p):
    im = p["image"] or ""
    if im:
        src = im if im.startswith("http") else url_for("static", filename=im)
        return Markup(f'<img src="{escape(src)}" alt="{escape(p["name"])}" loading="lazy">')
    return Markup(escape(emoji(p["category"])))

@app.template_filter("emoji")
def emoji(cat):
    c = (cat or "").lower()
    return next((e for k, e in {"elec":"🎧","acces":"🎒","appl":"☕","home":"💡","fash":"👕","groc":"🛒"}.items() if k in c), "📦")

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if session.get("role") != "owner":
            flash("Please sign in as an owner to open that page.", "error")
            return redirect(url_for("owner_login"))
        return fn(*args, **kwargs)
    return wrapper

@app.context_processor
def inject_globals():
    return {"cart_count": sum(item["quantity"] for item in session.get("cart", {}).values()),
            "asset_v": ASSET_V, "public_url": (os.getenv("PUBLIC_URL") or request.url_root).rstrip("/"), "demo_creds": os.getenv("ADMIN_PASSWORD", "admin123") == "admin123"}

@app.before_request
def block_cross_site_posts():
    """A form on another website must not be able to act as a signed-in user."""
    if request.method == "POST":
        src = request.headers.get("Origin") or request.headers.get("Referer")
        if src and urlparse(src).netloc != request.host:
            return ("Blocked: request came from another site.", 403)

FAILS = {}
def login_blocked():
    now = time.time(); hits = [t for t in FAILS.get(request.remote_addr, []) if now - t < 300]
    FAILS[request.remote_addr] = hits
    return len(hits) >= 8
def login_failed():
    FAILS.setdefault(request.remote_addr, []).append(time.time())

@app.route("/manifest.webmanifest")
def manifest():
    return send_from_directory(app.static_folder, "manifest.webmanifest", mimetype="application/manifest+json")

OWNER_CODE = os.getenv("OWNER_CODE", "SALESPILOT-OWNER")   # secret code required to register a new owner account

def auth(role, mode):
    """One handler for customer/owner sign-in and registration (owners need the owner code)."""
    if request.method == "POST":
        f = request.form; email = f.get("email","").strip().lower(); pw = f.get("password","")
        if mode == "login" and login_blocked():
            flash("Too many wrong attempts. Please wait 5 minutes and try again.", "error")
            return render_template("auth.html", role=role, mode=mode), 429
        con = db()
        try:
            if mode == "login":
                if role == "owner" and email == os.getenv("ADMIN_USER","admin").lower() and hmac.compare_digest(pw.encode(), os.getenv("ADMIN_PASSWORD","admin123").encode()):
                    session.update(logged_in=True, role="owner", uname="Owner"); return redirect(url_for("dashboard"))
                r = con.execute("SELECT * FROM users WHERE email=? AND role=?", (email, role)).fetchone()
                if r and check_password_hash(r["password"], pw):
                    session.update(logged_in=True, role=role, uid=r["id"], uname=r["name"], shop=(r["shop"] or "") if role == "owner" else "")
                    return redirect(url_for("dashboard" if role == "owner" else "store"))
                login_failed(); flash("Wrong email or password for this account type.", "error")
            else:
                name = f.get("name","").strip(); shop = f.get("shop","").strip()
                if role == "owner" and not shop: flash("Please enter your shop name.", "error")
                elif not name or "@" not in email or len(pw) < 6: flash("Enter your name, a valid email and a password of 6+ characters.", "error")
                elif role == "owner" and f.get("code","").strip() != OWNER_CODE: flash("Incorrect owner code.", "error")
                else:
                    try:
                        cur = con.execute("INSERT INTO users(name,email,password,role,shop) VALUES(?,?,?,?,?)", (name, email, generate_password_hash(pw), role, shop))
                        con.commit(); session.update(logged_in=True, role=role, uid=cur.lastrowid, uname=name, shop=shop)
                        return redirect(url_for("dashboard" if role == "owner" else "store"))
                    except sqlite3.IntegrityError: flash("That email is already registered. Please sign in.", "error")
        finally: con.close()
    return render_template("auth.html", role=role, mode=mode)

@app.route("/login", methods=["GET","POST"])
def login(): return auth("customer", "login")
@app.route("/register", methods=["GET","POST"])
def register(): return auth("customer", "register")
@app.route("/owner/login", methods=["GET","POST"])
def owner_login(): return auth("owner", "login")
@app.route("/owner/register", methods=["GET","POST"])
def owner_register(): return auth("owner", "register")

@app.errorhandler(413)
def too_big(e):
    flash("That image is too large (max 12 MB).", "error"); return redirect(url_for("store"))

@app.route("/logout")
def logout():
    owner = session.get("role") == "owner"
    session.clear()
    return redirect(url_for("owner_login" if owner else "login"))

@app.route("/dashboard")
@login_required
def dashboard():
    con = db()
    revenue = con.execute("SELECT COALESCE(SUM(total),0) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0]
    orders = con.execute("SELECT COUNT(*) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0]
    products = con.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    stock = con.execute("SELECT COALESCE(SUM(stock),0) FROM products").fetchone()[0]
    recent = con.execute("SELECT * FROM sales ORDER BY id DESC LIMIT 6").fetchall()
    low_stock = con.execute("SELECT * FROM products WHERE stock <= 5 ORDER BY stock ASC").fetchall()
    daily = con.execute("""SELECT date(created_at) day, SUM(total) revenue FROM sales
                           WHERE created_at >= date('now','-6 days') AND COALESCE(status,'')!='Cancelled' GROUP BY date(created_at) ORDER BY day""").fetchall()
    top = con.execute("""SELECT si.product_name, SUM(si.quantity) qty FROM sale_items si JOIN sales s ON s.id=si.sale_id
                         WHERE COALESCE(s.status,'')!='Cancelled' GROUP BY si.product_name ORDER BY qty DESC LIMIT 5""").fetchall()
    pending = con.execute("SELECT COUNT(*) FROM sales WHERE status='Pending'").fetchone()[0]
    customers = con.execute("SELECT COUNT(*) FROM users WHERE role='customer'").fetchone()[0]
    con.close()
    return render_template("dashboard.html", pending=pending, customers=customers, revenue=revenue, orders=orders, products=products, stock=stock,
                           recent=recent, low_stock=low_stock, daily=daily, top=top)

@app.route("/products")
@login_required
def products_page():
    q = request.args.get("q","").strip()
    con = db()
    rows = con.execute("SELECT * FROM products WHERE name LIKE ? OR category LIKE ? ORDER BY id DESC",
                       (f"%{q}%",f"%{q}%")).fetchall()
    con.close()
    return render_template("products.html", products=rows, q=q)

def save_image(f, current=""):
    """Saves an uploaded photo to static/uploads and returns its relative path (or keeps the current one)."""
    ext = f.filename.rsplit(".",1)[-1].lower() if f and f.filename and "." in f.filename else ""
    if ext in {"png","jpg","jpeg","webp","gif"}:
        name = f"prod_{uuid.uuid4().hex[:12]}.{ext}"
        f.save(os.path.join(UPLOADS, name)); return "uploads/" + name
    return current

@app.route("/products/add", methods=["GET","POST"])
@app.route("/products/<int:pid>/edit", methods=["GET","POST"])
@login_required
def product_form(pid=None):
    con = db()
    product = con.execute("SELECT * FROM products WHERE id=?", (pid,)).fetchone() if pid else None
    if request.method == "POST":
        img = save_image(request.files.get("photo"), (product["image"] if product else "") or "")
        url = request.form.get("image_url","").strip()
        f = request.files.get("photo")
        if url.startswith("http") and not (f and f.filename): img = url
        pname = request.form.get("name","").strip(); pcat = request.form.get("category","").strip()
        try: price = float(request.form.get("price","")); stock = int(float(request.form.get("stock","0") or 0))
        except ValueError:
            con.close(); flash("Price and stock must be valid numbers.", "error"); return redirect(request.url)
        if not pname or not pcat:
            con.close(); flash("Please enter a product name and a category.", "error"); return redirect(request.url)
        if not math.isfinite(price) or price < 0 or stock < 0:
            con.close(); flash("Price and stock cannot be negative.", "error"); return redirect(request.url)
        data = (pname, pcat, request.form.get("description","").strip(),
                price, stock, request.form.get("features","").strip(), img)
        if pid:
            con.execute("UPDATE products SET name=?,category=?,description=?,price=?,stock=?,features=?,image=?,updated_at=CURRENT_TIMESTAMP WHERE id=?", (*data, pid))
            flash("Product updated - customers see the change instantly.", "success")
        else:
            con.execute("INSERT INTO products(name,category,description,price,stock,features,image,updated_at) VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)", data)
            flash("Product added and live in the shop.", "success")
        con.commit(); con.close()
        return redirect(url_for("products_page"))
    con.close()
    return render_template("product_form.html", product=product)

@app.route("/product/<int:pid>")
def product_detail(pid):
    con = db(); p = con.execute("SELECT * FROM products WHERE id=?", (pid,)).fetchone()
    if not p: con.close(); return redirect(url_for("store"))
    related = con.execute("SELECT * FROM products WHERE category=? AND id!=? LIMIT 4", (p["category"], pid)).fetchall()
    revs = con.execute("""SELECT r.*, EXISTS(SELECT 1 FROM sale_items si JOIN sales s ON s.id=si.sale_id
                          WHERE s.user_id=r.user_id AND si.product_id=r.product_id) verified
                          FROM reviews r WHERE product_id=? ORDER BY id DESC""", (pid,)).fetchall(); con.close()
    avg = sum(r["rating"] for r in revs)/len(revs) if revs else 0
    feats = [x.strip() for x in re.split(r"[,;]", p["features"] or "") if x.strip()]
    counts = {i: sum(1 for r in revs if r["rating"] == i) for i in (5,4,3,2,1)}
    mine = next((r for r in revs if session.get("role") == "customer" and r["user_id"] == session.get("uid")), None)
    return render_template("product.html", p=p, related=related, feats=feats, revs=revs, avg=avg, counts=counts, mine=mine)

def review_photo(old=""):
    """Photo from the camera button or the gallery button. Returns the saved path (or the old one)."""
    for key in ("photo_cam", "photo_gal", "photo"):
        f = request.files.get(key)
        if f and f.filename:
            ext = f.filename.rsplit(".", 1)[-1].lower() if "." in f.filename else ""
            if ext not in {"png", "jpg", "jpeg", "webp", "gif"}:
                ext = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif"}.get(f.mimetype, "")
            if not ext:
                flash("Photo must be a JPG, PNG, WEBP or GIF image.", "error"); return old
            name = f"rev_{uuid.uuid4().hex[:12]}.{ext}"
            f.save(os.path.join(UPLOADS, name)); return "uploads/" + name
    return old

def safe_next(default):
    n = request.form.get("next", "")
    return n if n.startswith("/") and not n.startswith("//") else default

@app.route("/product/<int:pid>/review", methods=["POST"])
@customer_required
def add_review(pid):
    rating = request.form.get("rating", 0, type=int); text = request.form.get("text","").strip()[:600]
    con = db()
    if not con.execute("SELECT 1 FROM products WHERE id=?", (pid,)).fetchone() or not 1 <= rating <= 5:
        con.close(); flash("Please choose a star rating (1 to 5).", "error"); return redirect(url_for("product_detail", pid=pid) + "#reviews")
    old = con.execute("SELECT * FROM reviews WHERE product_id=? AND user_id=?", (pid, session["uid"])).fetchone()
    photo = review_photo("" if request.form.get("remove_photo") else (old["photo"] if old else ""))
    if old:   # one review per customer - editing keeps the owner's reply
        con.execute("UPDATE reviews SET name=?, rating=?, text=?, photo=?, created_at=CURRENT_TIMESTAMP WHERE id=?",
                    (session["uname"], rating, text, photo, old["id"]))
    else:
        con.execute("INSERT INTO reviews(product_id,user_id,name,rating,text,photo) VALUES(?,?,?,?,?,?)",
                    (pid, session["uid"], session["uname"], rating, text, photo))
    con.commit(); con.close(); flash("Thanks for your feedback! ⭐", "success")
    return redirect(url_for("product_detail", pid=pid) + "#reviews")

@app.route("/review/<int:rid>/delete", methods=["POST"])
@login_required
def delete_review(rid):
    con = db(); r = con.execute("SELECT product_id FROM reviews WHERE id=?", (rid,)).fetchone()
    con.execute("DELETE FROM reviews WHERE id=?", (rid,)); con.commit(); con.close()
    return redirect(safe_next(url_for("product_detail", pid=r["product_id"]) if r else url_for("store")))

@app.route("/review/<int:rid>/reply", methods=["POST"])
@login_required
def reply_review(rid):
    text = request.form.get("reply", "").strip()[:500]
    con = db()
    con.execute("UPDATE reviews SET reply=?, replied_at=? WHERE id=?", (text, datetime.now().strftime("%Y-%m-%d %H:%M") if text else None, rid))
    con.commit(); con.close()
    flash("Reply posted ✅" if text else "Reply removed.", "success")
    return redirect(safe_next(url_for("reviews_page")))

@app.route("/reviews")
@login_required
def reviews_page():
    star = request.args.get("star", type=int); only_photo = request.args.get("photo") == "1"
    waiting_only = request.args.get("unanswered") == "1"; q = request.args.get("q", "").strip().lower()
    con = db()
    rows = con.execute("""SELECT r.*, p.name pname, p.category pcat,
                          EXISTS(SELECT 1 FROM sale_items si JOIN sales s ON s.id=si.sale_id
                                 WHERE s.user_id=r.user_id AND si.product_id=r.product_id) verified
                          FROM reviews r LEFT JOIN products p ON p.id=r.product_id ORDER BY r.id DESC""").fetchall()
    con.close()
    total = len(rows); avg = sum(r["rating"] for r in rows) / total if total else 0
    counts = {i: sum(1 for r in rows if r["rating"] == i) for i in (5,4,3,2,1)}
    photos = sum(1 for r in rows if r["photo"]); waiting = sum(1 for r in rows if not (r["reply"] or ""))
    def keep(r):
        return ((not star or r["rating"] == star) and (not only_photo or r["photo"]) and (not waiting_only or not (r["reply"] or ""))
                and (not q or q in ((r["pname"] or "") + " " + r["name"] + " " + (r["text"] or "")).lower()))
    shown = [r for r in rows if keep(r)]
    return render_template("reviews.html", rows=shown, total=total, avg=avg, counts=counts, photos=photos, waiting=waiting,
                           star=star, only_photo=only_photo, waiting_only=waiting_only, q=q)

@app.route("/api/version")
def api_version():
    """Cheap fingerprint of the catalogue; customer pages poll it and refresh when the owner changes anything."""
    con = db(); v = con.execute("SELECT COUNT(*)||'-'||COALESCE(MAX(updated_at),'')||'-'||COALESCE(SUM(stock),0) FROM products").fetchone()[0]; con.close()
    return jsonify(v=v)

@app.route("/products/<int:pid>/delete", methods=["POST"])
@login_required
def delete_product(pid):
    con=db()
    con.execute("DELETE FROM products WHERE id=?",(pid,))
    con.commit(); con.close()
    flash("Product deleted.", "success")
    return redirect(url_for("products_page"))

@app.route("/sales")
@login_required
def sales_page():
    con=db()
    sales=con.execute("SELECT * FROM sales ORDER BY id DESC").fetchall()
    con.close()
    return render_template("sales.html", sales=sales)

@app.route("/pos")
@login_required
def pos():
    con=db()
    products=con.execute("SELECT * FROM products WHERE stock > 0 ORDER BY name").fetchall()
    con.close()
    return render_template("pos.html", products=products, cart=session.get("cart",{}))

@app.route("/cart/add", methods=["POST"])
@login_required
def cart_add():
    pid=request.form.get("product_id", type=int)
    qty=request.form.get("quantity",1,type=int)
    con=db(); p=con.execute("SELECT * FROM products WHERE id=?",(pid,)).fetchone(); con.close()
    if not p or qty < 1:
        flash("Please choose a valid product and quantity.", "error")
    elif qty > p["stock"]:
        flash("Quantity is greater than available stock.", "error")
    else:
        cart=session.get("cart",{})
        key=str(pid)
        cart[key]={"id":pid,"name":p["name"],"price":p["price"],"quantity":min(qty+cart.get(key,{}).get("quantity",0),p["stock"])}
        session["cart"]=cart
        flash("Added to cart.", "success")
    return redirect(url_for("pos"))

@app.route("/cart/remove/<pid>", methods=["POST"])
@login_required
def cart_remove(pid):
    cart=session.get("cart",{}); cart.pop(pid,None); session["cart"]=cart
    return redirect(url_for("pos"))

def create_sale(cart, customer, payment, status="Completed", uid=None, address=""):
    """Validates stock, records sale + items, deducts stock. Returns sale id or raises ValueError."""
    con = db()
    try:
        live = {}
        for i in cart.values():
            p = con.execute("SELECT stock, price FROM products WHERE id=?", (i["id"],)).fetchone()
            if not p or p["stock"] < int(i["quantity"]): raise ValueError(f"Insufficient stock for {i['name']}.")
            live[i["id"]] = p["price"]          # always charge the current database price
        total = sum(live[i["id"]]*int(i["quantity"]) for i in cart.values())
        sid = con.execute("INSERT INTO sales(customer,total,payment,status,user_id,address) VALUES(?,?,?,?,?,?)",
                          (customer, total, payment, status, uid, address)).lastrowid
        for i in cart.values():
            con.execute("INSERT INTO sale_items(sale_id,product_id,product_name,quantity,price) VALUES(?,?,?,?,?)",
                        (sid, i["id"], i["name"], i["quantity"], live[i["id"]]))
            if con.execute("UPDATE products SET stock=stock-? WHERE id=? AND stock>=?", (int(i["quantity"]), i["id"], int(i["quantity"]))).rowcount != 1:
                raise ValueError(f"Insufficient stock for {i['name']}.")
        con.commit(); return sid, total
    except Exception: con.rollback(); raise
    finally: con.close()

@app.route("/checkout", methods=["POST"])
@login_required
def checkout():
    cart = session.get("cart", {})
    if not cart:
        flash("Your cart is empty.", "error"); return redirect(url_for("pos"))
    try:
        sid, total = create_sale(cart, request.form.get("customer","").strip() or "Walk-in Customer", request.form.get("payment","Cash"))
        session["cart"] = {}; flash(f"Sale #{sid} completed. Total: ₹{total:,.2f}", "success")
    except ValueError as e: flash(str(e), "error")
    return redirect(url_for("sales_page"))

# ---------- Customer storefront ----------
@app.route("/")
def store():
    q = request.args.get("q","").strip(); cat = request.args.get("cat",""); sort = request.args.get("sort","new")
    order = {"low":"price ASC","high":"price DESC","new":"id DESC"}.get(sort,"id DESC")
    con = db()
    rows = con.execute(f"SELECT p.*, (SELECT ROUND(AVG(rating),1) FROM reviews WHERE product_id=p.id) rating, (SELECT COUNT(*) FROM reviews WHERE product_id=p.id) rcount FROM products p WHERE (name LIKE ? OR description LIKE ?) AND (?='' OR category=?) ORDER BY {order}",
                       (f"%{q}%",f"%{q}%",cat,cat)).fetchall()
    cats = [r[0] for r in con.execute("SELECT DISTINCT category FROM products ORDER BY category")]
    con.close()
    return render_template("store.html", products=rows, cats=cats, q=q, cat=cat, sort=sort)

@app.route("/shop/add", methods=["POST"])
def shop_add():
    pid = request.form.get("product_id", type=int); qty = request.form.get("quantity", 1, type=int)
    con = db(); p = con.execute("SELECT * FROM products WHERE id=?", (pid,)).fetchone(); con.close()
    cart = session.get("cart", {}); have = cart.get(str(pid), {}).get("quantity", 0)
    if not p or qty < 1 or p["stock"] < 1: ok, msg = False, "Product unavailable."
    else:
        cart[str(pid)] = {"id":pid,"name":p["name"],"price":p["price"],"quantity":min(have+qty, p["stock"])}
        session["cart"] = cart; ok, msg = True, f"{p['name']} added to your cart 🛒"
    if request.headers.get("X-Requested-With") == "fetch":      # sent by static/motion.js for the fly-to-cart animation
        return jsonify(ok=ok, message=msg, count=sum(i["quantity"] for i in session.get("cart", {}).values()))
    flash(msg, "success" if ok else "error")
    ref = request.referrer
    return redirect(ref if ref and ref.startswith(request.host_url) else url_for("store"))

@app.route("/shop/remove/<pid>", methods=["POST"])
def shop_remove(pid):
    cart = session.get("cart", {}); cart.pop(pid, None); session["cart"] = cart
    return redirect(url_for("my_cart"))

@app.route("/cart")
def my_cart():
    cart = session.get("cart", {})
    if cart:   # keep prices/stock in sync with what the owner has set
        con = db()
        for k, i in list(cart.items()):
            p = con.execute("SELECT price, stock FROM products WHERE id=?", (i["id"],)).fetchone()
            if not p or p["stock"] < 1: cart.pop(k)
            else: i["price"] = p["price"]; i["quantity"] = min(i["quantity"], p["stock"])
        con.close(); session["cart"] = cart
    return render_template("cart.html", cart=cart)

@app.route("/place-order", methods=["POST"])
@customer_required
def place_order():
    cart = session.get("cart", {})
    if not cart:
        flash("Your cart is empty.", "error"); return redirect(url_for("store"))
    try:
        sid, total = create_sale(cart, session["uname"], request.form.get("payment","Cash on Delivery"), "Pending",
                                 session["uid"], request.form.get("address","").strip())
        session["cart"] = {}; flash(f"Order #{sid} placed! Total ₹{total:,.2f}. The shop will confirm it soon.", "success")
        return redirect(url_for("my_orders"))
    except ValueError as e:
        flash(str(e), "error"); return redirect(url_for("my_cart"))

@app.route("/my-orders")
@customer_required
def my_orders():
    con = db()
    orders = con.execute("SELECT * FROM sales WHERE user_id=? ORDER BY id DESC", (session["uid"],)).fetchall()
    items = {o["id"]: con.execute("SELECT * FROM sale_items WHERE sale_id=?", (o["id"],)).fetchall() for o in orders}
    rets = {}
    for r in con.execute("SELECT * FROM returns WHERE user_id=? ORDER BY id DESC", (session["uid"],)).fetchall():
        rets.setdefault(r["item_id"], []).append(r)
    con.close()
    return render_template("orders.html", orders=orders, items=items, rets=rets)

# ---------- Cancel / Refund / Replace ----------
CANCELLABLE = ("Pending", "Confirmed")          # before the parcel is shipped
RETURNABLE = ("Delivered", "Completed")         # after the parcel arrived

def restock_order(con, sid):
    """Put the items of a cancelled order back into stock (only once)."""
    st = con.execute("SELECT status FROM sales WHERE id=?", (sid,)).fetchone()
    if st and st["status"] != "Cancelled":
        for i in con.execute("SELECT product_id, quantity FROM sale_items WHERE sale_id=?", (sid,)).fetchall():
            if i["product_id"]: con.execute("UPDATE products SET stock=stock+? WHERE id=?", (i["quantity"], i["product_id"]))

@app.route("/order/<int:sid>/cancel", methods=["POST"])
@customer_required
def cancel_order(sid):
    con = db(); o = con.execute("SELECT * FROM sales WHERE id=? AND user_id=?", (sid, session["uid"])).fetchone()
    if not o: con.close(); flash("We could not find that order.", "error"); return redirect(url_for("my_orders"))
    if o["status"] not in CANCELLABLE:
        con.close(); flash(f"Order #{sid} is already {o['status']}, so it cannot be cancelled now. You can request a refund or replacement after delivery.", "error")
        return redirect(url_for("my_orders"))
    restock_order(con, sid)
    con.execute("UPDATE sales SET status='Cancelled', cancel_reason=?, cancelled_at=CURRENT_TIMESTAMP WHERE id=?",
                (request.form.get("reason","").strip()[:200], sid))
    con.commit(); con.close()
    flash(f"Order #{sid} cancelled. Nothing was charged - your items went back to the shop.", "success")
    return redirect(url_for("my_orders"))

@app.route("/order/<int:sid>/return", methods=["POST"])
@customer_required
def request_return(sid):
    kind = request.form.get("kind","").strip().lower()
    kind = "Refund" if kind.startswith("ref") else "Replace" if kind.startswith("rep") else ""     # forgiving input (Postel)
    try: item_id = int(request.form.get("item_id","0"))
    except ValueError: item_id = 0
    con = db(); o = con.execute("SELECT * FROM sales WHERE id=? AND user_id=?", (sid, session["uid"])).fetchone()
    it = con.execute("SELECT * FROM sale_items WHERE id=? AND sale_id=?", (item_id, sid)).fetchone() if o else None
    if not o or not it or not kind:
        con.close(); flash("Please choose an item and Refund or Replace.", "error"); return redirect(url_for("my_orders"))
    if o["status"] not in RETURNABLE:
        con.close(); flash("Refund and replace open after your order is delivered.", "error"); return redirect(url_for("my_orders"))
    if con.execute("SELECT 1 FROM returns WHERE item_id=? AND status IN ('Requested','Approved')", (item_id,)).fetchone() or \
       con.execute("SELECT 1 FROM returns WHERE item_id=? AND status IN ('Refunded','Replaced')", (item_id,)).fetchone():
        con.close(); flash("This item already has a request. See its status below the item.", "error"); return redirect(url_for("my_orders"))
    con.execute("INSERT INTO returns(sale_id,item_id,user_id,kind,reason) VALUES(?,?,?,?,?)",
                (sid, item_id, session["uid"], kind, request.form.get("reason","").strip()[:300]))
    con.commit(); con.close()
    flash(f"{kind} request sent for {it['product_name']}. The shop will reply soon.", "success")
    return redirect(url_for("my_orders"))

@app.route("/returns")
@login_required
def returns_page():
    con = db()
    rows = con.execute("""SELECT r.*, i.product_name, i.quantity, i.price, i.product_id, s.customer FROM returns r
        JOIN sale_items i ON i.id=r.item_id JOIN sales s ON s.id=r.sale_id
        ORDER BY CASE r.status WHEN 'Requested' THEN 0 ELSE 1 END, r.id DESC""").fetchall()
    con.close()
    return render_template("returns.html", rows=rows)

@app.route("/returns/<int:rid>/<action>", methods=["POST"])
@login_required
def returns_action(rid, action):
    con = db(); r = con.execute("SELECT r.*, i.product_id, i.quantity, i.product_name FROM returns r JOIN sale_items i ON i.id=r.item_id WHERE r.id=?", (rid,)).fetchone()
    if not r or r["status"] != "Requested":
        con.close(); flash("This request was already handled.", "error"); return redirect(url_for("returns_page"))
    note = request.form.get("note","").strip()[:200]
    if action == "reject":
        new = "Rejected"
    elif action == "approve" and r["kind"] == "Refund":
        new = "Refunded"                                   # money goes back, item returns to stock
        if r["product_id"]: con.execute("UPDATE products SET stock=stock+? WHERE id=?", (r["quantity"], r["product_id"]))
    elif action == "approve":
        new = "Replaced"                                   # a new item is sent, stock goes down
        p = con.execute("SELECT stock FROM products WHERE id=?", (r["product_id"],)).fetchone() if r["product_id"] else None
        if not p or p["stock"] < r["quantity"]:
            con.close(); flash(f"Not enough stock to replace {r['product_name']}. Refund it instead or add stock first.", "error"); return redirect(url_for("returns_page"))
        con.execute("UPDATE products SET stock=stock-? WHERE id=?", (r["quantity"], r["product_id"]))
    else:
        con.close(); return redirect(url_for("returns_page"))
    con.execute("UPDATE returns SET status=?, note=?, updated_at=CURRENT_TIMESTAMP WHERE id=?", (new, note, rid))
    con.commit(); con.close(); flash(f"Request #{rid}: {new}.", "success"); return redirect(url_for("returns_page"))

# ---------- Owner: auto-feed import, status, exports ----------
ALIAS = {"name":"name product productname title item","category":"category type cat group","price":"price mrp cost rate amount",
         "stock":"stock qty quantity inventory units","description":"description desc details","features":"features feature specs specifications","image":"image img photo picture imageurl url link"}
CATS = {"Electronics":"phone laptop watch headphone earphone speaker camera charger tv bluetooth earbud",
        "Accessories":"bag backpack wallet belt cap sunglass","Home Appliances":"mixer coffee kettle fan iron cooker fridge",
        "Home & Office":"lamp desk chair pen notebook table","Fashion":"shirt jeans shoe saree dress tshirt","Grocery":"rice oil tea sugar atta dal snack"}

def num(v):
    try: return float(re.sub(r"[^\d.]", "", str(v)) or "x")
    except ValueError: return None

def guess_cat(name):
    n = name.lower()
    return next((c for c, ws in CATS.items() if any(w in n for w in ws.split())), "General")

def text_rows(text):
    """Splits each line on its own best delimiter, so mixed comma/tab/semicolon/pipe data still works."""
    rows = []
    for line in text.replace("\ufeff","").splitlines():
        if line.strip():
            d = max(",\t;|", key=line.count)
            rows += list(csv.reader([line], delimiter=d))
    return rows

def parse_rows(rows):
    """Messy raw rows -> clean product dicts. Auto-detects header, columns, category and description."""
    out = []; head = [re.sub(r"\W","",c.lower()) for c in rows[0]] if rows else []
    cmap = {k: next((i for i,h in enumerate(head) if h in v.split()), None) for k, v in ALIAS.items()}
    has_head = cmap["name"] is not None and cmap["price"] is not None
    for r in (rows[1:] if has_head else rows):
        r = [c.strip() for c in r]
        if has_head:
            g = lambda k: r[cmap[k]] if cmap[k] is not None and cmap[k] < len(r) else ""
            name, cat, price, stock, desc, feat, img = g("name"), g("category"), num(g("price")), num(g("stock")), g("description"), g("features"), g("image")
        else:   # headerless: text cells = name, category, description, features; numbers = price, stock
            img = next((c for c in r if c.lower().startswith("http")), ""); t = [c for c in r if c and c != img and num(c) is None]; n = [num(c) for c in r if c and num(c) is not None]
            name = t[0] if t else ""; cat = t[1] if len(t) > 1 else ""; desc = t[2] if len(t) > 2 else ""; feat = t[3] if len(t) > 3 else ""; img = next((c for c in r if c.startswith("http")), "")
            price = n[0] if n else None; stock = n[1] if len(n) > 1 else 0
        if not name or price is None: continue
        cat = cat or guess_cat(name)
        out.append(dict(name=name, category=cat, price=price, stock=int(stock or 0),
                        description=desc or f"{name} - quality {cat.lower()} product.", features=feat, image=img))
    return out

@app.route("/products/import", methods=["GET","POST"])
@login_required
def import_products():
    if request.method == "POST":
        f = request.files.get("file"); rows = []
        try:
            if f and f.filename.lower().endswith(".xlsx"):
                from openpyxl import load_workbook
                rows = [["" if c is None else str(c) for c in r] for r in load_workbook(f, read_only=True).active.iter_rows(values_only=True)]
            elif f and f.filename:
                rows = text_rows(f.read().decode("utf-8-sig", errors="ignore"))
            else: rows = text_rows(request.form.get("raw",""))
        except Exception as e:
            flash(f"Could not read the data: {e}", "error"); return redirect(url_for("import_products"))
        items = parse_rows(rows); con = db(); added = updated = 0
        for it in items:
            ex = con.execute("SELECT id FROM products WHERE lower(name)=lower(?)", (it["name"],)).fetchone()
            if ex:
                con.execute("UPDATE products SET price=?, stock=stock+?, image=COALESCE(NULLIF(?,''),image) WHERE id=?", (it["price"], it["stock"], it["image"], ex["id"])); updated += 1
            else:
                con.execute("INSERT INTO products(name,category,description,price,stock,features,image) VALUES(?,?,?,?,?,?,?)",
                            (it["name"],it["category"],it["description"],it["price"],it["stock"],it["features"],it["image"])); added += 1
        con.commit(); con.close()
        flash(f"Auto-import done: {added} new products added, {updated} existing updated (stock added).", "success" if items else "error")
        return redirect(url_for("products_page"))
    return render_template("import.html")

@app.route("/products/sample.csv")
@login_required
def sample_csv():
    return ("name,category,price,stock,description,features,image\nBluetooth Speaker,Electronics,1799,20,Portable party speaker,12h battery; waterproof,https://example.com/speaker.jpg\n"
            "Cotton T-Shirt,Fashion,499,60,Soft everyday tee,100% cotton\n", 200, {"Content-Type":"text/csv","Content-Disposition":"attachment; filename=products_sample.csv"})

@app.route("/sales/<int:sid>/status", methods=["POST"])
@login_required
def sale_status(sid):
    new = request.form.get("status","Completed")
    if new not in STATUSES:
        flash("Unknown order status.", "error"); return redirect(url_for("sales_page"))
    con = db()
    old = con.execute("SELECT status FROM sales WHERE id=?", (sid,)).fetchone()
    if old and old["status"] == "Cancelled" and new != "Cancelled":
        con.close(); flash("A cancelled order cannot be re-opened. Create a new sale instead.", "error"); return redirect(url_for("sales_page"))
    if old and new == "Cancelled": restock_order(con, sid)
    con.execute("UPDATE sales SET status=? WHERE id=?", (new, sid)); con.commit(); con.close()
    flash(f"Order #{sid} marked {new}.", "success"); return redirect(url_for("sales_page"))

@app.route("/export/sales.csv")
@login_required
def export_sales():
    con = db(); rows = con.execute("SELECT id,customer,total,payment,status,created_at FROM sales ORDER BY id DESC").fetchall(); con.close()
    buf = io.StringIO(); w = csv.writer(buf); w.writerow(["id","customer","total","payment","status","date"]); w.writerows([tuple(r) for r in rows])
    return buf.getvalue(), 200, {"Content-Type":"text/csv","Content-Disposition":"attachment; filename=sales.csv"}

@app.route("/analytics")
@login_required
def analytics():
    con=db()
    total=con.execute("SELECT COALESCE(SUM(total),0) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0]
    count=con.execute("SELECT COUNT(*) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0]
    avg=total/count if count else 0
    bycat=con.execute("""SELECT COALESCE(p.category,'Other') category, SUM(si.quantity*si.price) revenue FROM sale_items si
                         JOIN sales s ON s.id=si.sale_id AND COALESCE(s.status,'')!='Cancelled'
                         LEFT JOIN products p ON p.id=si.product_id GROUP BY COALESCE(p.category,'Other') ORDER BY revenue DESC""").fetchall()
    monthly=con.execute("""SELECT strftime('%Y-%m',created_at) month, SUM(total) revenue FROM sales WHERE COALESCE(status,'')!='Cancelled'
                           GROUP BY month ORDER BY month DESC LIMIT 6""").fetchall()[::-1]
    top=con.execute("""SELECT si.product_name, SUM(si.quantity) units, SUM(si.quantity*si.price) revenue
                       FROM sale_items si JOIN sales s ON s.id=si.sale_id WHERE COALESCE(s.status,'')!='Cancelled'
                       GROUP BY si.product_name ORDER BY revenue DESC LIMIT 10""").fetchall()
    con.close()
    return render_template("analytics.html",total=total,count=count,avg=avg,bycat=bycat,monthly=monthly,top=top)

def build_insights():
    con=db()
    revenue=con.execute("SELECT COALESCE(SUM(total),0) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0]
    count=con.execute("SELECT COUNT(*) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0]
    best=con.execute("""SELECT si.product_name,SUM(si.quantity) qty FROM sale_items si JOIN sales s ON s.id=si.sale_id
                        WHERE COALESCE(s.status,'')!='Cancelled' GROUP BY si.product_name ORDER BY qty DESC LIMIT 1""").fetchone()
    low=con.execute("SELECT name,stock FROM products WHERE stock<=5 ORDER BY stock").fetchall()
    no_sales=con.execute("""SELECT p.name FROM products p LEFT JOIN sale_items s ON p.id=s.product_id
                            WHERE s.id IS NULL LIMIT 5""").fetchall()
    con.close()
    tips=[]
    if count == 0:
        tips.append("No sales have been recorded yet. Add products and create your first sale from the Sales POS.")
    else:
        tips.append(f"You have recorded {count} orders and ₹{revenue:,.2f} in total revenue.")
    if best: tips.append(f"Best-selling product: {best['product_name']} ({best['qty']} units). Consider keeping extra stock.")
    if low: tips.append("Low-stock alert: " + ", ".join(f"{p['name']} ({p['stock']} left)" for p in low) + ". Reorder these items.")
    if no_sales: tips.append("Products with no recorded sales: " + ", ".join(p["name"] for p in no_sales) + ". Try a promotion or review their listing.")
    tips.append("Business tip: compare category revenue and average order value in Analytics before changing prices or running discounts.")
    return tips

@app.route("/assistant", methods=["GET","POST"])
@login_required
def assistant():
    question=request.form.get("question","").strip()
    tips=build_insights()
    answer=None
    if question:
        q=question.lower()
        if any(x in q for x in ["best","top","popular"]):
            answer=tips[1] if len(tips)>1 else tips[0]
        elif any(x in q for x in ["stock","inventory","reorder"]):
            answer=next((x for x in tips if "stock" in x.lower()), "Inventory looks healthy based on the current low-stock threshold of 5 units.")
        elif any(x in q for x in ["revenue","sales","income"]):
            answer=tips[0]
        elif any(x in q for x in ["promotion","marketing","slow"]):
            answer=next((x for x in tips if "no recorded sales" in x.lower()), "Try a limited-time bundle, highlight product benefits, and track the change in Analytics.")
        else:
            answer="Based on the current business data: " + " ".join(tips)
    return render_template("assistant.html",tips=tips,question=question,answer=answer)

@app.route("/api/summary")
@login_required
def api_summary():
    con=db()
    data={"revenue":con.execute("SELECT COALESCE(SUM(total),0) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0],
          "orders":con.execute("SELECT COUNT(*) FROM sales WHERE "+NOT_CANCELLED).fetchone()[0],
          "products":con.execute("SELECT COUNT(*) FROM products").fetchone()[0]}
    con.close()
    return jsonify(data)

init_db()

def lan_ip():
    """The address your phone should type (works even with no internet)."""
    sk = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: sk.connect(("10.255.255.255", 1)); return sk.getsockname()[0]
    except OSError: return "127.0.0.1"
    finally: sk.close()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000")); debug = os.getenv("FLASK_DEBUG") == "1"     # set FLASK_DEBUG=1 only on your own PC while coding
    print(f"\n  SalesPilot is running.\n  On this PC : http://127.0.0.1:{port}\n  On a phone : http://{lan_ip()}:{port}   (phone and PC must be on the same Wi-Fi)\n")
    if os.environ.get("WERKZEUG_RUN_MAIN") != "true" and not os.getenv("NO_BROWSER"):
        threading.Timer(1.3, lambda: webbrowser.open(f"http://127.0.0.1:{port}")).start()
    app.run(host=os.getenv("HOST", "0.0.0.0"), port=port, debug=debug)
