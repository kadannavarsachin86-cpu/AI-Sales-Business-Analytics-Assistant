# 3. ARCHITECTURE
```
Phone / Laptop browser
        |  https
        v
  Streamlit  (streamlit_app.py)   <- UI + navigation + animation
        |  imports
        v
  app.py helpers (db, create_sale, parse_rows, insights)
        |
        v
  SQLite  sales_assistant.db       static/uploads (photos)
```
## Files
| File | Role |
|---|---|
| `streamlit_app.py` | Streamlit front-end (run this) |
| `app.py` | Original Flask app; its database and business functions are reused |
| `.streamlit/config.toml` | Theme and server options |
| `docs/` | Project documentation |

## Key decisions
- One database and one set of business rules for both front-ends.
- Session data (login, cart) is kept in `st.session_state`.
- Passwords hashed with Werkzeug (`generate_password_hash`).
- Stock is updated inside a single transaction.
