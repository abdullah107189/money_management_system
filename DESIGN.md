# DESIGN.md — Mobile-First UI & Design System

## 1. Visual Philosophy
A crisp, high-trust personal fintech aesthetic: clean white cards over `#F8FAFC` slate canvas, bold tabular numerals (`tabular-nums`), unmistakable semantic colors for money movement, and a bottom-tab smartphone frame shared across Web (`/frontend`) and Mobile (`/mobile`).

---

## 2. Mobile-First Phone Shell & Navigation
- **Viewport Framing (`/frontend`)**:
  - `< 640px`: Full-bleed `100%` width and `100dvh` height with sticky fixed bottom tab bar.
  - `>= 640px`: Centered smartphone container (`max-w-[430px]`, rounded `32px` bezel, subtle shadow) with internal scrolling.
- **Bottom Tab Bar (5 Tabs)**:
  1. **Dashboard** (`/`, `(tabs)/index`): Net Worth dark hero card, UTC+6 Month Switcher, Wallets carousel with %, Income/Expense cards, Cashflow Split donut, `They Owe Me / I Owe` strip, interactive **Category Breakdown** (`Expenses | Income` tabs + clickable rows opening **Category Trend**), Other Activity, Recent 5.
  2. **Ledger** (`/transactions`, `(tabs)/transactions`): Search bar, `Week | Month (< Nov 2026 >) | All`, horizontal filter chips (`Type`, `Account`, `Category`), 3-column summary strip (`Income | Expense | Total` or `Money In | Money Out | Wallet Net`), and **`Daily | List`** toggle with per-day grouped cards (`Day`, `Weekday`, `Income/Expense/Loan` subtotals).
  3. **Add** (`/add`, `(tabs)/add`): Elevated center `#2563EB` circular FAB (`+`).
  4. **People** (`/people`, `(tabs)/people`): `All | Owe Me | I Owe` segments, contact disambiguation (`name (phone/note)`), person ledger, one-tap Settle, and Debt Offset.
  5. **Manage** (`/accounts`, `(tabs)/accounts`): Wallets (Create, Edit, Adjust Balance, Delete), Categories (`Expense | Income`), CSV/JSON Data Export, Backend API URL Switcher, Logout.

---

## 3. Color Tokens
| Role | Hex | Usage |
| --- | --- | --- |
| Primary | `#2563EB` (`hover #1E40AF`, tint `#EFF6FF`) | Active tabs, primary CTAs, selected pills |
| Dark Hero | `#0F172A` | Total Wallet Balance card |
| Canvas / Card | `#F8FAFC` / `#FFFFFF` (`border #E2E8F0`) | Page background & card surfaces |
| Muted Pill | `#F1F5F9` | Inputs, neutral chips, filter strips |
| Income / Receivable (`+`) | `#10B981` (`tint #ECFDF5`) | Inflows, savings, owed to user |
| Expense / Payable (`-`) | `#EF4444` (`tint #FEF2F2`) | Outflows, costs, user owes |
| Info / Transfer | `#0EA5E9` (`tint #F0F9FF`) | Wallet-to-wallet transfers |
| Warning / Loan Out | `#F59E0B` (`tint #FFFBEB`) | Non-expense loan tags & alerts |

---

## 4. Key Screen UX Flows

### A. Progressive New Entry (`/add`)
1. **Top Mode Switcher**: `Expense` | `Income` | `Transfer` | `Loan / Baki` | `More`.
2. **Step-by-Step Reveal**:
   - Step 1: **Amount** input with quick **Calculator** modal (`+ - × ÷`, applies result back to input).
   - Step 2: **Wallet** chips (`Add / Edit` quick manager button right in header).
   - Step 3: **Category** chips (`Add / Edit` quick manager button right in header).
   - Contextual UI: Transport route (`From -> To`, Ride mode), Food & Bazar notes, Operator/Biller, dynamic Fee/Payment Details (shown for digital wallets).
   - Optional Toggles on Expense: **Track Item Stock / Qty** (unit cost + optional immediate partial move) OR **Split Bill with People**.

### B. Category Trend Drill-Down (`CategoryTrendDialog` / `CategoryTrendModal`)
- Triggered by clicking any row in Dashboard **Category Breakdown**.
- Shows Month Switcher, Category Total, interactive **6-Month SVG Trend Line Chart**, day-grouped category transactions, and **Manage in Ledger** deep link (`/transactions?categoryId=...&month=...`).

### C. Move / Lend Inside Ledger Detail (`ExpenseAllocateSection`)
- Opens inside any Expense transaction detail modal.
- Supports **Move to Category** (e.g. `Fruits` -> `Meal`) or **Lend to Friend** (`lend` from same wallet, optional `itemQty` auto-pricing).
- Partial moves update the source entry amount/qty cleanly; full (`100%`) moves replace the source entry cleanly.
