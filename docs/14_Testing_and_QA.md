# 14. TESTING & QA
## Smoke test (5 minutes)
- [ ] App opens with no red error box
- [ ] Customer register fails without the Terms tick, works with it
- [ ] Customer sign in, add 2 items, place order
- [ ] Owner sign in (admin/admin123), order appears in Orders
- [ ] Change status to Shipped; customer sees it in My Orders
- [ ] Cancel a Pending order: stock goes back, revenue drops
- [ ] Refund request after Delivered; owner approves
- [ ] Wrong password 8 times shows the lock message

## Phone test
| Device | Check |
|---|---|
| Android Chrome 390 px | no sideways scroll, buttons tappable |
| iPhone Safari | no zoom on typing, bottom area not hidden |
| Landscape | login animation still fits |
| Slow 3G | page usable in under 8 s |

## Edge cases
Negative price, empty cart checkout, two buyers for the last item, 12 MB photo, non-English file name, emoji in names.

## Report a bug
Write: page, steps, expected, actual, phone model, screenshot.
