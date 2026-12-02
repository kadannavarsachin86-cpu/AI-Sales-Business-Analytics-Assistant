# 12. MCP CONNECTION
MCP (Model Context Protocol) lets an AI assistant such as Claude read your shop data safely through "tools".

## Not required today
The current assistant is rule-based and needs no MCP. This file is the plan for later.

## Suggested read-only tools
| Tool | Returns |
|---|---|
| `get_summary` | revenue, orders, product count |
| `list_low_stock(limit)` | products with stock <= 5 |
| `top_products(days)` | best sellers |
| `order_status(order_id)` | status of one order |

## Safety
Read-only database user, no customer passwords or addresses, log every call, token kept in an environment variable.

## Steps
1. Create `mcp_server.py` wrapping `db()` queries.
2. Register the server in your AI client's MCP settings.
3. Ask: "Which items should I reorder this week?"
