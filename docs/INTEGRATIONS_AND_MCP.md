# MCP Connections & External Integrations

## 1. Core External Integrations

### A. MongoDB Atlas (`/backend`)
- Driver: `mongoose` `^8.9.5` connected via `MONGO_URI`.
- Serverless connection caching implemented in `backend/src/app/config/db.ts` (`cached.conn` / `cached.promise`) so Vercel warm invocations reuse existing pools without exhausting Atlas connection limits.
- Arithmetic balance updates use MongoDB aggregation update pipelines (`[{ $set: { balance: { $round: [{ $add: ['$balance', delta] }, 2] } } }]`), requiring MongoDB `4.2+` (fully supported on MongoDB Atlas).

### B. Vercel Hosting (`/backend` & `/frontend`)
- **Backend**: Express app wrapped for serverless via `backend/vercel.json`. Production deploys via `vercel.cmd --prod`.
- **Frontend**: Next.js 16 Turbopack App Router deployed separately on Vercel with `NEXT_PUBLIC_API_URL` pointing to the backend deployment's `/api/v1` base URL.

### C. Expo & EAS Build (`/mobile`)
- Built for Android APK distribution using `mobile/eas.json` and `app.json`.
- Uses `EXPO_PUBLIC_API_URL` and runtime API switcher persisted in `@react-native-async-storage/async-storage`.

### D. In-App Export Utility
- Web (`frontend/src/utils/exportData.ts`) & Mobile (`mobile/src/utils/exportData.ts`) generate CSV/JSON ledger backups directly on the client from fetched transactions.

---

## 2. Recommended MCP Connections for AI Agents
When an AI coding environment connects MCP servers for this workspace, prefer the following clean workflows:

1. **GitHub / Git MCP**:
   - Inspect commit diffs and PR checks across `/backend`, `/frontend`, and `/mobile` atomically; never push directly to production without passing typecheck + build + accounting tests.
2. **Vercel / Deployment Logs MCP**:
   - Inspect build errors, missing `NEXT_PUBLIC_API_URL` / `MONGO_URI` / `CORS_ORIGIN` env vars, and serverless `500` stack traces.
3. **Browser / Chrome DevTools MCP**:
   - Verify live mobile-shell responsiveness (`430x900`), inspect network `/api/v1/transactions` & `/analytics/summary` payloads, and check for console hydration errors.
4. **Docs / Context7 MCP**:
   - Look up current Next.js 16 (`Cache Components` / Turbopack prerender rules), Expo SDK 58 Router, Tailwind v4, or Mongoose 8 APIs before modifying framework code.
5. **MongoDB MCP (READ-ONLY FIRST)**:
   - Use strictly for **read-only inspection** (`find`, `aggregate`, verifying index usage and balance sums). Never run mutating/deleting queries without fulfilling the 3-Turn Database Deletion Firewall in [AGENTS.md](file:///c:/Users/ASUS/Downloads/money%20mangement/AGENTS.md).
