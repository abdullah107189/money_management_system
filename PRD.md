# PRD.md — Product Requirements Document

## 1. Product Vision
**Money Management** is a cross-platform Personal Accounting, Cashflow, Bulk-Purchase Allocation, and Baki (Informal Loan) Management system built for everyday Bangladeshi personal and student/mess finance workflows (BDT `৳` default, `UTC+6` Asia/Dhaka monthly cycles).

Users run the exact same ledger across:
- **Mobile-first Web App** (`/frontend`, `430px` phone shell on desktop, full-bleed mobile web)
- **Native Mobile App** (`/mobile`, Expo / Android APK)
- **Single Serverless API** (`/backend`, Express + MongoDB Atlas)

---

## 2. Target User Problems Solved
1. **Multi-Wallet Reality**: Users juggle `Cash` (`আম্মু`, `আব্বু`), `Mobile Banking` (`bKash`, `Rocket`, `Nagad`), `Bank`, `Savings`, and `Credit Cards`.
2. **Everyday Informal Debt (Baki / Dhar)**: Splitting meals, lending small amounts verbally or via wallet, tracking who owes whom, partial repayments, mutual debt offsets, and bad-debt write-offs without distorting monthly expense totals.
3. **Bulk Bazar / Mess Stock Splits (e.g. 15 pcs Eggs for ৳155)**:
   - User pays `৳155` from one wallet under one category (`Bazar` / `Fruits`).
   - Immediately or days later, portions (e.g. `10 pcs` -> `Meal` category, `2 pcs` -> `Friend` as a loan) are moved out of the original entry **without double-charging the wallet or leaving stale `৳155` history behind**.
4. **Category Trend & Daily Ledger Visibility**:
   - Users inspect daily grouped Income/Expense cards (`Daily | List`), filter by `Category`, `Wallet`, `Type`, `Month`, or `Search`, and drill into any category (e.g. `মিল 🍚`) to see its **6-month Trend Line Chart** and **day-by-day entries**.

---

## 3. Core Functional Requirements
- **Authentication & Isolation**: JWT access + refresh token rotation with `tokenVersion` revocation, per-user data isolation (`userId`), and role support (`user`, `admin`).
- **Accounts (Wallets)**: Non-credit-card balances cannot drop below `0` (`credit_card` may go negative); unique case-insensitive names per user; direct balance adjustments logged as `balance_adjustment`. Accounts with transactions cannot be deleted.
- **Categories & Quick Manage**: Income & Expense categories (`type` locked on transactions), custom icons/colors, unique `(userId, type, name)`, plus in-place **Quick Add / Edit / Delete** directly inside the New Entry (`/add`) screen.
- **Progressive New Entry (`/add`)**:
  - 5 top modes: `Expense`, `Income`, `Transfer`, `Loan / Baki` (`baki_give`, `baki_take`, `repayment_in`, `repayment_out`), `More` (`refund`, `deposit`, `debt_offset`, `bad_debt`, `balance_adjustment`).
  - Step-by-step progressive reveal (`Amount + In-App Calculator` -> `Wallet` -> `Category` -> `Dynamic Context UI` such as Transport routes or Food/Bazar item details -> `Bulk Stock / Qty Tracking`).
- **Move / Lend Split (`POST /transactions/:id/allocations`)**:
  - Partial move shrinks source `amount` & `itemQty` cleanly in place and creates the target `expense` or `lend` entry (`0` net wallet change).
  - Full (`100%`) move replaces/reclassifies the source entry so zero stale source history remains.
- **Analytics & Ledger Consistency**:
  - `UTC+6` monthly boundaries on Dashboard, Category Trend (`GET /analytics/category-trend`), and Ledger (`GET /transactions`).
  - Server-computed Ledger summary (`totalIncome`, `totalExpense`, `netBalance`, plus wallet-scoped `walletInflow`, `walletOutflow`, `walletNet`).

---

## 4. Non-Goals (Out of Scope for Current Release)
- Multi-user shared real-time collaborative workspaces (each user owns private wallets, contacts, and ledger entries).
- Automatic bank/bKash SMS scraping or Open Banking live sync.
- Recurring automated cron billing in MVP UI (API/model kept dormant for clean UX).
