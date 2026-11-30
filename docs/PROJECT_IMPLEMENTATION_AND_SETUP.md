# Project Implementation & Setup Guide

## 1. Project Implementation Modules

### Backend (`/backend/src/app`)
- `modules/auth`: Registration, login, HTTP-only cookie + JSON token issuance, refresh-token rotation, `logout-all` via `tokenVersion` bump.
- `modules/user`: `GET /user/me` profile lookup and strict ObjectId/Zod validators (`idParamSchema`, `objectIdSchema`).
- `modules/account`: Wallet creation (`cash`, `bank`, `mobile_banking`, `credit_card`, `savings`), case-insensitive name uniqueness, balance adjustments (`balance_adjustment` entry), delete guard when referenced.
- `modules/category`: `income` & `expense` categories, `(userId, type, name)` uniqueness, delete support.
- `modules/person`: Contact profiles (`name`, unique `phone`, disambiguating `note`), `netBalance` ledger (`getPersonLedger`), settlement (`settlePerson`), mutual & single debt offset (`offsetPersonDebt`).
- `modules/transaction`:
  - `accounting.engine.ts`: Effect computation, 2-decimal `roundCurrency`, `assertProjectedWalletBalances`, atomic MongoDB `$round` updates.
  - `transaction.service.ts`: CRUD with full rollback on edit/delete, server-side filtered `summary`, `split_bill` child creation, and `allocateFromExpense` (in-place move/lend reduction/replacement).
- `modules/analytics`: `UTC+6` monthly report (`/summary`) and 6-month category drill-down (`/category-trend`).

### Frontend (`/frontend/src`) & Mobile (`/mobile`)
- `app/` (Web App Router pages & Expo Router tabs):
  - Dashboard (`/`, `(tabs)/index`): Hero Net Worth, Wallets, Cashflow Split, Interactive Category Breakdown (`Expenses | Income`) + Trend modal, Recent 5.
  - Ledger (`/transactions`, `(tabs)/transactions`): Search, `Week | Month | All`, Type/Account/Category chips, Summary bar, Daily grouped / flat List views, Edit/Delete/Move modal.
  - New Entry (`/add`, `(tabs)/add`): 5-mode entry + step-by-step progressive inputs + Calculator + Quick Account/Category/Person modals + Bulk Qty tracking.
  - People (`/people`, `(tabs)/people`): Receivables/Payables, Person Ledger, Settle, Debt Offset.
  - Manage (`/accounts`, `(tabs)/accounts`): Wallets, Categories, Balance Adjust, Export CSV/JSON, API URL switcher.

---

## 2. Environment Setup

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority
JWT_SECRET=<strong_random_secret>
JWT_REFRESH_SECRET=<strong_refresh_secret>
JWT_EXPIRES=1d
JWT_REFRESH_EXPIRES=30d
BCRYPT_SALT_ROUND=10
BASE_URL=http://localhost:5000
CORS_ORIGIN=http://localhost:3000,http://192.168.x.x:3000
```

### Frontend (`frontend/.env.local` or Vercel Env)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```
*(In-app API override is available under `Manage -> Settings` in the UI using `localStorage`.)*

### Mobile (`mobile/.env`)
```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:5000/api/v1
```
*(Android physical devices cannot reach `localhost` on your PC; use LAN IP or Vercel URL.)*

---

## 3. Local LAN & Production Deployment

### Testing on Phone Over Wi-Fi (Local Dev)
1. Start Backend bound to all interfaces (`src/server.ts` listens on `0.0.0.0:5000`).
2. Start Next.js with host binding: `npx.cmd next dev -H 0.0.0.0 -p 3000` (check `frontend/next.config.ts` `allowedDevOrigins` if needed).
3. Ensure Windows Firewall allows inbound TCP on ports `3000` and `5000` on Private networks.

### Production Deployment (Vercel + Expo EAS)
- **Backend**: From `backend/`, deploy with `vercel.cmd --prod` (configured via `backend/vercel.json`). Verify `GET <prod>/api/v1/health` returns `200 OK`.
- **Frontend**: Set `NEXT_PUBLIC_API_URL` in Vercel to the production backend URL, then run `vercel.cmd --prod` from `frontend/`.
- **Mobile APK**: Configure `mobile/eas.json` and run `eas build --platform android --profile preview`.
