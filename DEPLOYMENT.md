# AI for Jobs MVP Deployment Notes

This document describes the minimal env vars and deployment flow for the MVP.

## Repo layout
- `ai-for-jobs/frontend`: Next.js frontend
- `ai-for-jobs/backend`: NestJS backend (auth, Stripe, AI assistant)
- `ai-for-jobs/backend/prisma/`: Prisma schema + a manual SQL migration you can run before Prisma CLI is available

## Required environment variables

### Backend (`ai-for-jobs/backend`)
Set these in your backend hosting environment (or a local `.env` file):
- `DATABASE_URL`: Postgres connection string (required for Prisma).
- `JWT_SECRET`: secret used to sign/verify the `access_token` JWT.
- `OPENAI_API_KEY`: API key for the LLM provider.
- `OPENAI_MODEL`: optional. Default used by code is `gpt-4.1-mini`.

Stripe:
- `STRIPE_SECRET_KEY`: secret key used to create checkout sessions.
- `STRIPE_WEBHOOK_SECRET`: signing secret for webhook signature verification.
- `CHECKOUT_SUCCESS_URL`: where Stripe redirects after checkout.
- `CHECKOUT_CANCEL_URL`: cancel redirect URL.
- `STRIPE_WEBHOOK_TOLERANCE_SECONDS`: optional. Defaults to `300`.

Rate limiting:
- `RATE_LIMIT_RPM`: optional. Default `60` requests/minute per user per endpoint.

### Frontend (`ai-for-jobs/frontend`)
- `NEXT_PUBLIC_API_BASE_URL`: base URL of the backend API (used by `frontend/src/middleware.ts` and `src/lib/api.ts`).
  - Example: `http://localhost:3001` (local dev)

## Local setup (development)
1. Create a Postgres database and set `DATABASE_URL`.
2. Run the manual migration:
   - `backend/prisma/migrations/0001_init/migration.sql`
3. Install dependencies (npm workspaces) and generate Prisma client:
   - `npm install`
   - `npm --workspace backend run build`
4. Start backend and frontend:
   - `npm run dev:backend`
   - `npm run dev:frontend`
5. Configure Stripe:
   - Set your Stripe webhook endpoint to: `POST <BACKEND_BASE_URL>/webhooks/stripe`
   - Ensure Stripe sends `stripe-signature` header.

## Production deployment (generic)
1. Deploy backend (NestJS) with the required env vars.
2. Deploy frontend (Next.js) with `NEXT_PUBLIC_API_BASE_URL` pointing to backend.
3. Deploy/manage Postgres and set `DATABASE_URL`.
4. Configure Stripe webhook to the deployed backend:
   - `POST /webhooks/stripe`
5. Verify:
   - `GET /health` returns `{ "ok": true }`
   - Webhooks create/update subscription records idempotently.

## Notes / limitations for the MVP
- Auth currently relies on `access_token` cookies or `Authorization: Bearer ...` JWTs. Login endpoints can be added later.
- Stripe webhook signature verification is implemented without the Stripe SDK; ensure the raw body middleware is active for `/webhooks/stripe` (it is configured in `backend/src/main.ts`).
- Rate limiting is in-memory (single instance). For multi-instance deployments, replace with Redis-backed limiting.

