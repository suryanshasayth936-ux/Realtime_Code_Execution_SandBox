"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  ArrowRight,
  Code2,
  Cpu,
  GitBranch,
  History,
  PenTool,
  Shield,
  Sparkles,
  Users,
  LogIn,
  LogOut,
} from "lucide-react";
import { LANGUAGE_LIST, type LanguageId, type ProblemDTO } from "@codesync/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getApiBaseUrl } from "@/lib/utils";

export default function LandingPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const [displayName, setDisplayName] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageId>("python");
  const [selectedProblemId, setSelectedProblemId] = useState("");
  const [problems, setProblems] = useState<ProblemDTO[]>([]);
  const [recentRooms, setRecentRooms] = useState<
    {
      id: string;
      title: string;
      activeLanguage: string;
      problemTitle: string | null;
      submissionCount: number;
      snapshotCount: number;
      updatedAt: string;
    }[]
  >([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("codesync_name") || "";
    if (session?.user?.name) setDisplayName(session.user.name);
    else if (saved) setDisplayName(saved);

    fetch(`${getApiBaseUrl()}/api/problems`)
      .then((r) => r.json())
      .then((data) => {
        const list = (data.problems ?? []) as ProblemDTO[];
        setProblems(list);
        if (list[0]) setSelectedProblemId(list[0].id);
      })
      .catch(() => {});

    if (session?.user) {
      fetch("/api/history")
        .then((r) => r.json())
        .then((data) => setRecentRooms(data.rooms ?? []))
        .catch(() => {});
    } else {
      setRecentRooms([]);
    }
  }, [session?.user]);

  const handleCreateRoom = async () => {
    setCreating(true);
    try {
      if (displayName.trim()) {
        localStorage.setItem("codesync_name", displayName.trim());
      }
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Live DSA Interview",
          problemId: selectedProblemId || undefined,
          language: selectedLanguage,
          hostId: (session?.user as { id?: string } | undefined)?.id,
        }),
      });
      const data = await res.json();
      if (data.roomId) {
        if (data.hostSecret) {
          localStorage.setItem(`codesync_host_${data.roomId}`, data.hostSecret);
        }
        router.push(`/room/${data.roomId}`);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinRoomId.trim().split("/").pop();
    if (!cleaned) return;
    if (displayName.trim()) {
      localStorage.setItem("codesync_name", displayName.trim());
    }
    router.push(`/room/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center font-mono font-bold text-white text-sm shadow-lg shadow-sky-500/20">
              {"</>"}
            </div>
            <div>
              <span className="font-bold text-base tracking-tight">CodeSync Arena</span>
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                CRDT + Sandbox
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {session?.user ? (
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-slate-300">
                  Signed in as <strong>{session.user.name}</strong>
                </span>
                <Button size="sm" variant="outline" onClick={() => void signOut()}>
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={() => void signIn()}>
                <LogIn className="w-3.5 h-3.5" /> Sign In (Optional)
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero + Instant Room Launcher */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12 space-y-14">
        <section className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs text-sky-300">
              <Sparkles className="w-3.5 h-3.5" />
              Zero-latency Yjs CRDT · Judge0 Sandbox · Excalidraw Canvas
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Real-Time Collaborative{" "}
              <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400 bg-clip-text text-transparent">
                Coding & DSA Sandbox
              </span>
            </h1>
            <p className="text-slate-400 text-base max-w-2xl leading-relaxed">
              Launch an instant collaborative interview room with multi-cursor Monaco editing,
              Vim/Emacs bindings, live system design whiteboarding, interactive data structure
              diagrams, and isolated 6-language code execution.
            </p>

            <div className="grid sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                <Users className="w-4 h-4 text-sky-400" />
                <div className="font-semibold text-slate-200">Yjs CRDT Sync</div>
                <div className="text-slate-400">Conflict-free cursors, badges & offline reconciliation</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                <PenTool className="w-4 h-4 text-violet-400" />
                <div className="font-semibold text-slate-200">Excalidraw + Viz</div>
                <div className="text-slate-400">Synced architecture board & SVG tree/graph visualizer</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <div className="font-semibold text-slate-200">6-Language Sandbox</div>
                <div className="text-slate-400">Python, C++20, Java 17, JS, TS & Go with hidden suites</div>
              </div>
            </div>
          </div>

          {/* Room Card */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold">Start or Join a Session</h2>
              <p className="text-xs text-slate-400">
                No sign-up required. Create a room and share the URL.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block mb-1 text-slate-300 font-medium">Your Display Name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Alex (Interviewer)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-slate-300 font-medium">Starter Problem</label>
                  <select
                    value={selectedProblemId}
                    onChange={(e) => setSelectedProblemId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
                  >
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-slate-300 font-medium">Default Language</label>
                  <select
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value as LanguageId)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
                  >
                    {LANGUAGE_LIST.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full"
                disabled={creating}
                onClick={() => void handleCreateRoom()}
              >
                {creating ? "Creating Sandbox Room..." : "Create Instant Room"}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800" />
              <span className="shrink mx-3 text-[11px] uppercase text-slate-500">or join existing</span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <form onSubmit={handleJoinRoom} className="flex gap-2">
              <input
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value)}
                placeholder="Paste Room ID or URL..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <Button type="submit" variant="secondary" size="lg">
                Join
              </Button>
            </form>
          </div>
        </section>

        {/* Signed-in Saved Session History */}
        {recentRooms.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              Your Saved Sessions ({recentRooms.length})
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentRooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => router.push(`/room/${encodeURIComponent(r.id)}`)}
                  className="text-left rounded-xl border border-slate-800 bg-slate-900/60 hover:border-sky-500/50 p-3.5 space-y-1.5 transition"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-sky-400">{r.id}</span>
                    <span className="text-[10px] uppercase text-slate-400">{r.activeLanguage}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {r.problemTitle || r.title}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {r.submissionCount} submissions · {r.snapshotCount} snapshots
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Curated Problem Bank Preview */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-sky-400" />
              Curated DSA Problem Bank ({problems.length} Problems)
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-violet-400" /> Host RBAC Controls</span>
              <span className="flex items-center gap-1"><History className="w-3.5 h-3.5 text-emerald-400" /> Time-Travel Playback</span>
              <span className="flex items-center gap-1"><Code2 className="w-3.5 h-3.5 text-sky-400" /> 6 Languages</span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {problems.slice(0, 10).map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-3.5 flex flex-col justify-between gap-2 hover:border-slate-700 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <Badge
                      variant={
                        p.difficulty === "EASY"
                          ? "easy"
                          : p.difficulty === "HARD"
                            ? "hard"
                            : "medium"
                      }
                    >
                      {p.difficulty}
                    </Badge>
                  </div>
                  <div className="text-xs font-semibold text-slate-100 line-clamp-2">
                    {p.title}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {p.tags.slice(0, 2).map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
