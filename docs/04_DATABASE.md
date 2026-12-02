# 4. DATABASE (SQLite)
File: `sales_assistant.db` (set `DATA_DIR` to keep it on a persistent disk).

| Table | Main columns |
|---|---|
| products | id, name, category, description, price, stock, features, image, updated_at |
| users | id, name, email (unique), password (hash), role (customer/owner), shop, **terms_accepted_at** |
| sales | id, customer, total, payment, status, user_id, address, cancel_reason, cancelled_at, created_at |
| sale_items | id, sale_id, product_id, product_name, quantity, price |
| reviews | id, product_id, user_id, name, rating, text, photo, reply, replied_at |
| returns | id, sale_id, item_id, user_id, kind (Refund/Replace), reason, status, note |

## Relations
sales 1-N sale_items; products 1-N sale_items; users 1-N sales/reviews/returns.

## Order status flow
`Pending -> Confirmed -> Shipped -> Delivered/Completed`; `Cancelled` allowed from Pending/Confirmed (stock restored). `Cancelled` is never counted as revenue.

## Reset demo data
Stop the app, delete `sales_assistant.db`, start again.
