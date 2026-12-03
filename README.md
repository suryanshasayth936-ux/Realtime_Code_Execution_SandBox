# CodeSync Arena — Real-Time Collaborative Coding & DSA Sandbox

A full-stack, low-latency, real-time collaborative coding and Data Structures & Algorithms (DSA) interview sandbox built with **Next.js 14 (App Router)**, **Yjs CRDTs**, **Monaco Editor**, **Excalidraw**, **Prisma**, and a pluggable **Sandboxed Code Execution Engine** (Judge0 CE / Piston / isolated Docker containers).

## Architecture Overview

```text
├── apps/
│   ├── web/            # Next.js 14 App Router UI, NextAuth, Resizable 3-Pane IDE, Excalidraw, DSA Visualizer
│   └── server/         # Node.js + Express + ws (Yjs CRDT sync, WebRTC signaling, Code Execution, Rate Limiting)
├── packages/
│   ├── db/             # Prisma ORM schema (auto SQLite dev / PostgreSQL prod) & 10 seeded classic DSA problems
│   └── shared/         # Shared TypeScript types & 6-language templates (Python, C++20, Java 17, JS, TS, Go)
├── render.yaml         # Render Blueprint (Node backend + PostgreSQL + Redis)
└── docker-compose.yml  # Local PostgreSQL 16 + Redis 7 services
```

## Quick Start (Local Development)

1. **Install dependencies & configure environment:**
   ```bash
   npm install
   cp .env.example .env
   cp .env.example packages/db/.env
   ```

2. **Initialize database & seed the 10 classic DSA problems:**
   ```bash
   npm run build --workspace=@codesync/shared
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

3. **Run both the Next.js frontend (`:3000`) and WebSocket/Execution backend (`:4000`):**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   Visit `http://localhost:3000` and click **Create Instant Room** (no login required), then open the generated `/room/[roomId]` URL in a second tab to test live CRDT cursors, chat, and whiteboard sync.

## Deploying to Production (Render + Vercel)

Recommended split deployment:
- **Backend + PostgreSQL + Redis on Render** (long-lived WebSocket `wss://` server via [render.yaml](render.yaml))
- **Frontend (`apps/web`) on Vercel** (Next.js App Router via [apps/web/vercel.json](apps/web/vercel.json))

### 1. Deploy Backend on Render
1. In Render Dashboard, select **New + -> Blueprint** and connect this GitHub repo (`render.yaml` provisions `codesync-server`, `codesync-db`, and `codesync-redis`).
2. Prisma automatically switches to PostgreSQL whenever `DATABASE_URL` starts with `postgres://` or `postgresql://` (`packages/db/scripts/prepare-schema.mjs`).
3. Once Vercel is deployed, set `CORS_ORIGIN` on `codesync-server` to your Vercel URL (e.g. `https://your-app.vercel.app`).

### 2. Deploy Frontend on Vercel
1. Import the GitHub repository in Vercel and set **Root Directory** to `apps/web`.
2. Add Environment Variables on Vercel:
   - `DATABASE_URL`: External PostgreSQL connection string from Render `codesync-db`
   - `NEXT_PUBLIC_API_URL`: `https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_WS_URL`: `wss://<your-render-service>.onrender.com`
   - `INTERNAL_SERVER_URL`: `https://<your-render-service>.onrender.com`
   - `NEXTAUTH_URL`: `https://<your-vercel-app>.vercel.app`
   - `NEXTAUTH_SECRET`: random 32+ character secret (`openssl rand -base64 32`)
   - Optional OAuth: `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (or `ENABLE_DEMO_LOGIN=true`)

## Swapping Code Execution Providers

All code execution is isolated behind `CodeExecutionProvider` (`apps/server/src/execution/types.ts`):

- **Default (`EXECUTION_PROVIDER=judge0`):** Uses Judge0 CE (`https://ce.judge0.com`) with 5s CPU limit, 256MB RAM cap, and network disabled.
- **Self-Hosted Piston (`EXECUTION_PROVIDER=piston`):** Set `PISTON_API_URL` to your self-hosted Piston endpoint.
- **Local Docker Sandbox (`EXECUTION_PROVIDER=docker`):** Runs untrusted code in ephemeral containers with `--network=none --memory=256m --cpus=0.5 --pids-limit=32 --read-only` and a 5s wall-clock kill timer.

## Verification

```bash
npm run build
npm test
```
