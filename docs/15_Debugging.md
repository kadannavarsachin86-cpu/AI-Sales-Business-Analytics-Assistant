# 15. DEBUGGING
| Problem | Fix |
|---|---|
| `ModuleNotFoundError: streamlit` | `pip install -r requirements.txt` |
| Phone cannot open Network URL | same Wi-Fi, allow Python in firewall, or use a public link |
| Logged out when page refreshes | Streamlit keeps login only while the tab stays open; sign in again |
| Data disappeared on Streamlit Cloud | free hosting resets files; set `DATA_DIR` to a persistent disk or use a hosted DB |
| `database is locked` | close other programs using the `.db`, retry |
| Photos not showing | check `static/uploads` exists and file name is in the DB `image` column |
| Animation not showing | phone has *Reduce motion* on, or a data-saver blocks scripts |
| Old look after update | hard refresh / clear cache (`C` then *Clear cache*) |
| Red error box | click it, read the last line; run locally with `streamlit run streamlit_app.py` to see the full traceback |

## Tips
Add `st.write(st.session_state)` temporarily to inspect login/cart state. Never leave debug output in the public version.
