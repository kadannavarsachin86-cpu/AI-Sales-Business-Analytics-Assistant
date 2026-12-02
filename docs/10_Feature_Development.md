# 10. FEATURE DEVELOPMENT
## How to add a feature
1. Write the idea in `01_PRD.md`.
2. Add a table/column in `init_db()` or `ensure_columns()` (use `ALTER TABLE ... ADD COLUMN` in try/except so old databases upgrade).
3. Add a function with the database logic.
4. Add a page function and register it in `OWNER_PAGES` or `CUSTOMER_PAGES`.
5. Test on a phone-width window (browser dev tools > 390 px).
6. Update docs 04, 05, 14.

## Feature backlog
| Idea | Effort |
|---|---|
| Online payment (UPI/Razorpay) | high |
| Invoice PDF download | medium |
| Email/WhatsApp order alerts | medium |
| Coupons / discounts | medium |
| Product photo from phone camera (`st.camera_input`) | low |
| Real LLM assistant | medium |

## Done in this version
Terms & Conditions, new animated login/register, Streamlit UI, mobile layout.
