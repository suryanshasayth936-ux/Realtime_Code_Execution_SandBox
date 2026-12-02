import * as Y from "yjs";
import * as syncProtocol from "y-protocols/sync";
import * as awarenessProtocol from "y-protocols/awareness";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import type { WebSocket } from "ws";
import { prisma } from "@codesync/db";

const MESSAGE_SYNC = 0;
const MESSAGE_AWARENESS = 1;

interface RoomDocState {
  roomId: string;
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  conns: Map<WebSocket, Set<number>>;
  persistTimer: NodeJS.Timeout | null;
  cleanupTimer: NodeJS.Timeout | null;
  lastSnapshotAt: number;
  lastSnapshotCode: string;
}

const rooms = new Map<string, RoomDocState>();
const pendingRoomLoads = new Map<string, Promise<RoomDocState>>();

function send(conn: WebSocket, buf: Uint8Array) {
  if (conn.readyState === conn.OPEN) {
    conn.send(buf, (err) => {
      if (err) {
        console.error("[yjs] send error:", err.message);
      }
    });
  }
}

async function persistRoomState(state: RoomDocState, forceSnapshot = false) {
  try {
    const update = Y.encodeStateAsUpdate(state.doc);
    const metaMap = state.doc.getMap<unknown>("roomMeta");
    const activeLanguage = (metaMap.get("language") as string) || "python";
    const activeProblemId = metaMap.get("problemId") as string | undefined;
    const codeText = state.doc.getText("monaco").toString();

    await prisma.room.updateMany({
      where: { id: state.roomId },
      data: {
        yjsState: Buffer.from(update),
        activeLanguage,
        ...(activeProblemId ? { activeProblemId } : {}),
      },
    });

    const now = Date.now();
    const shouldSnapshot =
      forceSnapshot ||
      (codeText !== state.lastSnapshotCode && now - state.lastSnapshotAt >= 2000);

    if (shouldSnapshot && codeText.trim().length > 0) {
      state.lastSnapshotAt = now;
      state.lastSnapshotCode = codeText;
      await prisma.sessionSnapshot.create({
        data: {
          roomId: state.roomId,
          timestamp: BigInt(now),
          language: activeLanguage,
          code: codeText,
        },
      });
    }
  } catch (err) {
    console.error("[yjs] persist error:", err);
  }
}

async function createRoomState(roomId: string): Promise<RoomDocState> {
  const doc = new Y.Doc();
  const awareness = new awarenessProtocol.Awareness(doc);
  awareness.setLocalState(null);

  try {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { yjsState: true },
    });
    if (room?.yjsState) {
      Y.applyUpdate(doc, new Uint8Array(room.yjsState));
    }
  } catch (err) {
    console.error("[yjs] failed loading room state:", err);
  }

  const state: RoomDocState = {
    roomId,
    doc,
    awareness,
    conns: new Map(),
    persistTimer: null,
    cleanupTimer: null,
    lastSnapshotAt: 0,
    lastSnapshotCode: doc.getText("monaco").toString(),
  };

  doc.on("update", (update: Uint8Array, origin: unknown) => {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MESSAGE_SYNC);
    syncProtocol.writeUpdate(encoder, update);
    const message = encoding.toUint8Array(encoder);

    state.conns.forEach((_ids, conn) => {
      if (conn !== origin) {
        send(conn, message);
      }
    });

    if (state.persistTimer) clearTimeout(state.persistTimer);
    state.persistTimer = setTimeout(() => {
      void persistRoomState(state);
    }, 1000);
  });

  awareness.on(
    "update",
    (
      { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
      origin: unknown
    ) => {
      const changedClients = added.concat(updated, removed);
      if (origin && state.conns.has(origin as WebSocket)) {
        const controlled = state.conns.get(origin as WebSocket)!;
        added.forEach((id) => controlled.add(id));
        removed.forEach((id) => controlled.delete(id));
      }
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
      );
      const buff = encoding.toUint8Array(encoder);
      state.conns.forEach((_ids, conn) => {
        if (conn !== origin) {
          send(conn, buff);
        }
      });
    }
  );

  rooms.set(roomId, state);
  return state;
}

async function getOrCreateRoomState(roomId: string): Promise<RoomDocState> {
  const existing = rooms.get(roomId);
  if (existing) {
    if (existing.cleanupTimer) {
      clearTimeout(existing.cleanupTimer);
      existing.cleanupTimer = null;
    }
    return existing;
  }

  const pending = pendingRoomLoads.get(roomId);
  if (pending) return pending;

  const loadPromise = createRoomState(roomId).finally(() => {
    pendingRoomLoads.delete(roomId);
  });
  pendingRoomLoads.set(roomId, loadPromise);
  return loadPromise;
}

export async function handleYjsConnection(conn: WebSocket, roomId: string) {
  const state = await getOrCreateRoomState(roomId);
  state.conns.set(conn, new Set());

  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MESSAGE_SYNC);
  syncProtocol.writeSyncStep1(encoder, state.doc);
  send(conn, encoding.toUint8Array(encoder));

  const awarenessStates = state.awareness.getStates();
  if (awarenessStates.size > 0) {
    const awEncoder = encoding.createEncoder();
    encoding.writeVarUint(awEncoder, MESSAGE_AWARENESS);
    encoding.writeVarUint8Array(
      awEncoder,
      awarenessProtocol.encodeAwarenessUpdate(
        state.awareness,
        Array.from(awarenessStates.keys())
      )
    );
    send(conn, encoding.toUint8Array(awEncoder));
  }

  conn.on("message", (raw: Buffer | ArrayBuffer | Buffer[]) => {
    try {
      const data = raw instanceof Buffer ? new Uint8Array(raw) : new Uint8Array(raw as ArrayBuffer);
      const decoder = decoding.createDecoder(data);
      const messageType = decoding.readVarUint(decoder);

      if (messageType === MESSAGE_SYNC) {
        const replyEncoder = encoding.createEncoder();
        encoding.writeVarUint(replyEncoder, MESSAGE_SYNC);
        syncProtocol.readSyncMessage(decoder, replyEncoder, state.doc, conn);
        if (encoding.length(replyEncoder) > 1) {
          send(conn, encoding.toUint8Array(replyEncoder));
        }
      } else if (messageType === MESSAGE_AWARENESS) {
        const update = decoding.readVarUint8Array(decoder);
        awarenessProtocol.applyAwarenessUpdate(state.awareness, update, conn);
      }
    } catch (err) {
      console.error("[yjs] message decode error:", err);
    }
  });

  conn.on("close", () => {
    const controlledIds = state.conns.get(conn);
    state.conns.delete(conn);
    if (controlledIds && controlledIds.size > 0) {
      awarenessProtocol.removeAwarenessStates(
        state.awareness,
        Array.from(controlledIds),
        null
      );
    }
    if (state.conns.size === 0) {
      if (state.persistTimer) clearTimeout(state.persistTimer);
      void persistRoomState(state, true);
      state.cleanupTimer = setTimeout(() => {
        const latest = rooms.get(roomId);
        if (latest && latest.conns.size === 0) {
          latest.awareness.destroy();
          latest.doc.destroy();
          rooms.delete(roomId);
        }
      }, 60_000);
    }
  });
}

export function getActiveRoomCount(): number {
  return rooms.size;
}
