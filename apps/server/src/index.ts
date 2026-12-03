import "dotenv/config";
import crypto from "node:crypto";
import http from "node:http";
import path from "node:path";
import dotenv from "dotenv";
import cors from "cors";
import express from "express";
import { WebSocketServer } from "ws";
import { prisma, serializeProblem } from "@codesync/db";
import { LANGUAGES, type ExecutionRequest, type LanguageId } from "@codesync/shared";
import { handleYjsConnection, getActiveRoomCount } from "./yjs-server";
import { handleSignalConnection } from "./signaling";
import { createExecutionProvider, runExecution } from "./execution/runner";
import { SlidingWindowRateLimiter } from "./execution/rate-limiter";

// Load root .env if present
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

const PORT = Number(process.env.PORT || 4000);
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function isOriginAllowed(origin: string | undefined): boolean {
  if (ALLOWED_ORIGINS.length === 0) return true;
  if (!origin) return true;
  return ALLOWED_ORIGINS.includes(origin.replace(/\/+$/, ""));
}

const app = express();
app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

const executionProvider = createExecutionProvider();
const rateLimiter = new SlidingWindowRateLimiter(10, 60_000);

function generateRoomSlug(): string {
  const part = () => crypto.randomBytes(2).toString("hex");
  return `${part()}-${part()}-${part()}`;
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    provider: executionProvider.name,
    activeYjsRooms: getActiveRoomCount(),
    timestamp: Date.now(),
  });
});

app.get("/api/problems", async (req, res) => {
  try {
    // Only include hidden test cases if caller proves Host ownership of a room
    const roomId = req.query.roomId as string | undefined;
    const hostSecret = req.headers["x-host-secret"] as string | undefined;
    let includeHidden = false;
    if (roomId && hostSecret) {
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        select: { hostSecret: true },
      });
      includeHidden = Boolean(room && room.hostSecret === hostSecret);
    }

    const problems = await prisma.problem.findMany({
      include: { testCases: { orderBy: { orderIndex: "asc" } } },
      orderBy: { createdAt: "asc" },
    });
    res.json({
      problems: problems.map((p) => serializeProblem(p, includeHidden)),
    });
  } catch (err) {
    console.error("[api/problems] error:", err);
    res.status(500).json({ error: "Failed to load problems" });
  }
});

app.post("/api/problems", async (req, res) => {
  try {
    const {
      roomId,
      title,
      difficulty = "MEDIUM",
      tags = ["Custom"],
      description,
      constraints = "",
      editorial = "",
      hints = [],
      testCases = [],
      starterCode,
    } = req.body as {
      roomId?: string;
      title?: string;
      difficulty?: string;
      tags?: string[];
      description?: string;
      constraints?: string;
      editorial?: string;
      hints?: string[];
      testCases?: {
        input: string;
        expectedOutput: string;
        isHidden?: boolean;
        explanation?: string;
      }[];
      starterCode?: Partial<Record<LanguageId, string>>;
    };

    if (roomId) {
      const hostSecret = req.headers["x-host-secret"] as string | undefined;
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        select: { hostSecret: true },
      });
      if (!room || !hostSecret || room.hostSecret !== hostSecret) {
        res.status(403).json({ error: "Host authorization required to add custom problems" });
        return;
      }
    }

    if (!title?.trim() || !description?.trim()) {
      res.status(400).json({ error: "title and description are required" });
      return;
    }

    const defaultTemplates: Record<LanguageId, string> = {
      python: starterCode?.python || LANGUAGES.python.defaultTemplate,
      cpp: starterCode?.cpp || LANGUAGES.cpp.defaultTemplate,
      java: starterCode?.java || LANGUAGES.java.defaultTemplate,
      javascript: starterCode?.javascript || LANGUAGES.javascript.defaultTemplate,
      typescript: starterCode?.typescript || LANGUAGES.typescript.defaultTemplate,
      go: starterCode?.go || LANGUAGES.go.defaultTemplate,
    };

    const slug = `custom-${crypto.randomBytes(4).toString("hex")}`;
    const created = await prisma.problem.create({
      data: {
        slug,
        title: title.trim(),
        difficulty: ["EASY", "MEDIUM", "HARD"].includes(difficulty)
          ? difficulty
          : "MEDIUM",
        tagsJson: JSON.stringify(tags),
        description,
        constraints,
        editorial,
        hintsJson: JSON.stringify(hints),
        starterCodeJson: JSON.stringify(defaultTemplates),
        isCustom: true,
        testCases: {
          create: testCases.map((tc, idx) => ({
            input: tc.input ?? "",
            expectedOutput: tc.expectedOutput ?? "",
            isHidden: Boolean(tc.isHidden),
            explanation: tc.explanation ?? null,
            orderIndex: idx,
          })),
        },
      },
      include: { testCases: true },
    });

    res.status(201).json({ problem: serializeProblem(created, true) });
  } catch (err) {
    console.error("[api/problems POST] error:", err);
    res.status(500).json({ error: "Failed to create custom problem" });
  }
});

app.get("/api/users/:userId/rooms", async (req, res) => {
  try {
    const { userId } = req.params;
    const rooms = await prisma.room.findMany({
      where: { hostId: userId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        activeProblem: { select: { title: true, difficulty: true } },
        _count: { select: { submissions: true, snapshots: true } },
      },
    });
    res.json({
      rooms: rooms.map((r) => ({
        id: r.id,
        title: r.title,
        activeLanguage: r.activeLanguage,
        problemTitle: r.activeProblem?.title ?? null,
        problemDifficulty: r.activeProblem?.difficulty ?? null,
        submissionCount: r._count.submissions,
        snapshotCount: r._count.snapshots,
        updatedAt: r.updatedAt,
      })),
    });
  } catch (err) {
    console.error("[api/users/:userId/rooms] error:", err);
    res.status(500).json({ error: "Failed to load room history" });
  }
});

app.post("/api/rooms", async (req, res) => {
  try {
    const { title, problemId, language = "python", hostId } = req.body as {
      title?: string;
      problemId?: string;
      language?: LanguageId;
      hostId?: string;
    };

    const roomId = generateRoomSlug();
    const hostSecret = crypto.randomBytes(16).toString("hex");

    let resolvedProblemId = problemId;
    if (!resolvedProblemId) {
      const first = await prisma.problem.findFirst({
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      resolvedProblemId = first?.id;
    }

    const room = await prisma.room.create({
      data: {
        id: roomId,
        title: title?.trim() || "DSA Live Interview",
        hostId: hostId || null,
        hostSecret,
        activeProblemId: resolvedProblemId || null,
        activeLanguage: language in LANGUAGES ? language : "python",
      },
    });

    res.status(201).json({
      roomId: room.id,
      hostSecret: room.hostSecret,
      activeProblemId: room.activeProblemId,
      activeLanguage: room.activeLanguage,
    });
  } catch (err) {
    console.error("[api/rooms POST] error:", err);
    res.status(500).json({ error: "Failed to create room" });
  }
});

app.get("/api/rooms/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;
    const hostSecret = req.headers["x-host-secret"] as string | undefined;

    let room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        activeProblem: { include: { testCases: { orderBy: { orderIndex: "asc" } } } },
        submissions: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    // Instant room creation if user navigates directly to /room/[roomId]
    if (!room) {
      const firstProblem = await prisma.problem.findFirst({
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      const generatedSecret = crypto.randomBytes(16).toString("hex");
      try {
        room = await prisma.room.create({
          data: {
            id: roomId,
            title: "Instant DSA Room",
            hostSecret: generatedSecret,
            activeProblemId: firstProblem?.id ?? null,
            activeLanguage: "python",
          },
          include: {
            activeProblem: { include: { testCases: { orderBy: { orderIndex: "asc" } } } },
            submissions: { orderBy: { createdAt: "desc" }, take: 20 },
          },
        });
        res.json({
          room: {
            id: room.id,
            title: room.title,
            activeProblemId: room.activeProblemId,
            activeLanguage: room.activeLanguage,
            isLocked: room.isLocked,
            hintsVisible: room.hintsVisible,
            createdAt: room.createdAt,
          },
          isHost: true,
          hostSecret: generatedSecret,
          activeProblem: room.activeProblem
            ? serializeProblem(room.activeProblem, true)
            : null,
          submissions: room.submissions,
        });
        return;
      } catch {
        // Concurrent create race: re-fetch the winning row
        room = await prisma.room.findUnique({
          where: { id: roomId },
          include: {
            activeProblem: { include: { testCases: { orderBy: { orderIndex: "asc" } } } },
            submissions: { orderBy: { createdAt: "desc" }, take: 20 },
          },
        });
        if (!room) {
          res.status(500).json({ error: "Failed to initialize room" });
          return;
        }
      }
    }

    const isHost = Boolean(hostSecret && hostSecret === room.hostSecret);
    res.json({
      room: {
        id: room.id,
        title: room.title,
        activeProblemId: room.activeProblemId,
        activeLanguage: room.activeLanguage,
        isLocked: room.isLocked,
        hintsVisible: room.hintsVisible,
        createdAt: room.createdAt,
      },
      isHost,
      activeProblem: room.activeProblem
        ? serializeProblem(room.activeProblem, isHost)
        : null,
      submissions: room.submissions,
    });
  } catch (err) {
    console.error("[api/rooms/:roomId GET] error:", err);
    res.status(500).json({ error: "Failed to fetch room" });
  }
});

app.patch("/api/rooms/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;
    const hostSecret = req.headers["x-host-secret"] as string | undefined;
    const room = await prisma.room.findUnique({ where: { id: roomId } });

    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    if (!hostSecret || hostSecret !== room.hostSecret) {
      res.status(403).json({ error: "Host authorization required" });
      return;
    }

    const { activeProblemId, activeLanguage, isLocked, hintsVisible, title } =
      req.body as {
        activeProblemId?: string;
        activeLanguage?: LanguageId;
        isLocked?: boolean;
        hintsVisible?: boolean;
        title?: string;
      };

    const updated = await prisma.room.update({
      where: { id: roomId },
      data: {
        ...(activeProblemId !== undefined ? { activeProblemId } : {}),
        ...(activeLanguage && activeLanguage in LANGUAGES ? { activeLanguage } : {}),
        ...(isLocked !== undefined ? { isLocked } : {}),
        ...(hintsVisible !== undefined ? { hintsVisible } : {}),
        ...(title !== undefined ? { title } : {}),
      },
      include: {
        activeProblem: { include: { testCases: { orderBy: { orderIndex: "asc" } } } },
      },
    });

    res.json({
      room: {
        id: updated.id,
        title: updated.title,
        activeProblemId: updated.activeProblemId,
        activeLanguage: updated.activeLanguage,
        isLocked: updated.isLocked,
        hintsVisible: updated.hintsVisible,
      },
      activeProblem: updated.activeProblem
        ? serializeProblem(updated.activeProblem, true)
        : null,
    });
  } catch (err) {
    console.error("[api/rooms/:roomId PATCH] error:", err);
    res.status(500).json({ error: "Failed to update room" });
  }
});

app.get("/api/rooms/:roomId/snapshots", async (req, res) => {
  try {
    const { roomId } = req.params;
    const snapshots = await prisma.sessionSnapshot.findMany({
      where: { roomId },
      orderBy: { timestamp: "asc" },
      take: 300,
    });
    res.json({
      snapshots: snapshots.map((s) => ({
        id: s.id,
        roomId: s.roomId,
        timestamp: Number(s.timestamp),
        language: s.language,
        code: s.code,
        label: s.label,
      })),
    });
  } catch (err) {
    console.error("[api/rooms/:roomId/snapshots] error:", err);
    res.status(500).json({ error: "Failed to load playback snapshots" });
  }
});

app.post("/api/execute", async (req, res) => {
  try {
    const body = req.body as ExecutionRequest;
    if (!body?.roomId || !body?.language || typeof body.sourceCode !== "string") {
      res.status(400).json({ error: "roomId, language, and sourceCode are required" });
      return;
    }
    if (!(body.language in LANGUAGES)) {
      res.status(400).json({ error: `Unsupported language: ${body.language}` });
      return;
    }

    const rate = await rateLimiter.consume(body.roomId);
    if (!rate.allowed) {
      res.status(429).json({
        error: "Rate limit exceeded: max 10 code executions per minute per room.",
        resetAfterMs: rate.resetAfterMs,
        backend: rate.backend,
      });
      return;
    }

    const result = await runExecution(body, executionProvider, rate.remaining);
    res.json(result);
  } catch (err) {
    console.error("[api/execute] error:", err);
    const msg = err instanceof Error ? err.message : "Execution failed";
    res.status(500).json({ error: msg });
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  if (!isOriginAllowed(request.headers.origin)) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }

  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname.startsWith("/yjs/")) {
    const roomId = decodeURIComponent(pathname.slice("/yjs/".length).split("/")[0] || "default");
    wss.handleUpgrade(request, socket, head, (ws) => {
      void handleYjsConnection(ws, roomId);
    });
    return;
  }

  if (pathname.startsWith("/signal/")) {
    const roomId = decodeURIComponent(pathname.slice("/signal/".length).split("/")[0] || "default");
    wss.handleUpgrade(request, socket, head, (ws) => {
      handleSignalConnection(ws, roomId);
    });
    return;
  }

  socket.destroy();
});

server.listen(PORT, () => {
  console.log(`[codesync-server] listening on http://localhost:${PORT}`);
  console.log(`[codesync-server] execution provider: ${executionProvider.name}`);
});
