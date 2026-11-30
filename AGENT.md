# AGENT.md — AI Coding Agent Guide

## Project Overview
This monorepo is a full-stack Personal Accounting & Baki Management system with three workspace packages sharing one MongoDB-backed REST API:

- `/backend` — Express.js + TypeScript + Mongoose + Zod + JWT REST API (`/api/v1/...`), deployable to Vercel serverless and runnable locally on `0.0.0.0:5000`.
- `/frontend` — Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui mobile-first web application designed to look and behave like a native smartphone app (`430px` phone shell on desktop, edge-to-edge on mobile browsers). Serves as the rapid-iteration reference UI before syncing updates to `/mobile`.
- `/mobile` — React Native (Expo SDK 58) + Expo Router + TypeScript + `StyleSheet` mobile app targeting Android APK builds via EAS Build.

## How Agents Must Work in This Repo
1. **Read the Docs First**: Before making structural changes, check `MASTER_PLAN.md`, `RULE.md`, `DESIGN.md`, and the Live Status Board below.
2. **Always Maintain the Live Status Board in `AGENT.md`**:
   - Every time a feature, business rule, bugfix, or phase is **confirmed**, **completed**, or **left pending**, agents MUST update the **Live Progress & Status Board** section at the bottom of `AGENT.md`.
   - Never start implementing unconfirmed accounting/business-rule changes before confirming the exact behavior with the user and recording it in `MASTER_PLAN.md` + `AGENT.md`.
3. **Backend-First Source of Truth**: All accounting math (account balances, transfer fees, person `netBalance`, `split_bill` child entries, balance rollbacks on edit/delete, recurring schedules) lives in `/backend/src/services/accounting.engine.ts` and `transaction.service.ts`. Never duplicate balance math on the client; always send mutations to `/api/v1/...` and refresh state from API responses.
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
- [x] `/mobile` Phases 2–3: Expo Router app, Auth, Dashboard, 5-tab Add UX, Ledger, People, Manage/Export, EAS APK config (`eas.json`)
- [x] `/frontend` Phase 4: Next.js + Tailwind + shadcn/ui mobile-first phone-shell web app + `vercel.json`
- [x] Project docs created: `AGENT.md`, `RULE.md`, `DESIGN.md`, `MASTER_PLAN.md`

### Accounting & System Rule Audit (Step-by-Step User Confirmation)
- [x] **Topic 1: Accounts / Wallets** — *Confirmed*:
  - Strict real-life balance check ("income first, then spend"): `cash`, `bank`, `mobile_banking`, `savings` cannot drop below `0` (`400 Insufficient balance` error; `credit_card` allowed negative for credit spending).
  - Remove `Archive` feature/UI clutter for Play Store simplicity; accounts with existing transactions cannot be deleted (`400` error).
  - Default currency is `BDT` (block mismatched-currency transfer).
- [ ] **Topic 2: Basic Cashflow & Fees** (`expense`, `income`, `recharge`, `subscription`, `fee`, `transfer` exact `+`/`-` & fee rules) — *In Review*
- [ ] **Topic 3: People, Loans & Baki** (`lend`, `borrow`, `baki_give`, `baki_take`, `repayment_in`, `repayment_out` sign rules & over-repayment checks)
- [ ] **Topic 4: Split Bills** (`split_bill` parent & child `baki_give` linkage, edit/delete rules)
- [ ] **Topic 5: Special Operations** (`refund`, `deposit`, `debt_offset`, `bad_debt`, `balance_adjustment`)
- [ ] **Topic 6: Edit/Delete Rollback & Recurring Engine** (timezone, recurring fields, edit restrictions)
- [ ] **Topic 7: Analytics & Dashboard Totals** (Net Worth, Monthly Income/Expense, Refund/Bad Debt inclusion)

### Pending After Rule Confirmation
- [ ] Save all confirmed rules into `MASTER_PLAN.md` as new implementation phases
- [ ] Apply confirmed strict rules & fixes to `/backend`
- [ ] Sync `/frontend` with updated `/backend` rules and UI improvements
- [ ] Sync `/mobile` once `/frontend` is finalized
