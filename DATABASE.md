# DATABASE.md — MongoDB Schema & Invariants

Database engine: **MongoDB** via **Mongoose 8** (`connection cached` in `backend/src/app/config/db.ts` for Vercel serverless reuse).

---

## 1. Entity Relationship Overview
```mermaid
erDiagram
  USER ||--o{ ACCOUNT : owns
  USER ||--o{ CATEGORY : owns
  USER ||--o{ PERSON : owns
  USER ||--o{ TRANSACTION : owns
  ACCOUNT ||--o{ TRANSACTION : "accountId / toAccountId"
  CATEGORY ||--o{ TRANSACTION : "categoryId"
  PERSON ||--o{ TRANSACTION : "personId"
  TRANSACTION ||--o{ TRANSACTION : "parentTxId (optional splits)"
```

---

## 2. Collections & Schemas

### `users` (`User`)
- `name`: `string` (required, trimmed)
- `email`: `string` (required, unique lowercase)
- `password`: `string` (bcryptjs hashed, omitted by default projections)
- `role`: `'admin' | 'user'` (default `'user'`)
- `tokenVersion`: `number` (default `0`, incremented on logout-all / revocation)
- `createdAt`, `updatedAt`

### `accounts` (`Account`)
- `userId`: `ObjectId` -> `User` (indexed)
- `name`: `string` (case-insensitive unique per user in service layer)
- `type`: `'cash' | 'bank' | 'mobile_banking' | 'credit_card' | 'savings'`
- `balance`: `number` (default `0`; updated atomically with MongoDB `$round(..., 2)` pipeline)
- `currency`: `string` (default `'BDT'`, uppercase)
- `color`: `string` (default `'#2563EB'`)
- `isArchived`: `boolean` (default `false`)
- `createdAt`: `Date`
- **Deletion Constraint**: Blocked (`400`) if any transaction references `accountId` or `toAccountId`.

### `categories` (`Category`)
- `userId`: `ObjectId` -> `User` (indexed)
- `name`: `string` (case-insensitive unique per `(userId, type)`)
- `type`: `'income' | 'expense'`
- `icon`: `string` (default `'tag'`)
- `color`: `string` (default `'#64748B'`)
- `isCustom`: `boolean` (default `true`)
- **Validation Constraint**: Expense-family transactions cannot attach an `'income'` category, and `'income'` transactions cannot attach an `'expense'` category.

### `people` (`Person`)
- `userId`: `ObjectId` -> `User` (indexed)
- `name`: `string` (required)
- `phone`: `string` (optional; unique per user when provided)
- `note`: `string` (optional; disambiguates duplicate names)
- `netBalance`: `number` (default `0`; updated atomically with `$round(..., 2)`)
  - `> 0`: Receivable (contact owes user)
  - `< 0`: Payable (user owes contact)
  - `0`: Settled
- **Deletion Constraint**: Blocked (`400`) if any transaction references `personId`.

### `transactions` (`Transaction`)
- `userId`: `ObjectId` -> `User` (indexed)
- `txType`: `19` enum values (`expense`, `income`, `transfer`, `lend`, `borrow`, `baki_give`, `baki_take`, `repayment_in`, `repayment_out`, `split_bill`, `recharge`, `subscription`, `refund`, `deposit`, `fee`, `debt_offset`, `bad_debt`, `balance_adjustment`, `expense_allocation`)
- `amount`: `number` (`min: 0`)
- `feeAmount`: `number` (`min: 0`, default `0`)
- `accountId`: `ObjectId` -> `Account` (optional for non-cash baki / offsets / bad debt / allocations, indexed)
- `toAccountId`: `ObjectId` -> `Account` (required for `transfer`)
- `categoryId`: `ObjectId` -> `Category` (optional, indexed)
- `personId`: `ObjectId` -> `Person` (required for loan/baki/repayment/offset/bad_debt, indexed)
- `parentTxId`: `ObjectId` -> `Transaction` (optional, links `split_bill` child shares, indexed)
- `note`: `string`
- `txDate`: `Date` (indexed; compound index `{ userId: 1, txDate: -1 }`)
- `paymentDetails`: `{ method?: string, referenceNo?: string, merchantOrBiller?: string, extraMeta?: Mixed }`
  - `extraMeta` holds `direction`, `routeFrom`, `routeTo`, `tag`, `rideMode`, `itemQty`, `itemUnit`, `itemName`, `unitPrice`.
- `createdAt`: `Date`

### `recurringplans` (`RecurringPlan`)
- Retained in backend model/router for API backward compatibility; dormant in current Web/Mobile MVP UI.
