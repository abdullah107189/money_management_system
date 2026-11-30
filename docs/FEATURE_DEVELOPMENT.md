# Feature Development Workflow

Follow this exact sequence whenever adding or modifying features so Web, Mobile, and Accounting stay 100% aligned.

---

## 1. End-to-End Change Checklist
1. **Confirm Business & Accounting Rules**:
   - Check `PRD.md`, `AGENTS.md`, and `DATABASE.md` before altering wallet/debt formulas.
   - Ask the user before changing any irreversible accounting rule.
2. **Backend First (`/backend`)**:
   - Update interface/enum in `*.interface.ts` and Mongoose schema in `*.model.ts`.
   - Update Zod schemas in `*.validation.ts`.
   - Implement math strictly inside `accounting.engine.ts` / `*.service.ts` using `roundCurrency` (`2` decimals).
   - Run `npm.cmd run typecheck` and `npm.cmd test`.
3. **Sync Web Client (`/frontend`)**:
   - Mirror new types in `frontend/src/types/api.ts` and Axios helpers in `frontend/src/services/financeApi.ts`.
   - Keep Next.js 16 Cache Components happy: never call `Date.now()` / `new Date()` in top-level render or unguarded initial `useState(...)` for Client Pages; seed in `useEffect`.
   - Run `npx.cmd tsc --noEmit` and `npm.cmd run build`.
4. **Sync Mobile Client (`/mobile`)**:
   - Mirror `mobile/src/types/api.ts`, `mobile/src/services/financeApi.ts`, components, and tab screens (`(tabs)/*.tsx`).
   - Use tokens from `mobile/src/theme/theme.ts` and `lucide-react-native` icons.
   - Run `npx.cmd tsc --noEmit`.
5. **Enforce Zero Comments (`RULE.md`)**:
   - Never add `//`, `/* */`, or JSX comments in `.ts`, `.tsx`, `.css`, or `.json` files.

---

## 2. Adding a New Transaction Type Safely
Touch every one of these files so exhaustiveness checks stay green:
- **Backend**:
  1. `transaction.interface.ts` (`TRANSACTION_TYPES`)
  2. `accounting.engine.ts` (`computeTransactionEffects`, `isInflowTransaction`, `requiresAccount`, `requiresPerson`)
  3. `transaction.service.ts` (`EXPENSE_CATEGORY_TX_TYPES` / `INCOME_CATEGORY_TX_TYPES`, `validatePersonBalanceGuards`, `listTransactions` summary)
  4. `analytics.service.ts` (`EXPENSE_TX_TYPES` or `othersSummary` bucket)
  5. `backend/src/scripts/testAccountingMath.ts` (add assertions!)
- **Web & Mobile**:
  6. `types/api.ts` (`TransactionType`)
  7. `utils/format.ts` (`TX_TYPE_LABELS`, `getTxSign`)
  8. `app/(tabs)/transactions.tsx` & `app/transactions/page.tsx` (`TYPE_FILTERS`, `isLedgerExpenseTx`/`getWalletCashDeltaForAccount`)
