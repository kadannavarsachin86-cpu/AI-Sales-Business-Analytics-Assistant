# 11. AUTHENTICATION & SECURITY
## Accounts
- Customer: email + password. Owner: email + password + owner code at registration; env admin (`ADMIN_USER`/`ADMIN_PASSWORD`) also works.
- Passwords stored as hashes, never plain text (minimum 6 characters).

## Terms & Conditions
- Sign in and Register both show a **"I agree to the Terms & Conditions"** checkbox and a *Read terms* panel.
- The button works only when ticked; on register the time is saved in `users.terms_accepted_at`.

## Protections
| Risk | Protection |
|---|---|
| Password guessing | 8 wrong tries / 5 minutes lock per email |
| Weak admin password | demo hint disappears after `ADMIN_PASSWORD` is changed |
| Stolen data | passwords hashed, DB not in public folder |
| HTML injection | all user text passed through `html.escape` |
| Owner pages opened by customers | role check on every page |
| Secrets in GitHub | keep `.env`, `.secret_key`, `*.db` in `.gitignore` |

## Before going public
Change `ADMIN_PASSWORD`, `OWNER_CODE`, `SECRET_KEY`. Use https links only.
