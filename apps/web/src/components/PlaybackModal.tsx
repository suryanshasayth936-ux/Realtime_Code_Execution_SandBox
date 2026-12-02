"use client";

import React, { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { Play, Pause, Download, History, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type LanguageId, type SnapshotEventDTO } from "@codesync/shared";
import { getApiBaseUrl } from "@/lib/utils";

interface PlaybackModalProps {
  roomId: string;
  isOpen: boolean;
  isHost: boolean;
  onClose: () => void;
}

export function PlaybackModal({ roomId, isOpen, isHost, onClose }: PlaybackModalProps) {
  const [snapshots, setSnapshots] = useState<SnapshotEventDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);

  useEffect(() => {
    if (!isOpen) {
      setPlaying(false);
      return;
    }
    setLoading(true);
    fetch(`${getApiBaseUrl()}/api/rooms/${encodeURIComponent(roomId)}/snapshots`)
      .then((r) => r.json())
      .then((data) => {
        const list = (data.snapshots ?? []) as SnapshotEventDTO[];
        setSnapshots(list);
        setIndex(0);
      })
      .catch(() => setSnapshots([]))
      .finally(() => setLoading(false));
  }, [isOpen, roomId]);

  useEffect(() => {
    if (!playing || snapshots.length <= 1) return;
    const interval = setInterval(() => {
      setIndex((prev) => {
        if (prev >= snapshots.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, Math.round(900 / speed));
    return () => clearInterval(interval);
  }, [playing, speed, snapshots.length]);

  if (!isOpen) return null;

  const current = snapshots[index];
  const monacoLang =
    current && current.language in LANGUAGES
      ? LANGUAGES[current.language as LanguageId].monacoLanguage
      : "python";

  const exportPlayback = () => {
    const blob = new Blob(
      [JSON.stringify({ roomId, exportedAt: new Date().toISOString(), snapshots }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codesync-playback-${roomId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl h-[82vh] rounded-xl border border-border bg-card flex flex-col overflow-hidden shadow-2xl">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-foreground">
              Session Time-Travel Playback
            </h2>
            <span className="text-xs text-muted-foreground">
              ({snapshots.length} recorded snapshots)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isHost && snapshots.length > 0 && (
              <Button size="sm" variant="outline" onClick={exportPlayback}>
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </Button>
            )}
            <Button size="icon" variant="ghost" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-[#090d16]">
          {loading ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Loading timeline snapshots...
            </div>
          ) : snapshots.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No snapshots recorded yet. Type in the editor for a few seconds to record history.
            </div>
          ) : (
            <Editor
              height="100%"
              language={monacoLang}
              value={current?.code ?? ""}
              theme="vs-dark"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "var(--font-jetbrains), monospace",
                scrollBeyondLastLine: false,
              }}
            />
          )}
        </div>

        <div className="px-4 py-3 border-t border-border bg-slate-950/90 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              variant="default"
              disabled={snapshots.length <= 1}
              onClick={() => {
                if (index >= snapshots.length - 1) setIndex(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? "Pause" : "Replay"}
            </Button>

            <div className="flex items-center gap-1">
              {([1, 2, 4] as const).map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={speed === s ? "secondary" : "ghost"}
                  onClick={() => setSpeed(s)}
                  className="h-7 px-2 text-[11px]"
                >
                  {s}x
                </Button>
              ))}
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(0, snapshots.length - 1)}
              value={index}
              onChange={(e) => {
                setPlaying(false);
                setIndex(Number(e.target.value));
              }}
              className="flex-1 accent-sky-500 cursor-pointer"
            />

            <span className="text-xs font-mono text-slate-400 min-w-[130px] text-right">
              {current
                ? `${index + 1}/${snapshots.length} · ${new Date(current.timestamp).toLocaleTimeString()}`
                : "0/0"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
