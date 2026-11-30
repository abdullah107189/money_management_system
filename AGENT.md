# AGENT.md — AI Coding Agent Guide

## Project Overview
This monorepo is a full-stack Personal Accounting & Baki Management system with three workspace packages sharing one MongoDB-backed REST API:

- `/backend` — Express.js + TypeScript + Mongoose + Zod + JWT REST API (`/api/v1/...`), deployable to Vercel serverless and runnable locally on `0.0.0.0:5000`.
- `/frontend` — Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui mobile-first web application designed to look and behave like a native smartphone app (`430px` phone shell on desktop, edge-to-edge on mobile browsers). Serves as the rapid-iteration reference UI before syncing updates to `/mobile`.
- `/mobile` — React Native (Expo SDK 58) + Expo Router + TypeScript + `StyleSheet` mobile app targeting Android APK builds via EAS Build.

## How Agents Must Work in This Repo
1. **Read the Docs First**: Before making structural changes, check [AGENTS.md](file:///c:/Users/ASUS/Downloads/money%20mangement/AGENTS.md), [PRD.md](file:///c:/Users/ASUS/Downloads/money%20mangement/PRD.md), [ARCHITECTURE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/ARCHITECTURE.md), [DATABASE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/DATABASE.md), [API.md](file:///c:/Users/ASUS/Downloads/money%20mangement/API.md), `MASTER_PLAN.md`, `RULE.md`, `DESIGN.md`, `docs/`, and the Live Status Board below.
2. **⚠️ MANDATORY DATABASE DELETION FIREWALL (NEVER DELETE DB DATA WITHOUT 3 SEPARATE SPECIAL CONFIRMATIONS)**:
   - If the user EVER asks to delete, drop, clear, wipe, or remove ANY user, collection, or records from MongoDB (including requests phrased casually like *"delete demo data"*):
     1. **NEVER delete on the 1st or 2nd turn.** You MUST stop and obtain **AT LEAST THREE (3) separate, explicit user confirmations across 3 consecutive turns** (`1/3`, `2/3`, `3/3`) before executing any `deleteOne`, `deleteMany`, `drop`, or destructive DB script.
     2. **Use a Special, Unmistakable High-Alert Banner Every Time (NOT a normal casual question):** Every confirmation message MUST stand out visually with a unique warning header and exact impact details so the user immediately recognizes that real database records are about to be permanently deleted and can cancel (`NO` / `না`):
        - Turn 1: `🚨⛔【 DB DELETION FIREWALL — CONFIRMATION 1 / 3 】⛔🚨`
        - Turn 2: `🚨⛔【 DB DELETION FIREWALL — CONFIRMATION 2 / 3 】⛔🚨`
        - Turn 3: `☢️🛑【 FINAL DB WIPE LOCK — CONFIRMATION 3 / 3 】🛑☢️`
     3. Inside EVERY confirmation alert, explicitly list:
        - Target **Database name** & **Collection names**
        - Exact **User/Email** and **Document counts** that will be destroyed
        - Ask whether the user wants to **transfer/migrate or export a JSON backup** instead of deleting.
     4. If the user says `No` / `না` / hesitates at any step, **abort immediately**. Even after 3/3 confirmations, dump a local JSON backup into scratch before running the delete.
3. **Always Maintain the Live Status Board in `AGENT.md`**:
   - Every time a feature, business rule, bugfix, or phase is **confirmed**, **completed**, or **left pending**, agents MUST update the **Live Progress & Status Board** section at the bottom of `AGENT.md`.
   - Never start implementing unconfirmed accounting/business-rule changes before confirming the exact behavior with the user and recording it in `MASTER_PLAN.md` + `AGENT.md`.
3. **Backend-First Source of Truth & Modular Structure**:
   - Backend follows the modular architecture under `/backend/src/app/`:
     - `config/` (`env.ts`, `db.ts`), `errorHelpers/AppError.ts`, `interfaces/index.d.ts`, `middlewares/` (`checkAuth.ts`, `validationRequest.ts`, `globalErrorHandler.ts`, `notFound.ts`), `router/index.ts`, `utils/` (`bcrypt.ts`, `catchAsync.ts`, `jwt.ts`, `sendResponse.ts`, `setCookie.ts`, `userTokens.ts`), and `modules/` (`auth`, `user`, `account`, `category`, `person`, `transaction`, `recurring`, `analytics`).
   - All accounting math lives in `/backend/src/app/modules/transaction/accounting.engine.ts` and `transaction.service.ts`. Never duplicate balance math on the client.
4. **Sync Web & Mobile Parity**: `/frontend` is the fast-shipping web app. Any new feature or UX improvement validated in `/frontend` should remain cleanly typed against `/backend`'s REST contract so `/mobile` can mirror it directly.
5. **Environment Variables Only**:
   - `/backend` reads `PORT`, `MONGO_URI`, `JWT_SECRET`, `BASE_URL`, `CORS_ORIGIN` from `.env`.
   - `/frontend` reads `NEXT_PUBLIC_API_URL` from `.env.local` / `.env` (with optional in-app `localStorage` override for quick switching between Vercel and `localhost`).
   - `/mobile` reads `EXPO_PUBLIC_API_URL` from `.env` / `eas.json` (with optional in-app `AsyncStorage` override).
6. **Mandatory Verification**:
   - After backend edits: run `npx tsc --noEmit` and `npm run build` in `/backend`.
   - After frontend edits: run `npx tsc --noEmit` and `npm run build` in `/frontend`.
   - After mobile edits: run `npx tsc --noEmit` and `npx expo-doctor` in `/mobile`.
7. **Zero Code Comments**: Follow `RULE.md` strictly — do not leave `//` or `/* */` comments in any source or config file.

---

## Live Progress & Status Board

### Done (Current Baseline Built)
- [x] `/backend` Phase 1: Auth, Accounts, Categories, People, 18-type Transaction Engine, Recurring, Analytics, Vercel config (`vercel.json`)
- [x] `/backend` Architecture & Auth Upgrade: Refactored to modular `src/app/modules/*` layout (`Ride-Booking-System-Backend` pattern) with Access + Refresh JWT tokens, `tokenVersion` revocation, HTTP-only cookies + Bearer support, `ROLE` (`admin`, `user`) RBAC, `user` module, `sendResponse`, `catchAsync`; deleted `demo@example.com` and created `abdullah107189@gmail.com` (`admin`)
- [x] `/mobile` Phases 2–3: Expo Router app, Auth (with refresh-token interceptor, demo button removed), Dashboard, 5-tab Add UX, Ledger, People, Manage/Export, EAS APK config (`eas.json`)
- [x] `/frontend` Phase 4: Next.js + Tailwind + shadcn/ui mobile-first phone-shell web app + `vercel.json` + mobile touch-scroll fix + refresh-token interceptor + demo button removed
- [x] Project docs created: `AGENT.md`, `RULE.md`, `DESIGN.md`, `MASTER_PLAN.md`

### Accounting & System Rule Audit (Step-by-Step User Confirmation)
- [x] **Topic 1: Accounts / Wallets** — *Confirmed*:
  - Strict real-life balance check ("income first, then spend"): `cash`, `bank`, `mobile_banking`, `savings` cannot drop below `0` (`400 Insufficient balance` error; `credit_card` allowed negative for credit spending).
  - Remove `Archive` feature/UI clutter for Play Store simplicity; accounts with existing transactions cannot be deleted (`400` error).
  - Default currency is `BDT` (block mismatched-currency transfer).
- [x] **Topic 2: Basic Cashflow & Fees** — *Confirmed*:
  - `expense`, `recharge`, `subscription`, `fee`: deduct `-(amount + feeAmount)` from `accountId`; `feeAmount` is optional (`0` default).
  - `income`: adds `+(amount - feeAmount)` to `accountId`; strict error if `feeAmount >= amount` on any inflow.
  - `transfer`: keeps current rule (`-(amount + feeAmount)` on `accountId`, `+amount` on `toAccountId`, not counted as monthly expense).
  - Strict Category check: `expense`/`recharge`/`subscription`/`fee`/`split_bill`/`refund` require `type === 'expense'` category (when provided); `income` requires `type === 'income'` category (`400` error on mismatch).
- [x] **Topic 3: People, Loans & Baki (4-Mode MVP — Option A)** — *Confirmed*:
  - `Person.netBalance` convention: `+` = Receivable (they owe user), `-` = Payable (user owes them), `0` = Settled.
  - Simplify UI to 4 clear modes while tracking **Person + Wallet/Non-Cash + Date/Time**:
    1. **Give Loan / Baki** (`baki_give`, compatible with `lend`): `personId` required, `accountId` optional (if wallet chosen -> `-(amount + feeAmount)` with strict `>= 0` check; if Non-Cash -> no wallet change); `person.netBalance += amount`.
    2. **Borrow / Take Baki** (`baki_take`, compatible with `borrow`): `personId` required, `accountId` optional (if wallet chosen -> `+(amount - feeAmount)`; if Non-Cash -> no wallet change); `person.netBalance -= amount`.
    3. **Receive Back** (`repayment_in`): `personId` & `accountId` required; `account += (amount - feeAmount)`, `person.netBalance -= amount`; strict check requires `person.netBalance > 0` and `amount <= person.netBalance`.
    4. **Pay Back** (`repayment_out`): `personId` & `accountId` required; `account -= (amount + feeAmount)`, `person.netBalance += amount`; strict check requires `person.netBalance < 0` and `amount <= Math.abs(person.netBalance)`.
  - Persons with existing transactions cannot be deleted (`400` error).
- [x] **Topic 4: Split Bills & Unique Profile Rules** — *Confirmed*:
  - `split_bill` requires at least 1 split person (`sum(splits) <= amount`), no duplicate `personId` within the same split bill, and `Split Equally` divides by `(friends + 1)`.
  - Child split entries (`parentTxId != null`) are locked from standalone edit/delete; editing or deleting a split bill must happen through the parent `split_bill` (parent edit must roll back & re-apply child splits too).
  - **Unique Profile / Entity Rules**:
    - `Person`: unique `phone` per user (when provided); duplicate `name` allowed only when distinguished by unique `phone` or `note` (otherwise reject), and UI pickers/lists always show `name` + `phone`/`note` so same-named contacts never get mixed up.
    - `Account` (`userId + name`) and `Category` (`userId + type + name`) unique per user (case-insensitive).
- [x] **Topic 5: Special Operations** — *Confirmed*:
  - `refund`: keeps current behavior (`+(amount - feeAmount)` to `accountId`, does not subtract from `monthlyExpense`).
  - `deposit`: keeps current behavior (Pay `- (amount + fee)` / Return `+ (amount - fee)`, `personId` optional; Pay obeys Topic 1 `>= 0` wallet rule; Return validates `<= person.netBalance` when `personId` attached).
  - `debt_offset` & `bad_debt`: pure ledger adjustments (`Account.balance` untouched); enforce over-limit guards so `bad_debt` only writes off `netBalance > 0` (`<= netBalance`) and `debt_offset` stays within existing receivable/payable.
  - `balance_adjustment`: direct wallet adjustment (`balance_adjustment` tx); obeys Topic 1 `>= 0` rule for non-credit-card wallets.
- [x] **Topic 6: Edit/Delete Balance Rollback & Recurring** — *Confirmed*:
  - Edit & Delete automatically revert ("roll back") prior balance effects before applying updates or deleting; strict `400` error if rollback would push `cash`/`bank`/`mobile_banking`/`savings` below `0`.
  - Lock `txType` on edit (delete and re-create to change type); parent `split_bill` edit supports updating child splits cleanly.
  - **Remove Recurring Plans** from MVP UI/flows to keep the app clean and Play Store simple.
- [x] **Topic 7: Analytics, Monthly Charts & Percentages** — *Confirmed*:
  - Month switcher (`UTC+6` boundaries) on Dashboard/Analytics.
  - Charts + `%` breakdown for Monthly Income vs Expense vs Savings, Expense Categories (`%`), Income Sources (`%`), Wallet Distribution (`%`), and Others summary (Loans/Baki, Transfers/Fees, Refunds, Deposits, Bad Debt).
  - Net Worth card (`Wallet Total` + `Including Debts`).

### Execution Phases (Tracked in `MASTER_PLAN.md`)
- [x] Save all confirmed rules into `MASTER_PLAN.md` as Phases 5, 6, 7
- [x] **Phase 5 (`/backend`)**: Strict accounting rules, unique profiles, split-bill edit/lock, cross-currency & fee guards, monthly `UTC+6` analytics + `%` API
- [x] **Phase 6 (`/frontend`)**: Monthly SVG charts & `%` breakdowns, 4-mode Baki UX, split-bill edit & child lock, clean Manage screen without Archive/Recurring, Zod form validation & error handling
- [x] **Phase 7 (`/mobile`)**: Synced V2 MVP (`index.tsx` monthly SVG charts & `%`, `add.tsx` 4-mode Baki without Recurring, `transactions.tsx` child split lock, `people.tsx` unique `phone`/`note` display, `accounts.tsx` without Archive/Recurring)
