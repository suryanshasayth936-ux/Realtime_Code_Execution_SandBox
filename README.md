# CodeSync Arena — Real-Time Collaborative Coding & DSA Sandbox

A full-stack, low-latency, real-time collaborative coding and Data Structures & Algorithms (DSA) interview sandbox built with **Next.js 14 (App Router)**, **Yjs CRDTs**, **Monaco Editor**, **Excalidraw**, **Prisma**, and a pluggable **Sandboxed Code Execution Engine** (Judge0 CE / Piston / isolated Docker containers).

## Architecture Overview

```text
├── apps/
│   ├── web/            # Next.js 14 App Router UI, NextAuth, Resizable 3-Pane IDE, Excalidraw, DSA Visualizer
│   └── server/         # Node.js + Express + ws (Yjs CRDT sync, WebRTC signaling, Code Execution, Rate Limiting)
├── packages/
│   ├── db/             # Prisma ORM schema, SQLite (dev) / PostgreSQL (prod) & 10 seeded classic DSA problems
│   └── shared/         # Shared TypeScript types & 6-language templates (Python, C++20, Java 17, JS, TS, Go)
└── docker-compose.yml  # PostgreSQL 16 + Redis 7 services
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

## Swapping Code Execution Providers

All code execution is isolated behind `CodeExecutionProvider` (`apps/server/src/execution/types.ts`):

- **Default (`EXECUTION_PROVIDER=judge0`):** Uses Judge0 CE (`https://ce.judge0.com`) with 5s CPU limit, 256MB RAM cap, and network disabled.
- **Self-Hosted Piston (`EXECUTION_PROVIDER=piston`):** Set `PISTON_API_URL` to your self-hosted Piston endpoint.
- **Local Docker Sandbox (`EXECUTION_PROVIDER=docker`):** Runs untrusted code in ephemeral containers with `--network=none --memory=256m --cpus=0.5 --pids-limit=32 --read-only` and a 5s wall-clock kill timer.

## Production Database & Redis

- Start Postgres + Redis: `docker compose up -d`
- Switch `packages/db/prisma/schema.prisma` to `packages/db/prisma/schema.postgres.prisma` and set `DATABASE_URL` and `REDIS_URL` in `.env`.
- Sliding-window rate limiting (10 executions/min/room) automatically uses Redis sorted sets when `REDIS_URL` is reachable, falling back to an in-memory sliding window in zero-dependency local dev.

## Verification

```bash
npm run build
npm test
```
