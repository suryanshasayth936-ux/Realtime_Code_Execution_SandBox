"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import {
  Play,
  Send,
  Copy,
  Check,
  Lock,
  Unlock,
  Timer,
  Pause,
  RotateCcw,
  PenTool,
  Code2,
  Columns,
  Video,
  History,
  Sun,
  Moon,
  Plus,
  Eye,
  EyeOff,
  Terminal,
  MessageSquare,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Wifi,
  WifiOff,
  Cpu,
  Shield,
} from "lucide-react";
import {
  LANGUAGES,
  LANGUAGE_LIST,
  type AwarenessUser,
  type ChatMessage,
  type ExecutionResponse,
  type KeybindingMode,
  type LanguageId,
  type ProblemDTO,
  type RoomRole,
} from "@codesync/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { DsaVisualizer } from "@/components/DsaVisualizer";
import { CollaborativeEditor } from "@/components/CollaborativeEditor";
import { CollaborativeWhiteboard } from "@/components/CollaborativeWhiteboard";
import { WebRtcPanel } from "@/components/WebRtcPanel";
import { PlaybackModal } from "@/components/PlaybackModal";
import { CustomProblemModal } from "@/components/CustomProblemModal";
import { generateGuestName, getApiBaseUrl, getWsBaseUrl, pickPeerColor } from "@/lib/utils";

interface RoomWorkspaceProps {
  roomId: string;
}

export function RoomWorkspace({ roomId }: RoomWorkspaceProps) {
  const { data: session } = useSession();

  // Identity & RBAC
  const [userId] = useState(() => {
    if (typeof window === "undefined") return "user-ssr";
    const stored = sessionStorage.getItem("codesync_uid");
    if (stored) return stored;
    const fresh = `u-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem("codesync_uid", fresh);
    return fresh;
  });

  const [userName, setUserName] = useState("Guest");
  const [userColor, setUserColor] = useState("#38bdf8");
  const [hostSecret, setHostSecret] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);

  // Room & Problem State
  const [problems, setProblems] = useState<ProblemDTO[]>([]);
  const [activeProblem, setActiveProblem] = useState<ProblemDTO | null>(null);
  const [language, setLanguage] = useState<LanguageId>("python");
  const [isLocked, setIsLocked] = useState(false);
  const [hintsVisible, setHintsVisible] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(true);

  // Editor & Layout Controls
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [keybinding, setKeybinding] = useState<KeybindingMode>("standard");
  const [fontSize, setFontSize] = useState(14);
  const [centerMode, setCenterMode] = useState<"code" | "split" | "whiteboard">("code");
  const [leftTab, setLeftTab] = useState<"problem" | "hints" | "visualizer">("problem");
  const [consoleTab, setConsoleTab] = useState<"results" | "custom" | "logs">("results");

  // Execution State
  const [currentCode, setCurrentCode] = useState("");
  const [customStdin, setCustomStdin] = useState("");
  const [executing, setExecuting] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResponse | null>(null);
  const [execError, setExecError] = useState<string | null>(null);

  // Collaboration / Yjs State
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [provider, setProvider] = useState<WebsocketProvider | null>(null);
  const [isYjsSynced, setIsYjsSynced] = useState(false);
  const [wsStatus, setWsStatus] = useState<"connecting" | "connected" | "disconnected">("connecting");
  const [peers, setPeers] = useState<AwarenessUser[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");

  // Widgets & Modals
  const [copied, setCopied] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [webrtcOpen, setWebrtcOpen] = useState(false);
  const [playbackOpen, setPlaybackOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);

  const problemsRef = useRef<ProblemDTO[]>([]);
  problemsRef.current = problems;

  // Resolve display name & host secret on mount
  useEffect(() => {
    const storedName =
      session?.user?.name ||
      localStorage.getItem("codesync_name") ||
      generateGuestName();
    localStorage.setItem("codesync_name", storedName);
    setUserName(storedName);
    setUserColor(pickPeerColor(userId + storedName));

    const storedSecret = localStorage.getItem(`codesync_host_${roomId}`);
    if (storedSecret) {
      setHostSecret(storedSecret);
    }
  }, [roomId, session?.user?.name, userId]);

  // Apply theme class on document root
  useEffect(() => {
    const html = document.documentElement;
    if (themeMode === "dark") {
      html.classList.add("dark");
      html.classList.remove("light");
    } else {
      html.classList.add("light");
      html.classList.remove("dark");
    }
  }, [themeMode]);

  // Interview stopwatch timer
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Load room metadata & problem bank
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingRoom(true);
      try {
        const storedSecret = localStorage.getItem(`codesync_host_${roomId}`);
        const [roomRes, probRes] = await Promise.all([
          fetch(`${getApiBaseUrl()}/api/rooms/${encodeURIComponent(roomId)}`, {
            headers: storedSecret ? { "x-host-secret": storedSecret } : {},
          }),
          fetch(
            `${getApiBaseUrl()}/api/problems?roomId=${encodeURIComponent(roomId)}`,
            {
              headers: storedSecret ? { "x-host-secret": storedSecret } : {},
            }
          ),
        ]);

        const roomData = await roomRes.json();
        const probData = await probRes.json();
        if (cancelled) return;

        const loadedProblems = (probData.problems ?? []) as ProblemDTO[];
        setProblems(loadedProblems);

        if (roomData.hostSecret) {
          localStorage.setItem(`codesync_host_${roomId}`, roomData.hostSecret);
          setHostSecret(roomData.hostSecret);
          setIsHost(true);
        } else {
          setIsHost(Boolean(roomData.isHost));
        }

        if (roomData.room) {
          setLanguage((roomData.room.activeLanguage as LanguageId) || "python");
          setIsLocked(Boolean(roomData.room.isLocked));
          setHintsVisible(Boolean(roomData.room.hintsVisible));
        }
        if (roomData.activeProblem) {
          setActiveProblem(roomData.activeProblem as ProblemDTO);
          const sample = (roomData.activeProblem as ProblemDTO).testCases?.[0]?.input ?? "";
          setCustomStdin(sample);
        } else if (loadedProblems.length > 0) {
          setActiveProblem(loadedProblems[0]);
          setCustomStdin(loadedProblems[0].testCases?.[0]?.input ?? "");
        }
      } catch (err) {
        console.error("Failed to load room:", err);
      } finally {
        if (!cancelled) setLoadingRoom(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  // Setup Yjs Document, WebSocketProvider (auto-reconnect), Awareness, Chat, and RoomMeta sync
  useEffect(() => {
    const doc = new Y.Doc();
    const wsProvider = new WebsocketProvider(
      `${getWsBaseUrl()}/yjs`,
      roomId,
      doc,
      {
        connect: true,
        maxBackoffTime: 10000,
      }
    );

    setYdoc(doc);
    setProvider(wsProvider);
    setIsYjsSynced(false);

    const role: RoomRole = isHost ? "HOST" : "PARTICIPANT";
    wsProvider.awareness.setLocalStateField("user", {
      userId,
      name: userName,
      color: userColor,
      role,
      activeTab: centerMode === "whiteboard" ? "whiteboard" : "code",
    });

    wsProvider.on("status", ({ status }: { status: "connecting" | "connected" | "disconnected" }) => {
      setWsStatus(status);
    });

    wsProvider.on("sync", (synced: boolean) => {
      setIsYjsSynced(synced);
    });

    const syncAwareness = () => {
      const list: AwarenessUser[] = [];
      wsProvider.awareness.getStates().forEach((st, clientId) => {
        const u = (st as { user?: Omit<AwarenessUser, "clientId"> })?.user;
        if (u) list.push({ clientId, ...u });
      });
      setPeers(list);
    };
    wsProvider.awareness.on("change", syncAwareness);
    syncAwareness();

    // Sync CRDT chat array
    const yChat = doc.getArray<ChatMessage>("chat");
    const syncChat = () => setChatMessages(yChat.toArray());
    yChat.observe(syncChat);
    syncChat();

    // Sync room metadata (problemId, language, isLocked, hintsVisible)
    const yMeta = doc.getMap<unknown>("roomMeta");
    const syncMeta = () => {
      const metaLang = yMeta.get("language") as LanguageId | undefined;
      const metaLock = yMeta.get("isLocked") as boolean | undefined;
      const metaHints = yMeta.get("hintsVisible") as boolean | undefined;
      const metaProblemId = yMeta.get("problemId") as string | undefined;

      if (metaLang && metaLang in LANGUAGES) setLanguage(metaLang);
      if (typeof metaLock === "boolean") setIsLocked(metaLock);
      if (typeof metaHints === "boolean") setHintsVisible(metaHints);
      if (metaProblemId) {
        const found = problemsRef.current.find((p) => p.id === metaProblemId);
        if (found) {
          setActiveProblem(found);
        } else {
          // Host may have just created a custom problem; fetch latest room state
          const secret = localStorage.getItem(`codesync_host_${roomId}`);
          fetch(`${getApiBaseUrl()}/api/rooms/${encodeURIComponent(roomId)}`, {
            headers: secret ? { "x-host-secret": secret } : {},
          })
            .then((r) => r.json())
            .then((d) => {
              if (d.activeProblem) {
                const p = d.activeProblem as ProblemDTO;
                setActiveProblem(p);
                setProblems((prev) =>
                  prev.some((x) => x.id === p.id) ? prev : [...prev, p]
                );
              }
            })
            .catch(() => {});
        }
      }
    };
    yMeta.observe(syncMeta);

    wsProvider.once("sync", (synced: boolean) => {
      if (!synced) return;
      syncMeta();
    });

    return () => {
      wsProvider.awareness.off("change", syncAwareness);
      yChat.unobserve(syncChat);
      yMeta.unobserve(syncMeta);
      wsProvider.destroy();
      doc.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Update local awareness when role, name, or active tab changes
  useEffect(() => {
    if (!provider) return;
    provider.awareness.setLocalStateField("user", {
      userId,
      name: userName,
      color: userColor,
      role: (isHost ? "HOST" : "PARTICIPANT") as RoomRole,
      activeTab:
        leftTab === "visualizer"
          ? "visualizer"
          : centerMode === "whiteboard"
            ? "whiteboard"
            : "code",
    });
  }, [provider, userId, userName, userColor, isHost, centerMode, leftTab]);

  // Seed editor text ONLY after Yjs sync completes so joining clients never duplicate existing code
  useEffect(() => {
    if (!ydoc || !activeProblem || !isYjsSynced) return;
    const yText = ydoc.getText("monaco");
    const yMeta = ydoc.getMap<unknown>("roomMeta");
    if (yText.length === 0 && !yMeta.get("initialized")) {
      const starter =
        activeProblem.starterCode[language] ?? LANGUAGES[language].defaultTemplate;
      ydoc.transact(() => {
        if (yText.length === 0 && !yMeta.get("initialized")) {
          yMeta.set("initialized", true);
          yMeta.set("language", language);
          yMeta.set("problemId", activeProblem.id);
          yText.insert(0, starter);
        }
      });
    }
  }, [ydoc, activeProblem, language, isYjsSynced]);

  const replaceEditorBuffer = useCallback(
    (nextCode: string) => {
      if (!ydoc) return;
      const yText = ydoc.getText("monaco");
      ydoc.transact(() => {
        yText.delete(0, yText.length);
        yText.insert(0, nextCode);
      });
    },
    [ydoc]
  );

  const patchRoomHost = async (payload: Record<string, unknown>) => {
    if (!isHost || !hostSecret) return;
    await fetch(`${getApiBaseUrl()}/api/rooms/${encodeURIComponent(roomId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-host-secret": hostSecret,
      },
      body: JSON.stringify(payload),
    }).catch(() => {});
  };

  const handleLanguageChange = (nextLang: LanguageId) => {
    setLanguage(nextLang);
    if (ydoc) {
      const yMeta = ydoc.getMap("roomMeta");
      yMeta.set("language", nextLang);
    }
    const starter =
      activeProblem?.starterCode?.[nextLang] ?? LANGUAGES[nextLang].defaultTemplate;
    replaceEditorBuffer(starter);
    if (isHost) {
      void patchRoomHost({ activeLanguage: nextLang });
    }
  };

  const handleProblemSwitch = (problemId: string) => {
    if (!isHost) return;
    const next = problems.find((p) => p.id === problemId);
    if (!next) return;
    setActiveProblem(next);
    setCustomStdin(next.testCases?.[0]?.input ?? "");
    setExecResult(null);
    if (ydoc) {
      const yMeta = ydoc.getMap("roomMeta");
      yMeta.set("problemId", next.id);
    }
    const starter = next.starterCode[language] ?? LANGUAGES[language].defaultTemplate;
    replaceEditorBuffer(starter);
    void patchRoomHost({ activeProblemId: next.id });
  };

  const handleToggleLock = () => {
    if (!isHost) return;
    const next = !isLocked;
    setIsLocked(next);
    ydoc?.getMap("roomMeta").set("isLocked", next);
    void patchRoomHost({ isLocked: next });
  };

  const handleToggleHints = () => {
    if (!isHost) return;
    const next = !hintsVisible;
    setHintsVisible(next);
    ydoc?.getMap("roomMeta").set("hintsVisible", next);
    void patchRoomHost({ hintsVisible: next });
  };

  const executeCode = async (mode: "run" | "submit" | "custom") => {
    const code = ydoc ? ydoc.getText("monaco").toString() : currentCode;
    setExecuting(true);
    setExecError(null);
    setConsoleTab(mode === "custom" ? "logs" : "results");

    try {
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId,
          language,
          sourceCode: code,
          stdin: customStdin,
          problemId: activeProblem?.id,
          mode,
          userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExecError(data.error || `Execution failed (${res.status})`);
        setExecResult(null);
      } else {
        setExecResult(data as ExecutionResponse);
      }
    } catch (err) {
      setExecError(err instanceof Error ? err.message : "Network error");
    } finally {
      setExecuting(false);
    }
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ydoc || !chatInput.trim()) return;
    const yChat = ydoc.getArray<ChatMessage>("chat");
    yChat.push([
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: userId,
        senderName: userName,
        senderRole: isHost ? "HOST" : "PARTICIPANT",
        senderColor: userColor,
        content: chatInput.trim(),
        timestamp: Date.now(),
      },
    ]);
    setChatInput("");
  };

  const copyRoomUrl = async () => {
    const url = `${window.location.origin}/room/${roomId}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60)
      .toString()
      .padStart(2, "0");
    const s = (totalSec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const statusBadge = useMemo(() => {
    if (wsStatus === "connected") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
          <Wifi className="w-3 h-3" /> Live
        </span>
      );
    }
    if (wsStatus === "connecting") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
          <Wifi className="w-3 h-3 animate-pulse" /> Syncing
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-rose-400">
        <WifiOff className="w-3 h-3" /> Reconnecting
      </span>
    );
  }, [wsStatus]);

  const editorReadOnly = isLocked && !isHost;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-background text-foreground">
      {/* Top Navbar */}
      <header className="h-12 shrink-0 border-b border-border bg-card/90 backdrop-blur px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-1.5 font-bold text-sm tracking-tight text-foreground hover:opacity-80 shrink-0"
          >
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white text-xs font-mono">
              {"</>"}
            </div>
            <span className="hidden sm:inline">CodeSync</span>
          </Link>

          <button
            type="button"
            onClick={copyRoomUrl}
            className="flex items-center gap-1.5 rounded-md border border-border bg-muted/60 hover:bg-muted px-2 py-1 text-xs font-mono text-foreground transition"
            title="Copy room invite link"
          >
            <span className="truncate max-w-[110px]">{roomId}</span>
            {copied ? (
              <Check className="w-3 h-3 text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3 text-muted-foreground" />
            )}
          </button>

          <Badge variant={isHost ? "host" : "outline"}>
            <Shield className="w-3 h-3" />
            {isHost ? "Host" : "Candidate"}
          </Badge>

          {statusBadge}
        </div>

        {/* Center Execution & Language Controls */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Language selector"
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as LanguageId)}
            className="h-8 rounded-md border border-border bg-slate-900 text-slate-100 px-2.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
          >
            {LANGUAGE_LIST.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>

          <Button
            variant="success"
            size="md"
            disabled={executing}
            onClick={() =>
              void executeCode(consoleTab === "custom" ? "custom" : "run")
            }
          >
            <Play className="w-3.5 h-3.5" />
            {executing ? "Running..." : consoleTab === "custom" ? "Run Stdin" : "Run"}
          </Button>

          <Button
            variant="default"
            size="md"
            disabled={executing || !activeProblem}
            onClick={() => void executeCode("submit")}
          >
            <Send className="w-3.5 h-3.5" />
            Submit
          </Button>
        </div>

        {/* Right Collaboration & Tools Controls */}
        <div className="flex items-center gap-1.5">
          {/* Active Peer Avatars */}
          <div className="hidden md:flex items-center -space-x-1.5 mr-1">
            {peers.slice(0, 5).map((p) => (
              <div
                key={p.clientId}
                title={`${p.name} (${p.role}) · ${p.activeTab}`}
                style={{ borderColor: p.color, backgroundColor: `${p.color}22` }}
                className="w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-bold text-slate-100"
              >
                {p.name.slice(0, 2).toUpperCase()}
              </div>
            ))}
            {peers.length > 5 && (
              <div className="w-7 h-7 rounded-full border border-border bg-muted flex items-center justify-center text-[10px]">
                +{peers.length - 5}
              </div>
            )}
          </div>

          {/* Stopwatch */}
          <div className="hidden lg:flex items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-1 text-xs font-mono">
            <Timer className="w-3.5 h-3.5 text-sky-400" />
            <span>{formatTimer(timerSeconds)}</span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="text-muted-foreground hover:text-foreground ml-1"
              title={timerRunning ? "Pause timer" : "Start timer"}
            >
              {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(0);
              }}
              className="text-muted-foreground hover:text-foreground"
              title="Reset timer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {isHost && (
            <Button
              size="sm"
              variant={isLocked ? "destructive" : "outline"}
              onClick={handleToggleLock}
              title="Lock/unlock candidate editor"
            >
              {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{isLocked ? "Locked" : "Lock"}</span>
            </Button>
          )}

          <Button
            size="sm"
            variant={centerMode !== "code" ? "default" : "outline"}
            onClick={() =>
              setCenterMode((m) =>
                m === "code" ? "split" : m === "split" ? "whiteboard" : "code"
              )
            }
            title="Cycle Code / Split / Excalidraw Whiteboard"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">
              {centerMode === "code"
                ? "Whiteboard"
                : centerMode === "split"
                  ? "Split View"
                  : "Canvas Only"}
            </span>
          </Button>

          <Button
            size="sm"
            variant={webrtcOpen ? "default" : "outline"}
            onClick={() => setWebrtcOpen((o) => !o)}
            title="Toggle P2P Audio/Video"
          >
            <Video className="w-3.5 h-3.5" />
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setPlaybackOpen(true)}
            title="Session Time-Travel Playback"
          >
            <History className="w-3.5 h-3.5" />
          </Button>

          <Button
            size="icon"
            variant="ghost"
            onClick={() => setThemeMode((t) => (t === "dark" ? "light" : "dark"))}
            title="Toggle dark/light theme"
          >
            {themeMode === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </Button>
        </div>
      </header>

      {/* Resizable 3-Pane Split Workspace */}
      <div className="flex-1 min-h-0">
        <PanelGroup direction="horizontal" autoSaveId="codesync-3pane">
          {/* LEFT PANE: Problem Statement, Hints/Editorial, DSA Visualizer */}
          <Panel defaultSize={29} minSize={20} className="flex flex-col bg-card/40">
            <div className="h-9 shrink-0 border-b border-border px-2 flex items-center justify-between gap-1">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: "problem", label: "Problem" },
                    { id: "hints", label: "Hints" },
                    { id: "visualizer", label: "Visualizer" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLeftTab(t.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                      leftTab === t.id
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {isHost && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCustomModalOpen(true)}
                  className="h-6 px-2 text-[11px]"
                >
                  <Plus className="w-3 h-3" /> Custom
                </Button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingRoom ? (
                <div className="p-4 text-xs text-muted-foreground">Loading room & DSA bank...</div>
              ) : leftTab === "problem" && activeProblem ? (
                <div className="p-4 space-y-4">
                  {isHost && (
                    <select
                      aria-label="Problem selector"
                      value={activeProblem.id}
                      onChange={(e) => handleProblemSwitch(e.target.value)}
                      className="w-full rounded-md border border-border bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      {problems.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.difficulty})
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h1 className="text-base font-bold text-foreground">
                        {activeProblem.title}
                      </h1>
                      <Badge
                        variant={
                          activeProblem.difficulty === "EASY"
                            ? "easy"
                            : activeProblem.difficulty === "HARD"
                              ? "hard"
                              : "medium"
                        }
                      >
                        {activeProblem.difficulty}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeProblem.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <MarkdownRenderer content={activeProblem.description} />

                  {/* Sample Test Cases */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Examples
                    </h3>
                    {activeProblem.testCases
                      .filter((tc) => !tc.isHidden)
                      .map((tc, i) => (
                        <div
                          key={tc.id}
                          className="rounded-lg border border-border bg-slate-950/70 p-2.5 text-xs font-mono space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Example {i + 1}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomStdin(tc.input);
                                setLeftTab("visualizer");
                              }}
                              className="text-sky-400 hover:underline font-sans"
                            >
                              Visualize Input
                            </button>
                          </div>
                          <div>
                            <span className="text-slate-500">Input: </span>
                            <pre className="inline whitespace-pre-wrap text-slate-200">{tc.input}</pre>
                          </div>
                          <div>
                            <span className="text-slate-500">Output: </span>
                            <span className="text-emerald-300">{tc.expectedOutput}</span>
                          </div>
                          {tc.explanation && (
                            <div className="text-slate-400 font-sans text-[11px]">
                              Explanation: {tc.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>

                  {/* Constraints */}
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Constraints
                    </h3>
                    <MarkdownRenderer content={activeProblem.constraints} />
                  </div>
                </div>
              ) : leftTab === "hints" && activeProblem ? (
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Editorial & Hints</h2>
                    {isHost && (
                      <Button size="sm" variant="outline" onClick={handleToggleHints}>
                        {hintsVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hide from Candidate
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Reveal to Candidate
                          </>
                        )}
                      </Button>
                    )}
                  </div>

                  {!hintsVisible && !isHost ? (
                    <div className="rounded-lg border border-border bg-slate-950/60 p-4 text-xs text-muted-foreground text-center">
                      Hints and editorial are hidden by the Host during this interview.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {!hintsVisible && isHost && (
                        <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-300">
                          Host Preview Only — currently hidden from candidates.
                        </div>
                      )}
                      {activeProblem.hints.map((h, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-border bg-slate-950/70 p-3 text-xs text-slate-300"
                        >
                          <strong className="text-sky-300">Hint {i + 1}: </strong>
                          {h}
                        </div>
                      ))}
                      {activeProblem.editorial && (
                        <div className="rounded-lg border border-border bg-slate-950/70 p-3 space-y-2">
                          <h3 className="text-xs font-semibold text-emerald-300">
                            Optimal Approach
                          </h3>
                          <MarkdownRenderer content={activeProblem.editorial} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <DsaVisualizer
                  key={activeProblem?.id || "viz"}
                  initialInput={
                    customStdin || activeProblem?.testCases?.[0]?.input || "[3,9,20,null,null,15,7]"
                  }
                />
              )}
            </div>
          </Panel>

          <PanelResizeHandle className="w-1 bg-border hover:bg-sky-500/70 transition-colors cursor-col-resize" />

          {/* CENTER PANE: Full-Height Monaco Editor + Excalidraw Whiteboard */}
          <Panel defaultSize={44} minSize={28} className="flex flex-col">
            <div className="h-9 shrink-0 border-b border-border bg-card/70 px-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCenterMode("code")}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
                    centerMode === "code" ? "bg-muted text-foreground font-medium" : "text-muted-foreground"
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" /> Code
                </button>
                <button
                  type="button"
                  onClick={() => setCenterMode("split")}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
                    centerMode === "split" ? "bg-muted text-foreground font-medium" : "text-muted-foreground"
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" /> Split
                </button>
                <button
                  type="button"
                  onClick={() => setCenterMode("whiteboard")}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs ${
                    centerMode === "whiteboard" ? "bg-muted text-foreground font-medium" : "text-muted-foreground"
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" /> Whiteboard
                </button>
              </div>

              {centerMode !== "whiteboard" && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded border border-border overflow-hidden">
                    {(["standard", "vim", "emacs"] as const).map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => setKeybinding(kb)}
                        className={`px-2 py-0.5 text-[11px] capitalize ${
                          keybinding === kb
                            ? "bg-sky-600 text-white"
                            : "bg-transparent text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {kb}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 border border-border rounded px-1.5 py-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setFontSize((f) => Math.max(11, f - 1))}
                      className="px-1 hover:text-sky-400"
                    >
                      A-
                    </button>
                    <span className="font-mono text-muted-foreground">{fontSize}</span>
                    <button
                      type="button"
                      onClick={() => setFontSize((f) => Math.min(22, f + 1))}
                      className="px-1 hover:text-sky-400"
                    >
                      A+
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 flex">
              {centerMode === "code" && (
                <div className="flex-1 min-w-0">
                  <CollaborativeEditor
                    ydoc={ydoc}
                    provider={provider}
                    language={language}
                    themeMode={themeMode}
                    keybinding={keybinding}
                    fontSize={fontSize}
                    readOnly={editorReadOnly}
                    onCodeChange={setCurrentCode}
                  />
                </div>
              )}

              {centerMode === "whiteboard" && (
                <div className="flex-1 min-w-0">
                  <CollaborativeWhiteboard ydoc={ydoc} themeMode={themeMode} />
                </div>
              )}

              {centerMode === "split" && (
                <PanelGroup direction="vertical">
                  <Panel defaultSize={55} minSize={25}>
                    <CollaborativeEditor
                      ydoc={ydoc}
                      provider={provider}
                      language={language}
                      themeMode={themeMode}
                      keybinding={keybinding}
                      fontSize={fontSize}
                      readOnly={editorReadOnly}
                      onCodeChange={setCurrentCode}
                    />
                  </Panel>
                  <PanelResizeHandle className="h-1 bg-border hover:bg-sky-500/70 transition-colors cursor-row-resize" />
                  <Panel defaultSize={45} minSize={25}>
                    <CollaborativeWhiteboard ydoc={ydoc} themeMode={themeMode} />
                  </Panel>
                </PanelGroup>
              )}
            </div>
          </Panel>

          <PanelResizeHandle className="w-1 bg-border hover:bg-sky-500/70 transition-colors cursor-col-resize" />

          {/* RIGHT PANE: Tabbed Console (Custom Input, Test Results, Logs) + Live Room Chat */}
          <Panel defaultSize={27} minSize={20}>
            <PanelGroup direction="vertical" autoSaveId="codesync-right-split">
              {/* Top: Execution Console */}
              <Panel defaultSize={58} minSize={25} className="flex flex-col bg-card/40">
                <div className="h-9 shrink-0 border-b border-border px-2 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: "results", label: "Test Results" },
                        { id: "custom", label: "Custom Input" },
                        { id: "logs", label: "Logs" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setConsoleTab(t.id)}
                        className={`px-2 py-1 rounded text-xs font-medium transition ${
                          consoleTab === t.id
                            ? "bg-muted text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {execResult && (
                    <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
                      <Cpu className="w-3 h-3" /> {execResult.provider}
                    </span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3 text-xs space-y-3">
                  {execError && (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{execError}</span>
                    </div>
                  )}

                  {consoleTab === "custom" ? (
                    <div className="space-y-2 h-full flex flex-col">
                      <label className="text-[11px] text-muted-foreground font-medium">
                        Custom Stdin (click &ldquo;Run Stdin&rdquo; to execute with this input)
                      </label>
                      <textarea
                        value={customStdin}
                        onChange={(e) => setCustomStdin(e.target.value)}
                        rows={7}
                        placeholder="Enter stdin here..."
                        className="w-full flex-1 rounded-md border border-border bg-slate-950 p-2.5 font-mono text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      />
                    </div>
                  ) : consoleTab === "logs" ? (
                    <div className="space-y-2 font-mono text-xs">
                      {!execResult ? (
                        <p className="text-muted-foreground font-sans">
                          Run code to inspect stdout, stderr, and compiler logs.
                        </p>
                      ) : execResult.customOutput ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Status: <strong className="text-slate-100">{execResult.customOutput.statusDescription}</strong></span>
                            <span>{execResult.customOutput.timeMs} ms · {execResult.customOutput.memoryKb} KB</span>
                          </div>
                          {execResult.customOutput.compileOutput && (
                            <div className="rounded bg-rose-950/50 border border-rose-500/30 p-2 text-rose-300 whitespace-pre-wrap">
                              {execResult.customOutput.compileOutput}
                            </div>
                          )}
                          {execResult.customOutput.stderr && (
                            <div className="rounded bg-amber-950/40 border border-amber-500/30 p-2 text-amber-300 whitespace-pre-wrap">
                              {execResult.customOutput.stderr}
                            </div>
                          )}
                          <div className="rounded bg-slate-950 border border-border p-2 text-emerald-300 whitespace-pre-wrap">
                            {execResult.customOutput.stdout || "(empty stdout)"}
                          </div>
                        </div>
                      ) : (
                        execResult.results.map((r, i) => (
                          <div key={r.testCaseId} className="rounded border border-border bg-slate-950 p-2 space-y-1">
                            <div className="text-[11px] text-slate-400">
                              Case #{i + 1} · {r.status} · {r.timeMs}ms
                            </div>
                            {r.compileOutput && <pre className="text-rose-300 whitespace-pre-wrap">{r.compileOutput}</pre>}
                            {r.stderr && <pre className="text-amber-300 whitespace-pre-wrap">{r.stderr}</pre>}
                            {r.actualOutput && <pre className="text-slate-200 whitespace-pre-wrap">{r.actualOutput}</pre>}
                          </div>
                        ))
                      )}
                    </div>
                  ) : !execResult ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground gap-2 py-8">
                      <Terminal className="w-6 h-6 opacity-50" />
                      <p>Click <strong className="text-emerald-400">Run</strong> to test sample cases or <strong className="text-sky-400">Submit</strong> to run hidden suites.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Summary Header */}
                      <div
                        className={`rounded-lg border p-2.5 flex items-center justify-between ${
                          execResult.overallStatus === "ACCEPTED" || execResult.overallStatus === "EXECUTED"
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                            : "border-rose-500/35 bg-rose-500/10 text-rose-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          {execResult.overallStatus === "ACCEPTED" || execResult.overallStatus === "EXECUTED" ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <XCircle className="w-4 h-4" />
                          )}
                          <span>{execResult.overallStatus.replace(/_/g, " ")}</span>
                        </div>
                        <span className="font-mono text-[11px]">
                          {execResult.passedCount}/{execResult.totalCount} · {execResult.maxTimeMs}ms · {execResult.maxMemoryKb}KB
                        </span>
                      </div>

                      {execResult.results.map((r, i) => (
                        <div
                          key={r.testCaseId}
                          className="rounded-lg border border-border bg-slate-950/75 p-2.5 space-y-1.5 font-mono text-[11px]"
                        >
                          <div className="flex items-center justify-between">
                            <span className={r.passed ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                              {r.passed ? "✓" : "✗"} Case {i + 1} {r.isHidden ? "(Hidden)" : ""}
                            </span>
                            <span className="text-slate-400">
                              {r.timeMs}ms · {r.memoryKb}KB
                            </span>
                          </div>
                          {!r.isHidden && (
                            <>
                              <div className="text-slate-400">
                                Input: <span className="text-slate-200">{r.input.replace(/\n/g, " ↵ ")}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2 pt-1">
                                <div className="rounded bg-slate-900 p-1.5 border border-slate-800">
                                  <div className="text-[10px] text-slate-500 mb-0.5">Expected</div>
                                  <div className="text-emerald-300 break-all">{r.expectedOutput}</div>
                                </div>
                                <div className="rounded bg-slate-900 p-1.5 border border-slate-800">
                                  <div className="text-[10px] text-slate-500 mb-0.5">Actual</div>
                                  <div className={`${r.passed ? "text-emerald-300" : "text-rose-300"} break-all`}>
                                    {r.actualOutput.trim() || "(empty)"}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                          {(r.compileOutput || r.stderr) && (
                            <pre className="mt-1 rounded bg-rose-950/50 border border-rose-500/30 p-1.5 text-rose-300 whitespace-pre-wrap">
                              {r.compileOutput || r.stderr}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Panel>

              <PanelResizeHandle className="h-1 bg-border hover:bg-sky-500/70 transition-colors cursor-row-resize" />

              {/* Bottom: Live Room Chat */}
              <Panel defaultSize={42} minSize={22} className="flex flex-col bg-card/50">
                <div className="h-8 shrink-0 border-b border-border px-3 flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                    Room Chat
                  </span>
                  <span className="text-[11px] text-muted-foreground">{peers.length} online</span>
                </div>

                <div className="flex-1 overflow-y-auto p-2.5 space-y-2 text-xs">
                  {chatMessages.length === 0 ? (
                    <p className="text-center text-muted-foreground text-[11px] py-4">
                      Discuss complexity or paste ```code``` snippets here.
                    </p>
                  ) : (
                    chatMessages.map((msg) => (
                      <div key={msg.id} className="rounded-lg border border-border/70 bg-slate-950/60 p-2 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold flex items-center gap-1" style={{ color: msg.senderColor }}>
                            {msg.senderName}
                            {msg.senderRole === "HOST" && (
                              <span className="px-1 rounded bg-violet-500/20 text-violet-300">HOST</span>
                            )}
                          </span>
                          <span className="text-slate-500">
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <MarkdownRenderer content={msg.content} className="text-xs" />
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={sendChat} className="p-2 border-t border-border flex gap-1.5">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Message or ```code```..."
                    className="flex-1 rounded-md border border-border bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <Button type="submit" size="sm">
                    Send
                  </Button>
                </form>
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>

      {/* Overlays & Modals */}
      <WebRtcPanel
        roomId={roomId}
        peerId={userId}
        userName={userName}
        enabled={webrtcOpen}
        onClose={() => setWebrtcOpen(false)}
      />

      <PlaybackModal
        roomId={roomId}
        isOpen={playbackOpen}
        isHost={isHost}
        onClose={() => setPlaybackOpen(false)}
      />

      <CustomProblemModal
        roomId={roomId}
        hostSecret={hostSecret}
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onCreated={(created) => {
          setProblems((prev) => [...prev, created]);
          setActiveProblem(created);
          setCustomStdin(created.testCases?.[0]?.input ?? "");
          if (ydoc) {
            ydoc.getMap("roomMeta").set("problemId", created.id);
          }
          const starter =
            created.starterCode[language] ?? LANGUAGES[language].defaultTemplate;
          replaceEditorBuffer(starter);
          void patchRoomHost({ activeProblemId: created.id });
        }}
      />
    </div>
  );
}
