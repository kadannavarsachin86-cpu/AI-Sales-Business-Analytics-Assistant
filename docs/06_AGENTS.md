# 6. AGENTS
## Business Assistant (rule-based)
Reads the live database and answers with plain rules - free, offline, no API key.

| Question contains | Answer |
|---|---|
| best, top, popular | best-selling product |
| stock, inventory, reorder | low-stock list |
| revenue, sales, income | total revenue and orders |
| promotion, marketing, slow | products with no sales |
| anything else | all tips together |

## Rules for any future LLM agent
1. Read-only access to the database; never write.
2. Always exclude `Cancelled` orders from numbers.
3. Show amounts in Rs. (INR) with thousands separators.
4. Never reveal passwords, owner code or other customers' data.
5. If the data is empty, say so instead of guessing.
