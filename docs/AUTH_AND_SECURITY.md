# Authentication & Security Architecture

## 1. JWT Token Lifecycle
- **Access Token**: Signed with `envVars.jwt_secret` (`JWT_EXPIRES`, default `1d`). Accepted via:
  1. `Authorization: Bearer <token>` header
  2. `accessToken` HTTP-only cookie (`cookie-parser`)
- **Refresh Token**: Signed with `envVars.jwt_refresh_secret` (`JWT_REFRESH_EXPIRES`, default `30d`), issued alongside access token on `login` and `register`.
- **Automatic Client Refresh**: Both `frontend/src/config/api.ts` and `mobile/src/config/api.ts` intercept `401 Unauthorized` responses, call `POST /auth/refresh-token`, store rotated tokens (`localStorage` / `AsyncStorage`), and retry queued requests seamlessly.
- **Session Revocation (`tokenVersion`)**: Every JWT embeds `tokenVersion`. Calling `POST /auth/logout-all` increments `user.tokenVersion` in MongoDB, immediately invalidating all previously issued tokens across all devices.

---

## 2. Authorization & Validation Controls
- **Middleware (`checkAuth`)**: Verifies JWT signature, loads the user, confirms `tokenVersion` match, checks active role (`ROLE.user`, `ROLE.admin`), and rejects unauthorized access with `401` / `403`.
- **Per-User Data Isolation**: Every DB query in `account`, `category`, `person`, `transaction`, and `analytics` filters explicitly by `userId: req.user.userId` — preventing IDOR access across users.
- **Strict Zod Boundary Validation (`validateRequest`)**: Every route validates `params` (`idParamSchema` checking 24-hex ObjectId), `query`, and `body` before entering controllers.
- **Password Hashing**: `bcryptjs` with configurable `BCRYPT_SALT_ROUND` (`6..14`, default `10`). Password fields are stripped from JSON responses.

---

## 3. CORS & Environment Hygiene
- `backend/src/app.ts` reads `CORS_ORIGIN` (comma-separated allowed origins or `*` for dev).
- Never commit `.env`, `.env.local`, `JWT_SECRET`, or `MONGO_URI` credentials into Git or docs.

---

## 4. Database Safety Policy (AI Agent Deletion Firewall)
- Destructive MongoDB scripts (`deleteOne`, `deleteMany`, `drop`) are strictly locked behind **3 separate user turn confirmations** (`1/3`, `2/3`, `3/3`) with high-visibility warning banners and pre-deletion JSON export offers (see [AGENTS.md](file:///c:/Users/ASUS/Downloads/money%20mangement/AGENTS.md)).
- UI delete actions (accounts, categories, transactions, people) always require explicit confirmation dialogs and enforce balance rollback / reference checks server-side.
