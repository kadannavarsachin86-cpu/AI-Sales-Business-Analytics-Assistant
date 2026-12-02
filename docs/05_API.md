# 5. API
The Streamlit app calls Python functions directly (no HTTP needed). The Flask version in `app.py` still exposes these JSON routes:

| Method | Route | Auth | Returns |
|---|---|---|---|
| GET | `/api/version` | none | catalogue fingerprint `{v}` |
| GET | `/api/summary` | owner | `{revenue, orders, products}` |
| POST | `/shop/add` | none | add to cart (JSON when header `X-Requested-With: fetch`) |

## Python functions (used by Streamlit)
| Function | Purpose |
|---|---|
| `db()` | open SQLite connection |
| `create_sale(cart, customer, payment, status, uid, address)` | validates stock, saves sale, returns `(sale_id, total)` |
| `restock_order(con, sale_id)` | puts items back after cancel |
| `parse_rows(rows)` / `text_rows(text)` | auto-import of pasted/CSV data |
| `build_insights()` | text tips for the assistant |

Errors: `ValueError("Insufficient stock for X.")` from `create_sale`.
