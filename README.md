# Money Management — Personal Ledger, Bulk Stock & Baki Tracker

Full-stack Personal Accounting & Informal Debt (Baki) ledger tailored for multi-wallet BDT (`৳`) tracking, step-by-step transaction entry, bulk item splitting/lending, interactive category trend charts, and `UTC+6` monthly analytics.

---

## Workspace Packages

| Package | Stack | Local Port / Target |
| --- | --- | --- |
| `/backend` | Express, TypeScript, Mongoose 8, Zod, JWT | `http://localhost:5000/api/v1` · Vercel Serverless |
| `/frontend` | Next.js 16 (App Router), Tailwind CSS, shadcn/ui | `http://localhost:3000` (430px Phone Shell) · Vercel |
| `/mobile` | Expo SDK 58+, Expo Router, React Native, `StyleSheet` | Expo Go / Android EAS APK |

---

## Quick Start

### 1. Backend
```powershell
Set-Location backend
npm.cmd install
npm.cmd test
npm.cmd run dev
```

### 2. Frontend (Web)
```powershell
Set-Location frontend
npm.cmd install
npx.cmd tsc --noEmit
npm.cmd run build
npm.cmd run dev
```

### 3. Mobile (Expo)
```powershell
Set-Location mobile
npm.cmd install
npx.cmd tsc --noEmit
npx.cmd expo start --clear
```

---

## Complete Documentation Map

### Core Specs
- [PRD.md](file:///c:/Users/ASUS/Downloads/money%20mangement/PRD.md) — Product vision, user workflows, functional scope
- [DESIGN.md](file:///c:/Users/ASUS/Downloads/money%20mangement/DESIGN.md) — Phone-shell UI system, colors, `/add`, Stats, Daily Ledger
- [ARCHITECTURE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/ARCHITECTURE.md) — Monorepo layers & accounting engine invariants
- [DATABASE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/DATABASE.md) — MongoDB models, indexes, field specs
- [API.md](file:///c:/Users/ASUS/Downloads/money%20mangement/API.md) — Complete REST endpoint reference
- [AGENTS.md](file:///c:/Users/ASUS/Downloads/money%20mangement/AGENTS.md) — AI Agent operating rules & DB deletion firewall
- [RULE.md](file:///c:/Users/ASUS/Downloads/money%20mangement/RULE.md) — Engineering & zero-comment policy

### Operational Guides (`/docs`)
- [Project Implementation & Setup](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/PROJECT_IMPLEMENTATION_AND_SETUP.md) — Module breakdown, env vars, LAN dev, Vercel & EAS deployment
- [Feature Development Guide](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/FEATURE_DEVELOPMENT.md) — How to add new workflows safely across Backend, Web, and Mobile
- [Authentication & Security](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/AUTH_AND_SECURITY.md) — JWT tokens, revocation, RBAC, CORS, DB firewall
- [Integrations & MCP](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/INTEGRATIONS_AND_MCP.md) — MongoDB Atlas, Vercel, Expo EAS, and MCP tooling
- [Testing, QA & Debugging](file:///c:/Users/ASUS/Downloads/money%20mangement/docs/TESTING_AND_DEBUGGING.md) — Automated accounting tests, verification commands, common fixes
