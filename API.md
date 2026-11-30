# API.md — REST API Reference

Base URL: `<BACKEND_URL>/api/v1` (e.g. `http://localhost:5000/api/v1`)

All protected routes accept either `Authorization: Bearer <accessToken>` or HTTP-only `accessToken` cookie (`checkAuth`). Standard response envelope:
```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

---

## 1. Health & Auth
- `GET /health` -> `{ success: true, status: "ok" }`
- `POST /auth/register` — `{ name, email, password }` -> `{ user, accessToken, refreshToken }` (`201`)
- `POST /auth/login` — `{ email, password }` -> `{ user, accessToken, refreshToken }`
- `POST /auth/refresh-token` — `{ refreshToken }` -> rotated tokens
- `POST /auth/logout` — clears auth cookies
- `POST /auth/logout-all` *(auth)* — increments `user.tokenVersion` to invalidate all sessions
- `GET /user/me` *(auth)* — current user profile

---

## 2. Accounts (`/accounts`, auth required)
- `GET /accounts?includeArchived=true|false` -> `Account[]`
- `POST /accounts` — `{ name, type, balance, currency?, color? }` -> `Account` (`201`)
- `PATCH /accounts/:id` — `{ name?, type?, currency?, color?, isArchived? }` -> `Account`
- `PATCH /accounts/:id/archive` — `{ isArchived }` -> `Account`
- `POST /accounts/:id/adjust` — `{ newBalance? | delta?, note?, txDate? }` -> `{ account, transaction }` (creates `balance_adjustment`)
- `DELETE /accounts/:id` -> `null` (fails with `400` if transactions reference the wallet)

---

## 3. Categories (`/categories`, auth required)
- `GET /categories?type=income|expense` -> `Category[]`
- `POST /categories` — `{ name, type, icon?, color? }` -> `Category` (`201`)
- `PATCH /categories/:id` — `{ name?, type?, icon?, color? }` -> `Category`
- `DELETE /categories/:id` -> `null`

---

## 4. People & Debt (`/people`, auth required)
- `GET /people` -> `Person[]`
- `POST /people` — `{ name, phone?, note? }` -> `Person` (`201`)
- `PATCH /people/:id` — `{ name?, phone?, note? }` -> `Person`
- `DELETE /people/:id` -> `null` (fails if `Transaction` references `personId`)
- `GET /people/:id/ledger` -> `{ person, transactions }`
- `POST /people/:id/settle` — `{ accountId, amount?, feeAmount?, note?, txDate? }` -> `{ person, transaction }`
- `POST /people/:id/offset` — `{ amount, counterpartyPersonId?, direction?, note?, txDate? }` -> `{ person, counterparty?, transactions }`

---

## 5. Transactions (`/transactions`, auth required)
- `GET /transactions`
  - Query params: `type`, `accountId`, `personId`, `categoryId`, `startDate`, `endDate`, `search`, `limit` (`1..500`), `page`
  - Returns:
    ```json
    {
      "transactions": [],
      "total": 42,
      "page": 1,
      "limit": 500,
      "summary": {
        "totalIncome": 15936.22,
        "totalExpense": 1075,
        "netBalance": 14861.22,
        "walletInflow": 100,
        "walletOutflow": 1155,
        "walletNet": -1055
      }
    }
    ```
- `POST /transactions` — `{ txType, amount, feeAmount?, accountId?, toAccountId?, categoryId?, personId?, note?, txDate?, paymentDetails?, splits?, direction?, targetBalance? }` -> `Transaction` (`201`)
- `GET /transactions/:id` -> `{ transaction, childTransactions }`
- `PATCH /transactions/:id` / `PUT /transactions/:id` -> `Transaction` (rolls back old balance effects, applies updated ones; `txType` immutable)
- `DELETE /transactions/:id` -> `null` (reverts balance effects & child `split_bill` entries)
- `POST /transactions/:id/allocations` — Move / Lend part or all of an expense into another Category or Friend loan:
  - Body: `{ targetKind: 'category' | 'person', categoryId?, personId?, quantity?, amount?, totalItemQty?, itemUnit?, itemName?, txDate?, note? }`
  - Returns: `{ remainingTransaction: Transaction | null, movedTransaction: Transaction }` (`201`)

---

## 6. Analytics (`/analytics`, auth required)
- `GET /analytics/summary?month=YYYY-MM&startDate=...&endDate=...`
  - `UTC+6` monthly totals, `totalNetWorth`, `netWorthIncludingDebts`, `expenseCategories`, `incomeCategories`, `walletDistribution`, `othersSummary`, `totalReceivables`, `totalPayables`, `recentTransactions`.
- `GET /analytics/category-trend?categoryId=...&type=expense|income&month=YYYY-MM&months=6`
  - Returns `{ category, selectedMonth, selectedMonthTotal, monthlySeries: [{ month, label, total }], transactions }`.
