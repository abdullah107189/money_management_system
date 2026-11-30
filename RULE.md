# RULE.md — Engineering & Architecture Rules

## 1. Monorepo Boundaries
- `/backend`: Node.js, Express, TypeScript (`strict: true`), Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`.
- `/frontend`: Next.js (App Router), React, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui components, `lucide-react`, Axios.
- `/mobile`: Expo SDK 58+, Expo Router, TypeScript (`strict: true`), React Native `StyleSheet` (`mobile/src/theme/theme.ts`), `lucide-react-native`, Axios, `AsyncStorage`.

## 2. Code Style & Cleanliness
- **Strict TypeScript**: `strict: true`, zero `any` types unless unavoidable at external boundaries, zero unused variables or parameters.
- **Zero Comments Policy**: DO NOT write any comments (`//`, `/* */`, JSDoc, HTML/JSX comments) anywhere in `.ts`, `.tsx`, `.css`, or `.json` files. Code must be self-documenting through clear naming and small functions.
- **No Duplicated Logic**: Shared formatting, API helpers, and transaction sign/label logic must live in `src/utils/` and `src/services/`.
- **Centralized Error Handling**:
  - Backend routes wrap async controllers with `asyncHandler` and forward `AppError` / `ZodError` to `errorHandler`.
  - Frontend and mobile clients extract server validation errors through `extractApiErrorMessage`.

## 3. Accounting Integrity Rules
- Every transaction mutation (`create`, `update`, `delete`) must keep `Account.balance` and `Person.netBalance` exact:
  - `Person.netBalance > 0`: Receivable (they owe the user).
  - `Person.netBalance < 0`: Payable (user owes them).
- Editing or deleting a transaction must roll back old balance effects before applying updated effects or removing records.
- `split_bill` creates a parent `split_bill` transaction (debiting `accountId`) and child `baki_give` entries linked via `parentTxId` (updating each person's `netBalance` without double-debiting `accountId`).
- `debt_offset` and `bad_debt` adjust `Person.netBalance` without altering cash `Account.balance`.

## 4. Environment & Deployment Rules
- Never hardcode production secrets or production URLs as non-overridable constants in source files.
- Keep `backend/src/config/db.ts` serverless-safe with connection caching for Vercel.
- Always test `/api/v1/health` after deploying backend changes and run `npx tsc --noEmit` in every modified workspace package before finishing.

