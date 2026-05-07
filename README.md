# AI for Jobs

This repo contains a monorepo MVP for an "AI for Jobs" SaaS (marketing site + dashboard + NestJS API).

- `frontend/`: Next.js web app (marketing + dashboard)
- `backend/`: NestJS API (auth, Stripe, AI assistant, templates/workflows)
- `shared/`: shared TypeScript types (optional)

## Quickstart (local dev)

### 1) Start Postgres (recommended: Docker)
If you have Docker, you can run:

- `docker compose up -d db`

This uses `docker-compose.yml` and exposes Postgres on `localhost:5432`.

### 2) Configure environment variables

- Backend: copy `backend/.env.example` → `backend/.env`
- Frontend: copy `frontend/.env.example` → `frontend/.env.local`

### 3) Install dependencies (npm workspaces)

- `npm install`

### 4) Create database tables

- `npm --workspace backend run prisma:migrate:dev`

### 5) Run the apps

- `npm run dev:backend` (API on `http://localhost:3001`)
- `npm run dev:frontend` (web on `http://localhost:3000`)

### 6) Login

Open `http://localhost:3000/login`, enter any email, and you’ll be redirected to `/dashboard`.

## Notes
- **Demo login**: `POST /auth/login` creates a user (if needed), sets the `access_token` cookie, and provisions a trial subscription so the dashboard works in local dev.
- **AI mock mode**: if `OPENAI_API_KEY` is missing, the backend returns a mock JSON response so you can test the UI without calling a real model. You can also force it with `AI_MOCK_MODE=true`.

