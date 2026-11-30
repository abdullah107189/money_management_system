# ARCHITECTURE.md — System Architecture & Implementation Map

## 1. Monorepo Topology
```text
money mangement/
├── backend/        # Express + TypeScript + Mongoose + Zod REST API (/api/v1/*)
├── frontend/       # Next.js 16 (App Router, Turbopack) + Tailwind + shadcn/ui Web App
├── mobile/         # Expo SDK 58+ / Expo Router + React Native StyleSheet App
├── docs/           # Setup, Feature Dev, Auth/Security, MCP/Integrations, QA/Debugging
├── PRD.md
├── DESIGN.md
├── ARCHITECTURE.md
├── DATABASE.md
├── API.md
├── AGENTS.md
└── README.md
```

---

## 2. Data & Control Flow
```mermaid
flowchart LR
  Web["Next.js /frontend (430px Shell)"] --> ApiClient["Axios + Refresh Token Interceptor"]
  Mob["Expo /mobile (Android APK)"] --> ApiClient
  ApiClient --> Express["Express Router (/api/v1/*)"]
  Express --> ZodMw["validateRequest (Zod params/query/body)"]
  ZodMw --> AuthMw["checkAuth (JWT + tokenVersion)"]
  AuthMw --> Ctrl["Module Controller (catchAsync)"]
  Ctrl --> Svc["Module Service"]
  Svc --> Engine["accounting.engine.ts (Single Source of Truth)"]
  Engine --> Mongo["MongoDB Atlas (Mongoose 8)"]
```

---

## 3. Accounting Engine (Single Source of Truth)
All wallet and person balance mutations live exclusively in:
- [accounting.engine.ts](file:///c:/Users/ASUS/Downloads/money%20mangement/backend/src/app/modules/transaction/accounting.engine.ts)
- [transaction.service.ts](file:///c:/Users/ASUS/Downloads/money%20mangement/backend/src/app/modules/transaction/transaction.service.ts)

Key invariants enforced server-side:
1. **Currency Rounding (`roundCurrency`)**: All monetary amounts, deltas, and MongoDB `$round` balance updates normalize to 2 decimal places (`0.01` precision), preventing IEEE-754 float drift (`0.1 + 0.2 !== 0.3`).
2. **Projected Balance Guard**: Every create, update, and delete pre-accumulates wallet deltas (`accumulateAccountDeltas` + `assertProjectedWalletBalances`) and rejects `< 0` for non-credit-card wallets (`400 Bad Request`).
3. **Atomic Reversal on Edit / Delete**: Prior effects (`multiplier: -1`) are rolled back before applying updated effects (`multiplier: 1`) or deleting documents.
4. **Move / Lend Split Integrity (`allocateFromExpense`)**:
   - Partial move updates the source transaction (`amount`, `extraMeta.itemQty`) and creates the moved target transaction (`expense` or `lend`) using the source `accountId`, resulting in `0` net change to wallet balance.
   - Full move (`100%`) converts category in place or swaps source `expense` into `lend` cleanly without leaving stale source history.
5. **UTC+6 Analytics Synchronization**: Both `/analytics/summary`, `/analytics/category-trend`, and `/transactions` (`summary` object) share consistent `EXPENSE_TX_TYPES` and `UTC+6` boundaries.

---

## 4. Backend Modular Structure (`/backend/src/app`)
- `config/` (`env.ts`, `db.ts` — cached serverless connection for Vercel)
- `middlewares/` (`checkAuth.ts`, `validationRequest.ts`, `globalErrorHandler.ts`, `notFound.ts`)
- `errorHelpers/AppError.ts`, `utils/` (`catchAsync.ts`, `sendResponse.ts`, `jwt.ts`, `bcrypt.ts`, `userTokens.ts`, `setCookie.ts`)
- `modules/`: `auth`, `user`, `account`, `category`, `person`, `transaction`, `recurring`, `analytics`

---

## 5. Frontend & Mobile Parity (`/frontend` & `/mobile`)
- Both clients share identical API interfaces (`src/types/api.ts`), service wrappers (`src/services/financeApi.ts`), formatting utilities (`src/utils/format.ts`), and category contextual helpers (`src/utils/categoryContext.ts`).
- Web-specific rule: Next.js 16 Cache Components enabled — never call unseeded `Date.now()` / `new Date()` directly during SSR/prerender in Client Component initial state; initialize date-dependent defaults inside `useEffect` (`page.tsx`, `transactions/page.tsx`).
