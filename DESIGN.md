# DESIGN.md — Mobile-First UI & Design System

## 1. Visual Philosophy
A clean, high-trust personal fintech aesthetic inspired by modern mobile wallet & accounting apps: crisp white cards on cool slate backgrounds, bold tabular-numeral balances, unmistakable semantic colors for cashflow direction, and thumb-friendly bottom navigation.

## 2. Mobile-First Phone Shell (Web `/frontend`)
- **Viewport Framing**:
  - On mobile screens (`< 640px`), the app fills `100%` width and `100dvh` height edge-to-edge.
  - On tablet/desktop screens (`>= 640px`), the app renders inside a centered smartphone shell (`max-w-[430px]`, subtle slate ambient backdrop, rounded device border, `min-h-[100dvh]` or tall phone frame) so the experience is 100% identical to the native mobile app.
- **Bottom Tab Bar (`5` Tabs)**:
  1. `Dashboard` (`/`) — Overview, Net Worth, Accounts, Monthly Summary, Recent 5.
  2. `Ledger` (`/transactions`) — Searchable & filterable transaction history + Edit/Delete.
  3. `Add` (`/add`) — Elevated circular primary `#2563EB` center FAB button (`+`) with negative top offset.
  4. `People` (`/people`) — Receivables/Payables, person ledgers, settlements, debt offsets.
  5. `Manage` (`/accounts`) — Accounts, Categories, Recurring Plans, CSV/JSON Export, API Settings.

## 3. Color Palette
- **Primary**: `#2563EB` (Royal Blue), hover/active `#1E40AF`, soft tint `#EFF6FF`.
- **Dark Hero Card**: `#0F172A` (Slate 900) for the Total Net Worth card with `#FFFFFF` primary balance and `#94A3B8` muted captions.
- **Canvas & Surfaces**:
  - Screen background: `#F8FAFC`
  - Card surface: `#FFFFFF` with `1px solid #E2E8F0` border
  - Input / muted pill surface: `#F1F5F9`
- **Text Hierarchy**:
  - Primary: `#0F172A`
  - Secondary: `#475569`
  - Muted: `#94A3B8`
- **Semantic Cashflow Colors**:
  - Income / Receivable (`+`): `#10B981` on `#ECFDF5`
  - Expense / Payable (`-`): `#EF4444` on `#FEF2F2`
  - Transfer / Info: `#0EA5E9` on `#F0F9FF`
  - Warning / Paused: `#F59E0B` on `#FFFBEB`

## 4. Typography & Layout Standards
- Clean sans-serif (`Inter` / system UI) with `tabular-nums` on all currency amounts.
- Touch targets minimum `44px` height for all buttons, pills, inputs, and tab items.
- Horizontal scrollable pill chips for quick Account, Category, and Person selection inside forms and filters.
- Bottom-sheet / centered shadcn Dialogs for detail views, quick-add person, settlements, and confirmations.

## 5. Five-Tab Transaction Entry UX (`/add`)
Fast top pill switcher across 5 modes:
1. **Expense**: Big amount input, Account chips, Category chips, Date + Today/Yesterday pills, Note, collapsible switches for Fee, Payment Details (`Expense`/`Recharge`/`Subscription`/`Fee`), Split Bill (multi-person shares + Equal Split), and Save as Recurring Plan.
2. **Income**: Amount, Account, Income Category, Date, Note, Payment Details, Recurring Plan toggle.
3. **Transfer**: Amount, From Account, To Account, Fee toggle, Date, Note, Recurring Plan toggle.
4. **Loan / Baki**: Mode pills (`Lend`, `Give Baki`, `Borrow`, `Take Baki`, `Receive Repay`, `Make Repay`), Person chips + Quick-Add modal, optional wallet link for Baki, Account, Date, Note.
5. **More / Special**: `Refund`, `Security Deposit` (Pay/Return), `Debt Offset` (auto-suggested direction), `Bad Debt`, `Balance Adjustment` (Set Target / Increase / Decrease).

