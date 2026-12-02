# 8. PROJECT IMPLEMENTATION
## Phases
| # | Phase | Output |
|---|---|---|
| 1 | Database + business rules | `app.py` (done) |
| 2 | Streamlit pages | `streamlit_app.py` |
| 3 | Auth + Terms & Conditions | login/register with acceptance saved |
| 4 | Animated login/register | canvas animation + CSS |
| 5 | Mobile polish | CSS breakpoints, big buttons |
| 6 | Docs + tests | `docs/`, checklist in 14 |
| 7 | Deploy | Streamlit Cloud link |

## Code structure in `streamlit_app.py`
`CSS` -> helpers -> `auth_page()` -> customer pages -> owner pages -> `main()` router.

## Coding rules
Small functions, one page = one function, every database call closed in `finally`, every user text escaped before showing as HTML.
