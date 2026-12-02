"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Video, VideoOff, PhoneOff, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getWsBaseUrl } from "@/lib/utils";

interface WebRtcPanelProps {
  roomId: string;
  peerId: string;
  userName: string;
  enabled: boolean;
  onClose: () => void;
}

interface RemotePeer {
  peerId: string;
  name: string;
  stream: MediaStream | null;
}

export function WebRtcPanel({
  roomId,
  peerId,
  userName,
  enabled,
  onClose,
}: WebRtcPanelProps) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [remotePeers, setRemotePeers] = useState<RemotePeer[]>([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    const pcs = pcsRef.current;

    async function startCall() {
      try {
        let stream: MediaStream | null = null;
        if (navigator.mediaDevices?.getUserMedia) {
          stream = await navigator.mediaDevices
            .getUserMedia({ audio: true, video: true })
            .catch(() =>
              navigator.mediaDevices.getUserMedia({ audio: true, video: false })
            );
        }
        if (cancelled) {
          stream?.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current && stream) {
          localVideoRef.current.srcObject = stream;
        }
        if (stream && stream.getVideoTracks().length === 0) {
          setCamOn(false);
        }

        const ws = new WebSocket(`${getWsBaseUrl()}/signal/${encodeURIComponent(roomId)}`);
        wsRef.current = ws;

        const createPeerConnection = (targetId: string, targetName: string) => {
          const existing = pcs.get(targetId);
          if (existing) return existing;

          const pc = new RTCPeerConnection({
            iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
          });

          if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => {
              pc.addTrack(track, localStreamRef.current!);
            });
          }

          pc.onicecandidate = (e) => {
            if (e.candidate && ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: "ice-candidate",
                  from: peerId,
                  to: targetId,
                  candidate: e.candidate,
                })
              );
            }
          };

          pc.ontrack = (e) => {
            const [remoteStream] = e.streams;
            setRemotePeers((prev) => {
              const idx = prev.findIndex((p) => p.peerId === targetId);
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = { ...copy[idx], stream: remoteStream };
                return copy;
              }
              return [...prev, { peerId: targetId, name: targetName, stream: remoteStream }];
            });
          };

          pcs.set(targetId, pc);
          return pc;
        };

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: "join",
              peerId,
              name: userName,
              mediaEnabled: Boolean(stream),
            })
          );
        };

        ws.onmessage = async (event) => {
          const msg = JSON.parse(event.data);
          if (msg.type === "peers") {
            for (const p of msg.peers as { peerId: string; name: string }[]) {
              setRemotePeers((prev) =>
                prev.some((x) => x.peerId === p.peerId)
                  ? prev
                  : [...prev, { peerId: p.peerId, name: p.name, stream: null }]
              );
              const pc = createPeerConnection(p.peerId, p.name);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              ws.send(JSON.stringify({ type: "offer", from: peerId, to: p.peerId, sdp: offer }));
            }
          } else if (msg.type === "peer-joined") {
            setRemotePeers((prev) =>
              prev.some((x) => x.peerId === msg.peerId)
                ? prev
                : [...prev, { peerId: msg.peerId, name: msg.name, stream: null }]
            );
          } else if (msg.type === "offer") {
            const pc = createPeerConnection(msg.from, "Peer");
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            ws.send(JSON.stringify({ type: "answer", from: peerId, to: msg.from, sdp: answer }));
          } else if (msg.type === "answer") {
            const pc = pcs.get(msg.from);
            if (pc) {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            }
          } else if (msg.type === "ice-candidate") {
            const pc = pcs.get(msg.from);
            if (pc && msg.candidate) {
              await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
            }
          } else if (msg.type === "peer-left") {
            const pc = pcs.get(msg.peerId);
            pc?.close();
            pcs.delete(msg.peerId);
            setRemotePeers((prev) => prev.filter((p) => p.peerId !== msg.peerId));
          }
        };
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Camera/Mic access unavailable");
      }
    }

    void startCall();

    return () => {
      cancelled = true;
      wsRef.current?.close();
      wsRef.current = null;
      pcs.forEach((pc) => pc.close());
      pcs.clear();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setRemotePeers([]);
    };
  }, [enabled, roomId, peerId, userName]);

  if (!enabled) return null;

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 rounded-xl border border-slate-700 bg-slate-900/95 shadow-2xl backdrop-blur p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-100 flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          P2P Audio / Video
        </span>
        <span className="text-[11px] text-slate-400">{remotePeers.length + 1} connected</span>
      </div>

      {errorMsg && (
        <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded p-2">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="relative rounded-lg overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
          <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-slate-200">
            You
          </span>
        </div>
        {remotePeers.map((peer) => (
          <RemoteVideoTile key={peer.peerId} peer={peer} />
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 pt-1">
        <Button size="icon" variant={micOn ? "secondary" : "destructive"} onClick={toggleMic} title="Toggle Mic">
          {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
        </Button>
        <Button size="icon" variant={camOn ? "secondary" : "destructive"} onClick={toggleCam} title="Toggle Camera">
          {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
        </Button>
        <Button size="sm" variant="destructive" onClick={onClose}>
          <PhoneOff className="w-3.5 h-3.5" />
          Leave
        </Button>
      </div>
    </div>
  );
}

function RemoteVideoTile({ peer }: { peer: RemotePeer }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (videoRef.current && peer.stream) {
      videoRef.current.srcObject = peer.stream;
    }
  }, [peer.stream]);

  return (
    <div className="relative rounded-lg overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
      {peer.stream ? (
        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      ) : (
        <span className="text-[11px] text-slate-500">Connecting...</span>
      )}
      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-slate-200 truncate max-w-[90%]">
        {peer.name}
      </span>
    </div>
  );
}
