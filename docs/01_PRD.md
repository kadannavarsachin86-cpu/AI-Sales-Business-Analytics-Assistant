# 1. PRD - Product Requirements Document
## Product
**SalesPilot - AI Sales & Business Analytics Assistant**: a small-shop workspace (owner) plus storefront (customer) that runs in the browser, including on phones.

## Problem
Small shop owners track stock, orders and sales in notebooks or WhatsApp. They cannot see revenue, best sellers or low stock quickly, and customers cannot track orders.

## Users
| User | Goal |
|---|---|
| Owner | Manage products, take sales, update orders, see analytics, answer reviews, handle returns |
| Customer | Browse, add to cart, order, track, cancel, request refund/replace, rate products |

## Must-have features
1. Separate Customer and Owner sign-in / register, with **Terms & Conditions acceptance**.
2. Product catalogue (add, edit, delete, search, photo or image URL, auto-import CSV/Excel).
3. Storefront: search, category filter, cart, checkout with address, order tracking.
4. Owner POS, sales list, order status updates, CSV export.
5. Dashboard + analytics (revenue, orders, top products, category and monthly revenue).
6. Cancel / refund / replace flow with automatic stock handling.
7. Reviews with star rating and owner reply.
8. Rule-based business assistant (no paid API).
9. Works on phones: layout adjusts itself, no horizontal scrolling.

## Success metrics
- Page loads in under 3 s on 4G; no error on iPhone Safari or Android Chrome.
- Cancelled orders never counted in revenue.
- Stock never goes negative.

## Out of scope (v1)
Online payment gateway, tax/GST invoices, multi-shop accounts, email/SMS notifications.
