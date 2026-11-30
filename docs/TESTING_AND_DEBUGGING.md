# Testing, QA & Debugging Guide

## 1. Automated Verification Suite

Always run **every applicable check** after code edits:

```powershell
# 1. Backend Typecheck, Build & Accounting Math Suite (10 assertions)
Set-Location backend
npm.cmd run typecheck
npm.cmd test

# 2. Web Typecheck & Next.js 16 Production Build
Set-Location ..\frontend
npx.cmd tsc --noEmit
npm.cmd run build

# 3. Mobile TypeScript Check
Set-Location ..\mobile
npx.cmd tsc --noEmit

# 4. Zero-Comment Policy Check (must return exit 0 with empty output)
Set-Location ..
Get-ChildItem -Path backend\src, frontend\src, mobile\src, mobile\app -Recurse -Include *.ts, *.tsx | Select-String -Pattern '(//|/\*)' | Where-Object { $_.Line -notmatch 'https?://' }
```

### What `backend/src/scripts/testAccountingMath.ts` Verifies
- Expense + fee debit (`-(amount + feeAmount)`)
- Income + fee credit (`+(amount - feeAmount)`)
- Transfer dual-wallet deltas (`-amount - fee` / `+amount`)
- Cash-backed `lend` vs verbal `baki_give` (`accountDelta = 0`, `personDelta = +amount`) & `repayment_in`
- IEEE-754 floating-point drift elimination (`0.1 + 0.2` rounds cleanly to `-0.3`)
- Edit/Delete rollback neutrality (`accumulateAccountDeltas` `-1` + `1` === `0`)
- Bulk item 15-piece (`৳155`) -> `10 pcs (103.33)` + `2 pcs (20.67)` + `3 pcs (31.00)` exact reconciliation (`=== 155.00`)
- `expense_allocation` zero-wallet delta

---

## 2. Manual End-to-End QA Checklist
1. **Bulk Purchase -> Partial Move -> Later Loan**:
   - Create `৳155` Expense under `Bazar` with `15 pcs` Eggs -> confirm Wallet drops `-৳155`.
   - Move `10 pcs` (`৳103.33`) to `Meal` -> confirm `Bazar` row shrinks to `৳51.67 (5 pcs)` and `Meal` shows `৳103.33 (10 pcs)` with `0` wallet change.
   - Lend `2 pcs` (`৳20.67`) to a Friend -> confirm `Bazar` shrinks to `৳31.00 (3 pcs)`, `lend` row appears for Friend, and Friend `netBalance` increases by `+৳20.67`.
2. **Dashboard vs Ledger Parity**:
   - With `All Accounts` selected in a Month, Ledger **Income**, **Expense**, and **Total** match Dashboard **Income**, **Expense**, and **Net Savings**.
   - With a specific Wallet selected in Ledger, Summary Bar switches to **Money In / Money Out / Wallet Net** and Daily Headers sum all wallet inflows/outflows (including Loans & Transfers).
3. **Category Drill-Down**:
   - Tap any category row on Dashboard **Category Breakdown** (`Expenses | Income`) -> verify 6-month SVG line chart & daily transactions render cleanly for `UTC+6` month.

---

## 3. Common Debugging Playbook

| Symptom | Root Cause | Fix |
| --- | --- | --- |
| `Route "/": Next.js encountered unstable value Date.now()` during `next build` | Next.js 16 Cache Components forbid unseeded `Date.now()` / `new Date()` in initial Client Component render | Initialize date-dependent state to `''` and compute `getInitialMonthUtcPlus6()` inside `useEffect`; guard hooks until set |
| Dashboard Total != Donut Ring % proportions | Top-6 slice truncation excluded categories `7+` from donut denominator | `buildDonutSlices` aggregates `[6..]` into an `Others` slice |
| Floating-point `.9999999` or false `Insufficient balance` error | Raw float addition in `$inc` | All deltas normalized via `roundCurrency` + MongoDB `$round(..., 2)` pipeline updates |
| `ECONNREFUSED` or `Network Error` on phone browser / Expo | Phone hitting `localhost` or blocked by Windows Firewall / missing `CORS_ORIGIN` | Use LAN IP (`192.168.x.x`) or Vercel URL, start `next dev -H 0.0.0.0`, add origin to `CORS_ORIGIN` & `allowedDevOrigins` |
| `401` infinite loop or kicked out on deploy | Mismatched `JWT_SECRET` / `JWT_REFRESH_SECRET` or incremented `tokenVersion` | Ensure backend env vars match across deploys and re-login |
