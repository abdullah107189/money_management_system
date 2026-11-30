# AGENTS.md — AI Coding Agent Operating Manual

> Welcome, AI agent. Read this file and [RULE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/RULE.md) BEFORE modifying code. Also check the matching specs in [PRD.md](file:///c:/Users/ASUS/Downloads/money%20mangement/PRD.md), [ARCHITECTURE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/ARCHITECTURE.md), [DATABASE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/DATABASE.md), [API.md](file:///c:/Users/ASUS/Downloads/money%20mangement/API.md), and the operational guides under `docs/`.

---

## 1. Non-Negotiable Safety & Code Rules

1. **MANDATORY DATABASE DELETION FIREWALL (3 Separate Confirmations)**:
   - NEVER run `deleteOne`, `deleteMany`, `drop`, or any destructive MongoDB script on user/ledger collections without **3 separate explicit confirmations across 3 consecutive turns** (`1/3`, `2/3`, `3/3`) using high-alert warning banners (`🚨⛔【 DB DELETION FIREWALL — CONFIRMATION 1 / 3 】⛔🚨`, `2 / 3`, `☢️🛑【 FINAL DB WIPE LOCK — CONFIRMATION 3 / 3 】🛑☢️`).
   - Always list the exact Database name, Collection names, Email/User, and document counts before proceeding, and offer transfer/migration or JSON export first. Abort immediately if the user declines at any turn.
2. **Zero Code Comments Policy (`RULE.md`)**:
   - Do **NOT** write `//`, `/* */`, JSDoc, or JSX comments in any `.ts`, `.tsx`, `.css`, or `.json` file.
   - Verify with the comment scan before completing any task.
3. **Single Source of Truth for Accounting**:
   - All balance math runs on `/backend` in [accounting.engine.ts](file:///c:/Users/ASUS/Downloads/money%20mangement/backend/src/app/modules/transaction/accounting.engine.ts), [transaction.service.ts](file:///c:/Users/ASUS/Downloads/money%20mangement/backend/src/app/modules/transaction/transaction.service.ts), and [analytics.service.ts](file:///c:/Users/ASUS/Downloads/money%20mangement/backend/src/app/modules/analytics/analytics.service.ts).
   - Never rely purely on client math for authoritative totals; Ledger (`GET /transactions`) returns server-computed `summary`.
4. **Web & Mobile Parity**:
   - Any feature or UX change shipped in `/frontend` must be mirrored symmetrically in `/mobile` (`src/types/api.ts`, `src/services/financeApi.ts`, `src/utils/`, components, and tab screens).
5. **Mandatory Verification After Edits**:
   - `/backend`: `npm test` (runs `tsc` build + 10/10 accounting assertions) & `npm run typecheck`
   - `/frontend`: `npx tsc --noEmit` & `npm run build` (watch for Next.js 16 Cache Components `Date.now()` prerender rules!)
   - `/mobile`: `npx tsc --noEmit`

---

## 2. Documentation Index (Read Before Acting)
| # | Document | Covers |
| --- | --- | --- |
| 1 | [PRD.md](file:///c:/Users/ASUS/Downloads/money%20mangement/PRD.md) | Problem statement, personas, bulk-stock & baki workflows, core requirements |
| 2 | [DESIGN.md](file:///c:/Users/ASUS/Downloads/money%20mangement/DESIGN.md) | 430px Phone Shell, palette, typography, `/add` flow, Stats & Daily Ledger |
| 3 | [ARCHITECTURE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/ARCHITECTURE.md) | Monorepo structure, data flow, rounding/rollback invariants |
| 4 | [DATABASE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/DATABASE.md) | Mongoose schemas, indexes, constraints, `extraMeta` fields |
| 5 | [API.md](file:///c:/Users/ASUS/Downloads/money%20mangement/API.md) | REST endpoints, query params, payloads, response shapes |
| 6 | [AGENTS.md](file:///c:/Users/ASUS/Downloads/money%20mangement/AGENTS.md) | AI agent rules, deletion firewall, parity & verification checklist |
| 7 | [README.md](file:///c:/Users/ASUS/Downloads/money%20mangement/README.md) | Quickstart & full workspace map |
| 8 & 9 | [docs/PROJECT_IMPLEMENTATION_AND_SETUP.md](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/PROJECT_IMPLEMENTATION_AND_SETUP.md) | Implementation status & local/LAN/Vercel/Expo environment setup |
| 10 | [docs/FEATURE_DEVELOPMENT.md](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/FEATURE_DEVELOPMENT.md) | Step-by-step recipe for adding new transaction types & UI features |
| 11 | [docs/AUTH_AND_SECURITY.md](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/AUTH_AND_SECURITY.md) | JWT access/refresh rotation, `tokenVersion`, RBAC, validation & CORS |
| 12 & 13 | [docs/INTEGRATIONS_AND_MCP.md](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/INTEGRATIONS_AND_MCP.md) | MongoDB Atlas, Vercel, Expo EAS & MCP server usage guide |
| 14 & 15 | [docs/TESTING_AND_DEBUGGING.md](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/TESTING_AND_DEBUGGING.md) | Accounting test suite, QA checklist, debugging runbook |

---

## 3. Current Implemented Capabilities Checklist
- [x] Auth (`register`, `login`, `refresh-token`, `logout`, `logout-all`, `tokenVersion`)
- [x] Wallets & Categories CRUD + Quick Add/Edit/Delete inside `/add` (Web & Mobile)
- [x] Progressive Step-by-Step `/add` UX (`Amount + Calculator` -> `Wallet` -> `Category` -> Dynamic Context UI -> Bulk Qty & Split Bill)
- [x] Real Move / Lend Split (`POST /transactions/:id/allocations`) — shrinks/replaces source entry cleanly with `0` wallet balance change
- [x] Ledger with `Daily | List` view, `Category / Account / Type / Month / Search` filters, and server-computed `Income / Expense / Total` & wallet-scoped `Money In / Money Out / Wallet Net`
- [x] Interactive Dashboard **Category Breakdown** (`Expenses | Income` tabs, `"Others"` slice) + **6-Month Category Trend Line Chart & Daily Drill-Down**
- [x] People Receivables/Payables, Settlements, Mutual Debt Offset, CSV/JSON Export
- [x] Floating-point rounding protection (`roundCurrency`, MongoDB `$round(..., 2)`), `UTC+6` date handling, and automated backend accounting test suite (`npm test`)
