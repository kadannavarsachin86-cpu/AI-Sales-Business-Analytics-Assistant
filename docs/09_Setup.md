# 9. SETUP
## Requirements
Python 3.10+, packages in `requirements.txt` (streamlit, Flask, openpyxl).

## Local
```
python -m venv .venv
.venv\Scripts\activate        (Windows)   |   source .venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
copy .env.example .env         (then edit values)
streamlit run streamlit_app.py
```

## Open on phone (same Wi-Fi)
Use the **Network URL**; allow Python through the firewall.

## Public link (any phone, any network)
1. Push the folder to GitHub (do **not** upload `.env`, `.secret_key`, `*.db`).
2. Go to share.streamlit.io > New app > pick repo > main file `streamlit_app.py`.
3. In **Advanced settings > Secrets** add:
```
ADMIN_USER = "admin"
ADMIN_PASSWORD = "your-strong-password"
OWNER_CODE = "your-owner-code"
SECRET_KEY = "long-random-text"
```
4. Deploy and send the `https://...streamlit.app` link on WhatsApp.

Free hosting erases files on restart; for permanent data use a host with a disk and set `DATA_DIR`.
