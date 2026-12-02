import type { WebSocket } from "ws";

interface PeerClient {
  peerId: string;
  name: string;
  ws: WebSocket;
  mediaEnabled: boolean;
}

const signalRooms = new Map<string, Map<string, PeerClient>>();

type SignalPayload =
  | { type: "join"; peerId: string; name: string; mediaEnabled?: boolean }
  | { type: "media-state"; peerId: string; mediaEnabled: boolean }
  | { type: "offer"; from: string; to: string; sdp: unknown }
  | { type: "answer"; from: string; to: string; sdp: unknown }
  | { type: "ice-candidate"; from: string; to: string; candidate: unknown };

function safeSend(ws: WebSocket, data: unknown) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

export function handleSignalConnection(ws: WebSocket, roomId: string) {
  if (!signalRooms.has(roomId)) {
    signalRooms.set(roomId, new Map());
  }
  const peers = signalRooms.get(roomId)!;
  let currentPeerId: string | null = null;

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as SignalPayload;

      if (msg.type === "join") {
        currentPeerId = msg.peerId;
        const existingPeers = Array.from(peers.values()).map((p) => ({
          peerId: p.peerId,
          name: p.name,
          mediaEnabled: p.mediaEnabled,
        }));

        peers.set(msg.peerId, {
          peerId: msg.peerId,
          name: msg.name,
          ws,
          mediaEnabled: Boolean(msg.mediaEnabled),
        });

        safeSend(ws, { type: "peers", peers: existingPeers });
        peers.forEach((peer, id) => {
          if (id !== msg.peerId) {
            safeSend(peer.ws, {
              type: "peer-joined",
              peerId: msg.peerId,
              name: msg.name,
              mediaEnabled: Boolean(msg.mediaEnabled),
            });
          }
        });
        return;
      }

      if (msg.type === "media-state") {
        const peer = peers.get(msg.peerId);
        if (peer) peer.mediaEnabled = msg.mediaEnabled;
        peers.forEach((p, id) => {
          if (id !== msg.peerId) {
            safeSend(p.ws, msg);
          }
        });
        return;
      }

      if (msg.type === "offer" || msg.type === "answer" || msg.type === "ice-candidate") {
        const target = peers.get(msg.to);
        if (target) {
          safeSend(target.ws, msg);
        }
      }
    } catch (err) {
      console.error("[signal] bad message:", err);
    }
  });

  ws.on("close", () => {
    if (currentPeerId) {
      peers.delete(currentPeerId);
      peers.forEach((peer) => {
        safeSend(peer.ws, { type: "peer-left", peerId: currentPeerId });
      });
    }
    if (peers.size === 0) {
      signalRooms.delete(roomId);
    }
  });
}
