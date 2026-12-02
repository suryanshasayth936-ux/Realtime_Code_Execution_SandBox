"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type * as Y from "yjs";

const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">
        Loading Excalidraw Canvas...
      </div>
    ),
  }
);

interface CollaborativeWhiteboardProps {
  ydoc: Y.Doc | null;
  themeMode: "dark" | "light";
}

interface ExcalidrawElementLike {
  id: string;
  version: number;
  isDeleted?: boolean;
  [key: string]: unknown;
}

export function CollaborativeWhiteboard({
  ydoc,
  themeMode,
}: CollaborativeWhiteboardProps) {
  const [api, setApi] = useState<{
    updateScene: (scene: { elements: unknown[] }) => void;
    getSceneElements: () => readonly ExcalidrawElementLike[];
  } | null>(null);

  const isApplyingRemoteRef = useRef(false);
  const lastVersionHashRef = useRef("");

  // Sync incoming Yjs whiteboard map -> Excalidraw scene
  useEffect(() => {
    if (!ydoc || !api) return;
    const yBoard = ydoc.getMap<ExcalidrawElementLike>("whiteboardElements");

    const applyFromYjs = () => {
      const elements = Array.from(yBoard.values()).filter((el) => !el.isDeleted);
      const hash = elements.map((e) => `${e.id}:${e.version}`).join("|");
      if (hash === lastVersionHashRef.current) return;
      lastVersionHashRef.current = hash;
      isApplyingRemoteRef.current = true;
      api.updateScene({ elements });
      setTimeout(() => {
        isApplyingRemoteRef.current = false;
      }, 20);
    };

    applyFromYjs();
    yBoard.observe(applyFromYjs);
    return () => {
      yBoard.unobserve(applyFromYjs);
    };
  }, [ydoc, api]);

  const handleChange = useCallback(
    (elements: readonly ExcalidrawElementLike[]) => {
      if (!ydoc || isApplyingRemoteRef.current) return;
      const hash = elements
        .filter((e) => !e.isDeleted)
        .map((e) => `${e.id}:${e.version}`)
        .join("|");
      if (hash === lastVersionHashRef.current) return;
      lastVersionHashRef.current = hash;

      const yBoard = ydoc.getMap<ExcalidrawElementLike>("whiteboardElements");
      ydoc.transact(() => {
        const seenIds = new Set<string>();
        for (const el of elements) {
          seenIds.add(el.id);
          const existing = yBoard.get(el.id);
          if (!existing || existing.version !== el.version || existing.isDeleted !== el.isDeleted) {
            yBoard.set(el.id, JSON.parse(JSON.stringify(el)));
          }
        }
        yBoard.forEach((_val, key) => {
          if (!seenIds.has(key)) {
            yBoard.delete(key);
          }
        });
      });
    },
    [ydoc]
  );

  return (
    <div className="h-full w-full relative">
      <Excalidraw
        excalidrawAPI={(excalidrawApi) => setApi(excalidrawApi as unknown as typeof api)}
        onChange={(elements) => handleChange(elements as unknown as ExcalidrawElementLike[])}
        theme={themeMode}
        UIOptions={{
          canvasActions: {
            loadScene: false,
            saveToActiveFile: false,
          },
        }}
      />
    </div>
  );
}
