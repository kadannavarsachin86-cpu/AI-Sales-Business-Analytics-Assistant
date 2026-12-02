# AI Sales & Business Analytics Assistant

## v12: premium animation, opens in your browser by itself  - START HERE
```
pip install -r requirements.txt
python streamlit_app.py        # starts the server AND opens your default (external) browser
```
or double-click `run_streamlit_windows.bat` (Mac/Linux: `./run_streamlit_mac_linux.sh`). Phone on the same Wi-Fi: use the "On a phone" address it prints.

**Browser fix:** `.streamlit/config.toml` had `headless = true`, which stops Streamlit opening a browser. It is removed, and the new `launch.py` waits until the server really answers before opening the page (`NO_BROWSER=1` turns this off, `PORT=9000` changes the port).

**Animated, canvas-drawn inner pages** (details + principle map in `docs/16_Animation_System.md`)
- Every page has its own animated canvas hero: shop (products do the wave), cart (items arc into the cart), orders (truck delivers a parcel), dashboard, products, POS, returns, reviews, analytics, assistant (robot).
- Dashboard / analytics: count-up KPI cards with self-drawing sparklines, canvas bar, line and donut charts (hover or touch a bar/slice to focus it).
- My Orders: a truck drives along a curved road between Pending > Confirmed > Shipped > Delivered, with confetti on delivery.
- Sign-in / register: glowing network or rising bubbles plus "Pilot", a hopping mascot that follows your finger.
- Global polish: buttons squash and stretch, "Add to cart" flies to the menu on an arc, errors shake, orders/sales/registration fire confetti, cards lift while the others step back.
- Uses all 12 principles: squash & stretch, anticipation, staging, pose-to-pose, follow-through, slow in/slow out, arcs, secondary action, snappy timing, exaggeration. Respects "Reduce motion".

**Errors fixed in v12**
- App could crash at start-up: `page_icon="✦"` is not a real emoji (now ✨). `enableCORS=false` start-up warning removed.
- Sign-in canvas animation froze for good after switching tabs and coming back.
- After placing an order / completing a sale the page still showed the old cart (now refreshes with a confirmation + confetti).
- Returns: approving a replace with no stock stopped the page, hiding every other request.
- Products: list did not refresh after save; Delete did nothing (no message) if the box was unticked; price 0 was accepted; non-image files were accepted as photos (checked by file signature now).
- Auto-import: errors are shown properly and the page refreshes afterwards.
- Owner Orders: loaded every order at once (now filtered in SQL, 20 per page + "Show more").
- Dashboard "last 7 days" could miss today (UTC vs local date).
- Logout was the last pill of the scrolling menu (hidden on the owner side); it is now a button in the header on every page.
- Owner menu (8 pages) did not scroll: scrollbar was hidden and the row stretched its parent. Now it scrolls by touch, mouse wheel or drag on narrow screens, wraps on wide screens, and keeps the selected page centred.
- Known limitation (unchanged): Streamlit forgets the login if you press F5.

## v11: Streamlit edition (mobile-friendly)
```
pip install -r requirements.txt
streamlit run streamlit_app.py
```
(or double-click `run_streamlit_windows.bat`). On a phone (same Wi-Fi) open the **Network URL** Streamlit prints.
**One link for everyone:** push to GitHub, deploy on share.streamlit.io with main file `streamlit_app.py`, add `ADMIN_PASSWORD`, `OWNER_CODE`, `SECRET_KEY` under Secrets. Full steps: `docs/09_Setup.md`.

New in v11
- Whole app rebuilt for Streamlit: shop, cart, orders, refund/replace, owner dashboard, products + auto-import, POS, returns, reviews, analytics, assistant.
- Phone layout: single column, scrollable pill menu, 16 px inputs (no iPhone zoom), big tap buttons.
- **Terms & Conditions** on sign-in and register (must tick; acceptance time + version saved with the account).
- New animated sign-in (glowing network that follows your finger) and register (rising bubbles you can pop) with sliding / flipping card.
- `docs/` folder with 15 project documents (PRD, DESIGN, ARCHITECTURE, DATABASE, API, AGENTS, Readme, Implementation, Setup, Feature Development, Auth & Security, MCP, Integrations, Testing & QA, Debugging).
- The old Flask version (`python app.py`) still works and shares the same database.


A beginner-friendly Flask + SQLite business app. It includes a product catalogue, product management, point-of-sale checkout, sales records, inventory tracking, analytics charts and a rule-based business insights assistant.

## v10: bug fixes, animated login, phone-ready

### Use it on your phone (same Wi-Fi)
1. On the PC run `python app.py` (or double-click `run_windows.bat`). The window prints a line like
   `On a phone : http://192.168.1.23:5000` - that is your address.
2. Phone and PC must be on the **same Wi-Fi** (or the PC can share a hotspot from the phone).
3. Open that address in Chrome (Android) or Safari (iPhone).
4. Windows may ask "Allow Python on networks?" - tick **Private networks** and Allow. If the page still does not open,
   allow Python through Windows Defender Firewall (or temporarily switch the Wi-Fi profile to *Private*).
5. Put it on the home screen: Android Chrome menu (3 dots) > **Add to Home screen / Install app**;
   iPhone Safari Share button > **Add to Home Screen**. It then opens full-screen like an app.
6. Use it from anywhere (not just home Wi-Fi): run `cloudflared tunnel --url http://localhost:5000` (or `ngrok http 5000`) and open the
   https link it prints, or deploy to a host such as PythonAnywhere / Render. Set `SECRET_KEY` and `ADMIN_PASSWORD` first!

### Bugs fixed
- Cancelled orders were counted in revenue, order count, charts, best-seller and AI tips (dashboard could show 3-4x the real revenue).
- Flask debug mode was ON while listening on the whole network - anyone on the Wi-Fi could run code on your PC. Now OFF (`FLASK_DEBUG=1` to turn on while coding).
- Default secret key could be used to forge an owner login. A random key is now created automatically (`.secret_key`), or use `SECRET_KEY` in `.env`.
- Added: same-site check on every POST, login throttling (8 wrong tries / 5 min), constant-time admin password check, demo-login hint hides itself once you change `ADMIN_PASSWORD`.
- Product form: crashed on missing fields and accepted negative price/stock/NaN. Order status accepted any text. Photos with non-English file names lost their extension (broken image).
- Two buyers could take the last item at the same time - stock is now checked atomically.
- Product and shop pages reloaded every 10 seconds and wiped a half-written review or address. Now a small "Prices or stock just changed - Refresh" bar appears instead.
- Numbers on the dashboard flickered because two scripts animated them. Hover lift / 3D tilt on cards never worked (animation fill-mode). Both fixed.
- Auto Import: the form cleaner turned tab-separated empty cells and blank lines into spaces. Fixed.
- Phones: inputs under 16px made iPhone zoom in; buttons were 100% wide inside the top bar and tables; bottom bar hid behind the iPhone home bar; accidental tap on the order-status list cancelled an order (now asks first).
- Charts needed internet (CDN). If the phone cannot reach it, a built-in offline chart is used instead.

### New: animated login page
`static/auth-fx.js` draws a live `<canvas>` behind the sign-in / register art: a glowing network of dots that follows your finger or mouse,
floating coins (owner) or product bubbles (customer), sparkles when you tap, and a "warp" when you press Sign in.
It pauses when the tab is hidden, and shows a still picture if the phone is set to "Reduce motion".

## v10.1: share ONE link that opens on any phone
**Quick way (free, from your own PC):** double-click `share_link_windows.bat`. It starts the app and a Cloudflare tunnel and prints a link like
`https://something.trycloudflare.com`. Send that link on WhatsApp - it opens on any phone, any network, exactly like on the PC.
Keep both windows open; the link changes each time and stops when you close them. (First run installs `cloudflared` with winget.)

**Permanent link (app online 24/7):** deploy to a host.
- **PythonAnywhere (free, keeps your database files):** upload the folder, create a Flask web app, set the WSGI file to `from app import app as application`,
  and add `SECRET_KEY` and `ADMIN_PASSWORD` as environment variables.
- **Render / Railway:** start command `BEHIND_PROXY=1 gunicorn app:app`. Free plans erase files on restart, so attach a disk and set `DATA_DIR` to it,
  otherwise products and orders will disappear.
- Always set `SECRET_KEY`, `ADMIN_PASSWORD`, and (optional) `PUBLIC_URL=https://your-link` so the 🔗 Share button and WhatsApp previews use the right address.

The 🔗 button (top bar) opens the phone's Share sheet with your link; WhatsApp/Telegram show a card with the SalesPilot icon.
Uploaded product/review photos live in `static/uploads` - on a host that erases files, use a persistent disk for that folder too.

## Features
- Admin login (demo account below)
- Dashboard: revenue, orders, product count, stock, recent sales and low-stock alerts
- Product catalogue with descriptions, features, categories, prices and stock
- Add, edit, search and delete products
- Sales POS: add products to cart, choose quantity, customer and payment method, checkout
- Automatic stock deduction and sales line-item records
- Analytics: revenue by month/category, top-selling products and average order value
- Business assistant: answers common sales, product and inventory questions using your local database
- SQLite database created automatically with demo products

## Run in VS Code
1. Install Python 3.10 or newer.
2. Extract this ZIP and open the `AI_Sales_Business_Analytics_Assistant` folder in VS Code.
3. Open Terminal > New Terminal.
4. Create a virtual environment:
   - Windows: `py -m venv .venv`
   - Activate: `.venv\Scripts\activate`
5. Install packages: `pip install -r requirements.txt`
6. Start the app: `python app.py`
7. Open `http://127.0.0.1:5000` in your browser.

## Demo login
- Username: `admin`
- Password: `admin123`

Change the demo credentials and secret key using environment variables before deploying. This starter project is intended for local learning/demo use. For real business use, add proper user accounts, password hashing, CSRF protection, role permissions, tax/invoice rules, backups and payment-gateway integration.

## Database
SQLite file `sales_assistant.db` is created in the project folder on first run. To reset demo data, stop the app and delete that file; it will be recreated next time.

## Important note about "AI"
The assistant currently uses transparent, database-driven business rules and does not call a paid AI API. This keeps the project free to run locally and avoids requiring an API key. A real LLM integration can be added later for natural-language analysis.

## What's new (v3)
- **Two views:** Customers see a storefront (search, category chips, sort, cart, checkout, order tracking). The owner sees the full business workspace.
- **Customer features:** register/sign in, cart, delivery address, My Orders with progress tracker (Pending → Confirmed → Shipped → Delivered).
- **Owner features:** online-order status updates, sales CSV export, pending-orders and customers on the dashboard.
- **Auto Import:** Products → Auto Import. Paste raw rows or upload CSV/TXT/Excel (.xlsx); columns, category and description are detected automatically; existing products get price updated and stock added.
- **Mobile + laptop:** responsive layout, bottom navigation bar for the owner on phones, dark mode toggle (◐).
- Run on your phone: start the app, then open `http://<your-PC-IP>:5000` on the same Wi-Fi.
- Customer pages: `/` (shop), `/register`, `/login`. Owner login: admin / admin123. Delete `sales_assistant.db` only if you want a fresh start (old databases upgrade automatically).

## Product images
Upload a photo (or paste an image URL) in Add/Edit Product. Images show on shop cards, the catalogue, the POS and a new product detail page (`/product/<id>`) with price, stock status, description and features. Auto Import accepts an `image` column or an http link in a row.

## v5: separate logins
- Customers: `/login` and `/register`. Owners: `/owner/login` and `/owner/register`.
- New owners need the owner access code (default `SALESPILOT-OWNER`; set `OWNER_CODE` in `.env` to change it). Demo owner: admin / admin123.
- `python app.py` opens your default browser automatically.

## v5 notes
- Separate sign-in/register for **Customer** (`/login`, `/register`) and **Owner** (`/owner/login`, `/owner/register`).
- New owners need the **owner code**: default `SALESPILOT-OWNER`. Change it by setting `OWNER_CODE` in your environment/.env.
- Customers can rate products and upload a photo (camera or gallery) with their review; owners can delete reviews.
- The app opens in your default browser automatically when you run `python app.py`.

## v6: feedback and reviews
- **Customers** can give feedback on any product page: tap 1-5 stars, write a comment, and add a photo with **📷 Take photo** (phone camera) or **🖼 Upload from gallery**. Customers can also reach it from **My Orders → ⭐ Give feedback**. Posting again updates the old feedback.
- **Owners** have a new **Reviews** page (sidebar): average rating, star breakdown, photos, filters (stars, with photo, needs reply), search, **reply** to customers and delete.
- Owner replies show on the product page under the customer's review.
- Owners create their shop account at `/owner/register` (needs `OWNER_CODE`, set in `.env`).

## v6: premium motion (animation principles)
Two files hold all the animation: `static/motion.css` (look) and `static/motion.js` (behaviour). Delete the two `<link>/<script>` lines in `templates/base.html` to switch it all off - the shop still works.
- **Squash & stretch:** buttons squash when pressed, stars and the cart icon bounce.
- **Anticipation:** buttons wind up before they act; the product pulls back before flying; pages fade out before navigating.
- **Staging:** the card you hover is lifted and the others dim; toasts appear on top.
- **Pose to pose / follow-through:** cards enter with clear key poses, overshoot, then settle; stars light up one after another.
- **Slow in, slow out:** every move uses easing curves, never linear.
- **Arcs:** "Add to cart" flies the product to the cart along a curved path; sparkles fall in arcs.
- **Secondary action:** cart wiggles, badge pops, photo drifts (parallax), icons wiggle in the sidebar.
- **Timing:** taps ~80-160 ms, UI ~300-500 ms, hero moves ~800 ms.
- **Exaggeration:** big star pop, confetti on success, shake on errors, numbers count up on the dashboard.
- Respects the device setting "reduce motion" (animations switch off automatically).

## v7: new look + cancel / refund / replace
- **Design:** Canva-style purple + teal palette, solid 3D buttons and cards (`static/design.css`). Menu is split into 3 small groups (Sell, Catalogue, Insights).
- **Cancel order (customer):** My Orders → ✕ Cancel order. Works while the order is Pending or Confirmed. Items go back into stock.
- **Refund / Replace (customer):** after delivery, tap ↩ Refund or replace on an item, pick one, send.
- **Owner:** new **Returns** page. Approve or reject with a short reply. Refund puts the item back in stock; Replace takes one out of stock.
- Owners cancelling an order from Orders also put the stock back. A cancelled order cannot be re-opened.
- Old databases upgrade automatically.

## v8: premium look ("Midnight & Gold")
- Midnight navy, champagne gold and violet glow (`static/premium.css`, `static/premium.js`).
- Motion: floating aurora background, shimmering hero, shine on buttons, numbers that count up, a golden spotlight that follows the mouse on cards, and order steps that light up one by one.
- Turn animations off? Your computer's "reduce motion" setting is respected automatically.

## v9: bright colours
- 4 colour themes: Candy (purple + pink), Sunset (orange + red), Ocean (blue + indigo), Forest (green + teal).
- Click the small coloured dots at the top of any page to switch. Your choice is remembered.
- All colours live in `static/colors.css` (3 main variables: `--a1`, `--a2`, `--a3`).
