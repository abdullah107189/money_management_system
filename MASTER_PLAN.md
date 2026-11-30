# Project Blueprint: Personal Accounting App (Express + MongoDB Backend & React Native Expo Frontend)

## Global Rules for AI Agent
- Monorepo Structure:
  - `/backend`: Node.js, Express.js, TypeScript, MongoDB with Mongoose, Zod (request validation), bcryptjs, jsonwebtoken, cors, dotenv.
  - `/mobile`: React Native (Expo latest SDK), Expo Router, TypeScript, Axios, AsyncStorage, `lucide-react-native`, `expo-file-system`, `expo-sharing`.
- Styling (Mobile): Use React Native `StyleSheet` with a clean, modern centralized `mobile/src/theme/theme.ts` (avoid NativeWind to prevent Metro/Babel issues in Expo Go).
- Code Style: Strict TypeScript in both `/backend` and `/mobile`, clean modular MVC/Service architecture, centralized error handling, and DO NOT write any comments anywhere in the code.
- Execution Rule: Complete ONLY the requested Phase. Do not jump ahead. Verify zero TypeScript errors (`npx tsc --noEmit`) in the affected folder(s) at the end of each Phase, then summarize what was built.

---

## PHASE 1: Complete Backend (Express.js + TypeScript + MongoDB)

### 1. Project Setup (`/backend`)
- Initialize Node + TypeScript project with Express, Mongoose, Zod, cors, cookie-parser, http-status-codes, dotenv, bcryptjs, jsonwebtoken, ts-node-dev.
- Create `.env.example` with `PORT=5000`, `MONGO_URI=`, `JWT_SECRET=`, `JWT_EXPIRES=1d`, `JWT_REFRESH_SECRET=`, `JWT_REFRESH_EXPIRES=30d`, `BCRYPT_SALT_ROUND=10`.
- Organize `/backend/src/` (modular `Ride-Booking-System-Backend` layout):
  - `src/app/config/` (`env.ts`, `db.ts`)
  - `src/app/errorHelpers/` (`AppError.ts`)
  - `src/app/interfaces/` (`index.d.ts`)
  - `src/app/middlewares/` (`checkAuth.ts`, `validationRequest.ts`, `globalErrorHandler.ts`, `notFound.ts`)
  - `src/app/utils/` (`bcrypt.ts`, `catchAsync.ts`, `jwt.ts`, `sendResponse.ts`, `setCookie.ts`, `userTokens.ts`)
  - `src/app/router/` (`index.ts`)
  - `src/app/modules/` (`auth`, `user`, `account`, `category`, `person`, `transaction` including `accounting.engine.ts`, `recurring`, `analytics`)
  - `src/app.ts` and `src/server.ts`

### 2. Mongoose Data Models (Core Schema)
1. `User`: `name`, `email` (unique), `passwordHash`, `role` (`admin`, `user`), `isBlocked`, `tokenVersion`, `createdAt`.
2. `Account`: `userId`, `name`, `type` (`cash`, `bank`, `mobile_banking`, `credit_card`, `savings`), `balance`, `currency`, `color`, `isArchived`, `createdAt`.
3. `Category`: `userId`, `name`, `type` (`income`, `expense`), `icon`, `color`, `isCustom`.
4. `Person`: `userId`, `name`, `phone`, `note`, `netBalance` (positive = receivable/they owe user, negative = payable/user owes them), `createdAt`.
5. `Transaction`: `userId`, `txType` (`expense`, `income`, `transfer`, `lend`, `borrow`, `baki_give`, `baki_take`, `repayment_in`, `repayment_out`, `split_bill`, `recharge`, `subscription`, `refund`, `deposit`, `fee`, `debt_offset`, `bad_debt`, `balance_adjustment`), `amount`, `feeAmount`, `accountId`, `toAccountId`, `categoryId`, `personId`, `parentTxId`, `note`, `txDate`, `paymentDetails` (embedded object: `method`, `referenceNo`, `merchantOrBiller`, `extraMeta`), `createdAt`.
6. `RecurringPlan`: `userId`, `title`, `txType`, `amount`, `accountId`, `categoryId`, `frequency` (`daily`, `weekly`, `monthly`, `yearly`), `nextRunDate`, `isActive`, `parentTxId`.

### 3. Core Backend Engines & REST API (`/api/v1/...`)
- **Auth (`/auth`)**: Register (auto-seeds default accounts: Cash, bKash, Bank and default categories for the new user), Login (issues access + refresh JWT tokens and HTTP-only cookies), Refresh Token (`/refresh-token`), Logout (`/logout` revoking `tokenVersion`), Change Password (`/change-password`), Get Current User (`/me`).
- **Users (`/user`)**: Admin user listing, role update, block/unblock management protected via `checkAuth(ROLE.admin)`.
- **Accounts (`/accounts`)**: CRUD, archive, and direct balance adjustment.
- **Categories (`/categories`)**: CRUD for custom income/expense categories.
- **Transactions (`/transactions`)**:
  - Create transaction with automatic account balance and person `netBalance` updates (handles expense, income, transfer with fee, lend/borrow, baki, repayment, split bills linking child entries via `parentTxId`, refunds, deposits, fees, debt offset, bad debt write-off, balance adjustments).
  - List with query filters (`type`, `accountId`, `personId`, `startDate`, `endDate`, `search`).
  - Edit & Delete with exact balance rollback before applying updates or removing records.
- **People (`/people`)**: CRUD, person-wise ledger history, one-step settlement endpoint, and mutual debt-offset endpoint.
- **Recurring (`/recurring`)**: CRUD, toggle active state, and `/recurring/process-due` endpoint to auto-create due transactions.
- **Analytics (`/analytics/summary`)**: Total net worth, monthly income vs. expense, category totals, total receivables, total payables, and recent transactions.
- Ensure Express binds to `0.0.0.0` so mobile devices on the same Wi-Fi can connect cleanly.

---

## PHASE 2: React Native Expo Setup, Auth, Dashboard & 5-Tab Transaction UX

### 1. Mobile Project Setup (`/mobile`)
- Initialize Expo app with Expo Router and TypeScript.
- Install `axios`, `@react-native-async-storage/async-storage`, `lucide-react-native`, `expo-file-system`, `expo-sharing`.
- Create `mobile/src/config/api.ts` with a clearly labeled `API_BASE_URL` constant (defaulting to `http://192.168.0.100:5000/api/v1` and reading `EXPO_PUBLIC_API_URL` if set) plus Axios interceptor attaching the stored JWT token.
- Create Auth Context (`mobile/src/context/AuthContext.tsx`) with Login and Register screens.

### 2. Navigation & Dashboard (`mobile/app/(tabs)/`)
- Bottom Tab Navigation: `index.tsx` (Dashboard), `transactions.tsx` (Ledger), `add.tsx` (Highlighted center Add button), `people.tsx` (People & Baki), `accounts.tsx` (Accounts & Settings).
- **Dashboard (`index.tsx`)**:
  - Trigger `/recurring/process-due` silently on load.
  - Net Worth card with show/hide balance toggle.
  - Horizontal Account balance cards.
  - Monthly Income vs. Expense summary cards.
  - Receivable vs. Payable quick strip.
  - Recent 5 transactions list with pull-to-refresh and auto-refresh on screen focus.

### 3. Five-Tab Transaction Entry Screen (`add.tsx`)
Build a fast, clean form with 5 top tabs connected to `/api/v1/transactions`:
1. **Expense**: Amount, Account, Category, Date, Note, optional toggles for Fee, Payment Details (Recharge/Biller), and Split Bill (pick people and shares).
2. **Income**: Amount, Account, Category, Date, Note, optional Payment Details.
3. **Transfer**: Amount, From Account, To Account, optional Transfer Fee, Date, Note.
4. **Loan / Baki**: Mode selector (Lend / Give Baki, Borrow / Take Baki, Receive Repayment, Make Repayment), Select or Quick-Add Person, Amount, Account, Note.
5. **More / Special**: Selector for Refund, Security Deposit, Debt Offset, Bad Debt Write-off, and Direct Balance Adjustment.
- Include a toggle on relevant tabs to also save as a Recurring Plan.

---

## PHASE 3: Ledger Filters, People Settlement, Export & APK Build Readiness

### 1. Ledger Screen (`transactions.tsx`)
- Search bar and filter chips (Transaction Type, Account, Date Range: This Week, This Month, All).
- Tap any transaction for a Detail Modal with Edit and Delete actions (synced with backend balance rollback).

### 2. People & Baki Manager (`people.tsx`)
- Segmented tabs: All / They Owe Me (Receivable) / I Owe (Payable).
- Person detail view showing full transaction history with that person.
- Quick "Record Settlement" and "Debt Offset" modals.

### 3. Accounts, Categories, Recurring & Export (`accounts.tsx`)
- Manage Accounts (add/edit/archive), Custom Categories, and Recurring Plans (pause/resume/delete).
- Settings option to view/update Backend API URL if needed and Logout button.
- Export transactions to CSV/JSON file using `expo-file-system` and `expo-sharing`.

### 4. Final Verification & APK Config
- Configure `mobile/app.json` and `mobile/eas.json` for Android APK builds.

---

## PHASE 4: Mobile-First Web Application (`/frontend` — Next.js + TypeScript + Tailwind + shadcn/ui)

### 1. Web Project Setup (`/frontend`)
- Initialize Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui (`button`, `card`, `input`, `label`, `dialog`, `badge`, `switch`, `tabs`, `separator`, `scroll-area`).
- Configure `frontend/.env` and `frontend/.env.example` with `NEXT_PUBLIC_API_URL` (supporting both deployed Vercel backend and local `http://localhost:5000/api/v1`) plus `45000` ms Axios timeout and in-app API URL override in `localStorage`.

### 2. Phone-First Layout & Full Feature Parity
- Render inside a mobile-first phone shell (`max-w-[430px]` centered on desktop, edge-to-edge on mobile) with a fixed 5-tab bottom navigation bar (`Dashboard`, `Ledger`, center `+` `Add`, `People`, `Manage`).
- Implement `/login` & `/register` (with Demo Account quick-fill and API URL switcher), `/` Dashboard (Net Worth toggle, Accounts strip, Monthly Income/Expense, Receivable/Payable strip, Category Totals, Recent 5, silent `/recurring/process-due`), `/add` 5-tab transaction entry, `/transactions` filtered Ledger with Detail/Edit/Delete modal, `/people` Baki manager with Settlement & Debt Offset dialogs, and `/accounts` Accounts/Categories/Recurring managers + browser CSV/JSON export.

---

## PHASE 5: V2 Clean MVP Backend — Strict Accounting, Unique Profiles & Monthly Analytics (`/backend`)

### 1. Accounts & Wallets Strict Rules
- Enforce `balance >= 0` on `cash`, `bank`, `mobile_banking`, and `savings` across all outflows, transfers, rollbacks, and `balance_adjustment` (`credit_card` allowed negative for credit spending). Return `400 Insufficient balance in <AccountName>`.
- Enforce unique account `name` (case-insensitive) per user and default `currency: 'BDT'`; reject cross-currency transfers.
- Remove `Archive` clutter from active MVP flows; accounts with existing transactions cannot be deleted (`400`).

### 2. Cashflow, Fee & Category Strict Validation
- Optional `feeAmount >= 0`; on inflows (`income`, `refund`, `borrow`, `baki_take`, `repayment_in`, `deposit` return), strictly reject `feeAmount >= amount`.
- Enforce strict category type matching (`expense`/`recharge`/`subscription`/`fee`/`split_bill`/`refund` accept only `expense` categories; `income` accepts only `income` categories).
- Enforce unique `(userId, type, name)` (case-insensitive) on categories.

### 3. People, 4-Mode Baki MVP & Unique Profile Rules
- Enforce unique `phone` per user (when provided) on `Person`; allow duplicate `name` only when distinguished by unique `phone` or `note`, otherwise return `400`/`409`.
- Standardize Loan/Baki to 4 clean MVP modes (`baki_give`/`lend`, `baki_take`/`borrow` with optional `accountId` for Wallet vs Non-Cash; `repayment_in` & `repayment_out` requiring `accountId` and enforcing `amount <= netBalance` / `Math.abs(netBalance)`).
- Block deleting a person with existing transactions.

### 4. Split Bills & Edit/Delete Rollback Integrity
- `split_bill` requires at least 1 split person, no duplicate `personId` in splits, and `sum(splits) <= amount`.
- Lock `split_bill` child entries (`parentTxId != null`) from standalone edit/delete; support updating `splits` when editing the parent `split_bill`.
- Lock `txType` on transaction edit; enforce `>= 0` wallet balance check during edit/delete rollbacks.
- Remove Recurring Plans from active MVP flows.

### 5. Monthly Analytics Engine (`GET /api/v1/analytics/summary`)
- Support `?month=YYYY-MM` (and `startDate`/`endDate`) aligned to `UTC+6` month boundaries.
- Return `monthlyIncome`, `monthlyExpense`, `netSavings`, `expensePct`, `savingsPct`, `expenseCategories` (with `percentage`), `incomeCategories` (with `percentage`), `walletDistribution` (with `percentage`), and `othersSummary` (baki/loan given & taken, repayments, transfers & fees, refunds, deposits, bad debt), plus `totalNetWorth`, `netWorthIncludingDebts`, `totalReceivables`, `totalPayables`, and `recentTransactions`.

---

## PHASE 6: Web Frontend V2 — Monthly Charts, Percentages & Clean MVP UX (`/frontend`)

### 1. Dashboard Monthly Charts & Analytics (`/`)
- Add `< Prev | Month Year | Next >` month switcher.
- Add SVG Donut/Bar Charts and percentage (`%`) breakdowns for Income vs Expense vs Savings, Expense by Category, Income by Source, Wallet Distribution, and Others Summary.
- Remove silent `/recurring/process-due` call.

### 2. Clean 5-Tab Add Entry & Disambiguated Profiles (`/add`)
- Remove Recurring Plan toggles from Expense, Income, and Transfer tabs.
- Simplify Loan / Baki tab to the 4 confirmed MVP modes (`Give Loan / Baki`, `Borrow / Take Baki`, `Receive Back`, `Pay Back`) with clear Wallet vs Non-Cash selector.
- Always show `name` + `phone`/`note` across Person pickers and Split Bill rows.

### 3. Ledger, People & Manage Cleanup (`/transactions`, `/people`, `/accounts`)
- Display clear `From → To` / `Non-Cash` + date/time labels on transactions; lock standalone edit/delete on `split_bill` child rows and support editing `splits` on parent `split_bill`.
- Remove Archive and Recurring managers/tabs from `/accounts` so the app stays clean and focused.
- Verify `npx tsc --noEmit` and `npm run build` inside `/frontend`.

---

## PHASE 7: Mobile App Sync & Play Store Release Readiness (`/mobile`)
- Mirror all Phase 5 & Phase 6 improvements into `/mobile` (`index.tsx` monthly charts + `%` using `react-native-svg`, `add.tsx` 4-mode Loan/Baki without Recurring, `transactions.tsx` split-bill edit & child lock, `people.tsx` unique `phone`/`note` display, `accounts.tsx` without Archive/Recurring).
- Verify `npx tsc --noEmit` and `npx expo-doctor` in `/mobile` and prepare `eas.json` Play Store `app-bundle` (`aab`) + `apk` profiles.