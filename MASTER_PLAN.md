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
- Initialize Node + TypeScript project with Express, Mongoose, Zod, cors, dotenv, bcryptjs, jsonwebtoken, ts-node-dev.
- Create `.env.example` with `PORT=5000`, `MONGO_URI=`, `JWT_SECRET=`.
- Organize `/backend/src/`:
  - `config/db.ts` (MongoDB connection)
  - `models/` (Mongoose schemas)
  - `middlewares/` (JWT auth middleware, Zod validator, global error handler)
  - `services/` (Core accounting business logic)
  - `controllers/` and `routes/`

### 2. Mongoose Data Models (Core Schema)
1. `User`: `name`, `email` (unique), `passwordHash`, `createdAt`.
2. `Account`: `userId`, `name`, `type` (`cash`, `bank`, `mobile_banking`, `credit_card`, `savings`), `balance`, `currency`, `color`, `isArchived`, `createdAt`.
3. `Category`: `userId`, `name`, `type` (`income`, `expense`), `icon`, `color`, `isCustom`.
4. `Person`: `userId`, `name`, `phone`, `note`, `netBalance` (positive = receivable/they owe user, negative = payable/user owes them), `createdAt`.
5. `Transaction`: `userId`, `txType` (`expense`, `income`, `transfer`, `lend`, `borrow`, `baki_give`, `baki_take`, `repayment_in`, `repayment_out`, `split_bill`, `recharge`, `subscription`, `refund`, `deposit`, `fee`, `debt_offset`, `bad_debt`, `balance_adjustment`), `amount`, `feeAmount`, `accountId`, `toAccountId`, `categoryId`, `personId`, `parentTxId`, `note`, `txDate`, `paymentDetails` (embedded object: `method`, `referenceNo`, `merchantOrBiller`, `extraMeta`), `createdAt`.
6. `RecurringPlan`: `userId`, `title`, `txType`, `amount`, `accountId`, `categoryId`, `frequency` (`daily`, `weekly`, `monthly`, `yearly`), `nextRunDate`, `isActive`, `parentTxId`.

### 3. Core Backend Engines & REST API (`/api/v1/...`)
- **Auth (`/auth`)**: Register (auto-seeds default accounts: Cash, bKash, Bank and default categories for the new user), Login, Get Current User (`/me`).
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