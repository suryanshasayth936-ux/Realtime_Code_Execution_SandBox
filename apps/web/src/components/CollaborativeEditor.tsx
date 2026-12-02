"use client";

import React, { useEffect, useRef, useState } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import type * as monacoType from "monaco-editor";
import type * as Y from "yjs";
import type { WebsocketProvider } from "y-websocket";
import type { KeybindingMode, LanguageId } from "@codesync/shared";
import { LANGUAGES } from "@codesync/shared";
import { Lock } from "lucide-react";

interface CollaborativeEditorProps {
  ydoc: Y.Doc | null;
  provider: WebsocketProvider | null;
  language: LanguageId;
  themeMode: "dark" | "light";
  keybinding: KeybindingMode;
  fontSize: number;
  readOnly: boolean;
  onCodeChange?: (code: string) => void;
}

export function CollaborativeEditor({
  ydoc,
  provider,
  language,
  themeMode,
  keybinding,
  fontSize,
  readOnly,
  onCodeChange,
}: CollaborativeEditorProps) {
  const editorRef = useRef<monacoType.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof monacoType | null>(null);
  const bindingRef = useRef<{ destroy: () => void } | null>(null);
  const vimAdapterRef = useRef<{ dispose: () => void } | null>(null);
  const emacsDisposableRef = useRef<{ dispose: () => void } | null>(null);
  const vimStatusRef = useRef<HTMLDivElement | null>(null);
  const [editorReady, setEditorReady] = useState(false);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditorReady(true);

    // Custom obsidian dark theme
    monaco.editor.defineTheme("codesync-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "64748b", fontStyle: "italic" },
        { token: "keyword", foreground: "7dd3fc" },
        { token: "string", foreground: "86efac" },
        { token: "number", foreground: "fbbf24" },
      ],
      colors: {
        "editor.background": "#090d16",
        "editor.lineHighlightBackground": "#111827",
        "editorLineNumber.foreground": "#475569",
        "editorLineNumber.activeForeground": "#94a3b8",
        "editorCursor.foreground": "#38bdf8",
      },
    });
    monaco.editor.setTheme(themeMode === "dark" ? "codesync-dark" : "light");
  };

  // Update theme when toggled
  useEffect(() => {
    if (!monacoRef.current) return;
    monacoRef.current.editor.setTheme(themeMode === "dark" ? "codesync-dark" : "light");
  }, [themeMode]);

  // Bind Yjs y-monaco + inject live colored remote cursor CSS
  useEffect(() => {
    if (!editorReady || !editorRef.current || !ydoc || !provider) return;

    const editor = editorRef.current;
    const model = editor.getModel();
    if (!model) return;

    let cancelled = false;
    const yText = ydoc.getText("monaco");

    (async () => {
      const { MonacoBinding } = await import("y-monaco");
      if (cancelled) return;

      bindingRef.current?.destroy();
      bindingRef.current = new MonacoBinding(
        yText,
        model,
        new Set([editor]),
        provider.awareness
      );
    })();

    const updateObserver = () => {
      onCodeChange?.(yText.toString());
    };
    yText.observe(updateObserver);
    onCodeChange?.(yText.toString());

    // Inject dynamic CSS for each connected peer's colored cursor & badge
    const styleEl = document.createElement("style");
    styleEl.id = "yjs-remote-cursor-styles";
    document.head.appendChild(styleEl);

    const renderCursorStyles = () => {
      const states = provider.awareness.getStates();
      let css = "";
      states.forEach((state, clientId) => {
        if (clientId === provider.awareness.clientID) return;
        const user = (state as { user?: { name?: string; color?: string } })?.user;
        if (!user) return;
        const color = user.color || "#38bdf8";
        const safeName = (user.name || "Peer").replace(/["\\]/g, "");
        css += `
          .yRemoteSelection-${clientId} {
            background-color: ${color}33 !important;
          }
          .yRemoteSelectionHead-${clientId} {
            border-left: 2px solid ${color} !important;
          }
          .yRemoteSelectionHead-${clientId}::after {
            content: "${safeName}";
            background-color: ${color};
            color: #090d16;
          }
        `;
      });
      styleEl.textContent = css;
    };

    provider.awareness.on("change", renderCursorStyles);
    renderCursorStyles();

    return () => {
      cancelled = true;
      yText.unobserve(updateObserver);
      provider.awareness.off("change", renderCursorStyles);
      styleEl.remove();
      bindingRef.current?.destroy();
      bindingRef.current = null;
    };
  }, [editorReady, ydoc, provider, onCodeChange]);

  // Keybindings: Standard / Vim / Emacs
  useEffect(() => {
    if (!editorReady || !editorRef.current || !monacoRef.current) return;
    const editor = editorRef.current;
    const monaco = monacoRef.current;

    vimAdapterRef.current?.dispose();
    vimAdapterRef.current = null;
    emacsDisposableRef.current?.dispose();
    emacsDisposableRef.current = null;
    if (vimStatusRef.current) vimStatusRef.current.textContent = "";

    let cancelled = false;

    if (keybinding === "vim") {
      (async () => {
        const { initVimMode } = await import("monaco-vim");
        if (cancelled || !vimStatusRef.current) return;
        vimAdapterRef.current = initVimMode(editor, vimStatusRef.current);
      })();
    } else if (keybinding === "emacs") {
      const listener = editor.onKeyDown((e) => {
        if (!e.ctrlKey || e.metaKey || e.altKey) return;
        const code = e.keyCode;
        const trigger = (cmd: string) => {
          e.preventDefault();
          e.stopPropagation();
          editor.trigger("emacs", cmd, null);
        };
        if (code === monaco.KeyCode.KeyA) trigger("cursorHome");
        else if (code === monaco.KeyCode.KeyE) trigger("cursorEnd");
        else if (code === monaco.KeyCode.KeyF) trigger("cursorRight");
        else if (code === monaco.KeyCode.KeyB) trigger("cursorLeft");
        else if (code === monaco.KeyCode.KeyN) trigger("cursorDown");
        else if (code === monaco.KeyCode.KeyP) trigger("cursorUp");
        else if (code === monaco.KeyCode.KeyD) trigger("deleteRight");
        else if (code === monaco.KeyCode.KeyK) trigger("deleteAllRight");
      });
      emacsDisposableRef.current = listener;
      if (vimStatusRef.current) {
        vimStatusRef.current.textContent = "-- EMACS MODE --";
      }
    }

    return () => {
      cancelled = true;
      vimAdapterRef.current?.dispose();
      vimAdapterRef.current = null;
      emacsDisposableRef.current?.dispose();
      emacsDisposableRef.current = null;
    };
  }, [editorReady, keybinding]);

  const monacoLang = LANGUAGES[language]?.monacoLanguage ?? "python";

  return (
    <div
      className={`relative h-full w-full flex flex-col ${
        themeMode === "dark" ? "bg-[#090d16]" : "bg-white"
      }`}
    >
      {readOnly && (
        <div className="z-20 flex items-center justify-center gap-2 bg-amber-500/15 border-b border-amber-500/30 px-3 py-1 text-xs text-amber-300">
          <Lock className="w-3.5 h-3.5" />
          <span>Editor is currently locked by the Host (Read-Only mode)</span>
        </div>
      )}
      <div className="flex-1 min-h-0">
        <Editor
          height="100%"
          language={monacoLang}
          theme={themeMode === "dark" ? "codesync-dark" : "light"}
          onMount={handleMount}
          options={{
            readOnly,
            fontSize,
            fontFamily: "var(--font-jetbrains), JetBrains Mono, monospace",
            fontLigatures: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            padding: { top: 12, bottom: 12 },
            smoothScrolling: true,
            cursorBlinking: "smooth",
            bracketPairColorization: { enabled: true },
          }}
        />
      </div>
      <div
        ref={vimStatusRef}
        className={`px-3 py-0.5 text-[11px] font-mono border-t border-border bg-slate-950 text-slate-400 ${
          keybinding === "standard" ? "hidden" : "block"
        }`}
      />
    </div>
  );
}
