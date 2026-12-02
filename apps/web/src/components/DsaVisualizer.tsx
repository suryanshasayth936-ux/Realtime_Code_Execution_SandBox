"use client";

import React, { useEffect, useMemo, useState } from "react";
import { GitBranch, List, Share2, Grid3X3, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type VisualizerMode = "auto" | "array" | "tree" | "linked-list" | "graph" | "grid";

interface DsaVisualizerProps {
  initialInput?: string;
}

interface TreeNodePos {
  val: string;
  x: number;
  y: number;
  left?: TreeNodePos;
  right?: TreeNodePos;
}

function tryParseJson(raw: string): unknown {
  const firstLine = raw.trim().split(/\r?\n/)[0]?.trim() ?? "";
  try {
    return JSON.parse(raw.trim());
  } catch {
    try {
      return JSON.parse(firstLine);
    } catch {
      // Also check second line (e.g. Course Schedule: line1=n, line2=edges)
      const lines = raw.trim().split(/\r?\n/);
      if (lines.length >= 2) {
        try {
          return JSON.parse(lines[1].trim());
        } catch {
          return null;
        }
      }
      return null;
    }
  }
}

function detectMode(raw: string, parsed: unknown): Exclude<VisualizerMode, "auto"> {
  if (/->/.test(raw)) return "linked-list";
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return "array";
    if (Array.isArray(parsed[0])) {
      const firstRow = parsed[0] as unknown[];
      if (firstRow.length === 2 && typeof firstRow[0] === "number" && typeof firstRow[1] === "number") {
        // Could be edges or intervals; if > 2 rows with small ints, graph is very nice
        return parsed.length <= 12 ? "graph" : "grid";
      }
      return "grid";
    }
    if (parsed.some((x) => x === null)) return "tree";
    return "array";
  }
  if (parsed && typeof parsed === "object") {
    return "graph";
  }
  return "array";
}

function buildTreePositions(arr: (number | string | null)[]): {
  nodes: { id: number; val: string; x: number; y: number }[];
  edges: { x1: number; y1: number; x2: number; y2: number }[];
} {
  if (!arr.length || arr[0] === null) return { nodes: [], edges: [] };

  interface RawNode {
    idx: number;
    val: string;
    depth: number;
    left?: RawNode;
    right?: RawNode;
  }

  const root: RawNode = { idx: 0, val: String(arr[0]), depth: 0 };
  const q: RawNode[] = [root];
  let i = 1;
  let counter = 1;

  while (q.length && i < arr.length) {
    const cur = q.shift()!;
    if (i < arr.length && arr[i] !== null && arr[i] !== undefined) {
      cur.left = { idx: counter++, val: String(arr[i]), depth: cur.depth + 1 };
      q.push(cur.left);
    }
    i++;
    if (i < arr.length && arr[i] !== null && arr[i] !== undefined) {
      cur.right = { idx: counter++, val: String(arr[i]), depth: cur.depth + 1 };
      q.push(cur.right);
    }
    i++;
  }

  const nodes: { id: number; val: string; x: number; y: number }[] = [];
  const edges: { x1: number; y1: number; x2: number; y2: number }[] = [];
  let xCursor = 0;

  function assignPos(node: RawNode): { x: number; y: number } {
    let leftPos: { x: number; y: number } | undefined;
    let rightPos: { x: number; y: number } | undefined;
    if (node.left) leftPos = assignPos(node.left);
    const myX = 50 + xCursor * 56;
    const myY = 42 + node.depth * 68;
    xCursor++;
    if (node.right) rightPos = assignPos(node.right);

    nodes.push({ id: node.idx, val: node.val, x: myX, y: myY });
    if (leftPos) edges.push({ x1: myX, y1: myY, x2: leftPos.x, y2: leftPos.y });
    if (rightPos) edges.push({ x1: myX, y1: myY, x2: rightPos.x, y2: rightPos.y });
    return { x: myX, y: myY };
  }

  assignPos(root);
  return { nodes, edges };
}

export function DsaVisualizer({ initialInput = "[3,9,20,null,null,15,7]" }: DsaVisualizerProps) {
  const [rawInput, setRawInput] = useState(initialInput);
  const [mode, setMode] = useState<VisualizerMode>("auto");

  useEffect(() => {
    if (initialInput) {
      setRawInput(initialInput);
    }
  }, [initialInput]);

  const parsed = useMemo(() => tryParseJson(rawInput), [rawInput]);
  const activeMode = useMemo(
    () => (mode === "auto" ? detectMode(rawInput, parsed) : mode),
    [mode, rawInput, parsed]
  );

  const presets = [
    { label: "Binary Tree", value: "[3,9,20,null,null,15,7]" },
    { label: "Array", value: "[2,7,11,15,21,34]" },
    { label: "Linked List", value: "1 -> 4 -> 9 -> 16 -> 25" },
    { label: "Graph Edges", value: "[[0,1],[0,2],[1,3],[2,3],[3,4]]" },
    { label: "2D Grid", value: '[["1","1","0","0"],["1","0","0","1"],["0","0","1","1"]]' },
  ];

  const renderDiagram = () => {
    if (activeMode === "linked-list") {
      const items = Array.isArray(parsed)
        ? parsed.map(String)
        : rawInput
            .split(/->|,|\s+/)
            .map((s) => s.trim())
            .filter(Boolean);
      if (items.length === 0) {
        return <p className="text-xs text-slate-400">Enter values like 1 -&gt; 2 -&gt; 3 or [1,2,3].</p>;
      }
      return (
        <div className="flex flex-wrap items-center gap-2 p-3">
          {items.map((val, idx) => (
            <React.Fragment key={idx}>
              <div className="flex items-center rounded-lg border border-sky-500/40 bg-slate-900/90 overflow-hidden shadow-sm">
                <span className="px-3 py-2 text-xs font-mono font-semibold text-sky-300">
                  {val}
                </span>
                <span className="px-2 py-2 text-[10px] font-mono bg-slate-800 text-slate-400 border-l border-slate-700">
                  next
                </span>
              </div>
              {idx < items.length - 1 ? (
                <ArrowRight className="w-4 h-4 text-sky-400 shrink-0" />
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500">
                  <ArrowRight className="w-4 h-4 text-slate-600" />
                  <span>null</span>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      );
    }

    if (activeMode === "array") {
      const arr = Array.isArray(parsed) ? parsed : [];
      if (!arr.length) {
        return <p className="text-xs text-slate-400">Provide a JSON array such as [2,7,11,15].</p>;
      }
      return (
        <div className="flex flex-wrap gap-1.5 p-3">
          {arr.map((val, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center rounded-md border border-emerald-500/35 bg-slate-900/90 min-w-[44px]"
            >
              <span className="px-2.5 py-1.5 text-xs font-mono font-semibold text-emerald-300">
                {JSON.stringify(val)}
              </span>
              <span className="w-full text-center text-[10px] font-mono bg-slate-800/80 text-slate-400 border-t border-slate-800 py-0.5">
                i={idx}
              </span>
            </div>
          ))}
        </div>
      );
    }

    if (activeMode === "grid") {
      const matrix = Array.isArray(parsed) && Array.isArray(parsed[0]) ? (parsed as unknown[][]) : [];
      if (!matrix.length) {
        return <p className="text-xs text-slate-400">Provide a 2D JSON matrix.</p>;
      }
      return (
        <div className="overflow-auto p-3">
          <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${matrix[0].length}, minmax(34px, auto))` }}>
            {matrix.flatMap((row, r) =>
              row.map((cell, c) => {
                const isActive = String(cell) === "1" || String(cell) === "true";
                return (
                  <div
                    key={`${r}-${c}`}
                    title={`(${r}, ${c})`}
                    className={`h-8 min-w-[34px] px-1.5 flex items-center justify-center rounded border text-xs font-mono ${
                      isActive
                        ? "bg-sky-500/20 border-sky-500/50 text-sky-300 font-semibold"
                        : "bg-slate-900/80 border-slate-800 text-slate-400"
                    }`}
                  >
                    {String(cell)}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    if (activeMode === "tree") {
      const arr = Array.isArray(parsed) ? (parsed as (number | string | null)[]) : [];
      const { nodes, edges } = buildTreePositions(arr);
      if (!nodes.length) {
        return <p className="text-xs text-slate-400">Provide a level-order tree array like [3,9,20,null,null,15,7].</p>;
      }
      const maxX = Math.max(...nodes.map((n) => n.x)) + 50;
      const maxY = Math.max(...nodes.map((n) => n.y)) + 45;
      return (
        <div className="overflow-auto p-2">
          <svg
            viewBox={`0 0 ${Math.max(280, maxX)} ${Math.max(180, maxY)}`}
            className="w-full min-h-[210px] max-h-[340px]"
          >
            {edges.map((e, idx) => (
              <line
                key={idx}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="#475569"
                strokeWidth={2}
              />
            ))}
            {nodes.map((n) => (
              <g key={n.id} className="cursor-pointer">
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={18}
                  fill="#0f172a"
                  stroke="#38bdf8"
                  strokeWidth={2}
                />
                <text
                  x={n.x}
                  y={n.y + 4}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="12"
                  fontFamily="monospace"
                  fontWeight="600"
                >
                  {n.val}
                </text>
              </g>
            ))}
          </svg>
        </div>
      );
    }

    // Graph / Adjacency list
    const nodeSet = new Set<string>();
    const edgeList: [string, string][] = [];
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (Array.isArray(item) && item.length >= 2) {
          const u = String(item[0]);
          const v = String(item[1]);
          nodeSet.add(u);
          nodeSet.add(v);
          edgeList.push([u, v]);
        }
      }
    } else if (parsed && typeof parsed === "object") {
      for (const [k, vals] of Object.entries(parsed as Record<string, unknown>)) {
        nodeSet.add(k);
        if (Array.isArray(vals)) {
          for (const v of vals) {
            nodeSet.add(String(v));
            edgeList.push([k, String(v)]);
          }
        }
      }
    }

    const nodeList = Array.from(nodeSet);
    if (!nodeList.length) {
      return <p className="text-xs text-slate-400">Provide an edge list [[0,1],[1,2]] or adjacency object {"{\"0\":[1,2]}"}.</p>;
    }
    const cx = 170;
    const cy = 125;
    const radius = 85;
    const coords = new Map<string, { x: number; y: number }>();
    nodeList.forEach((id, i) => {
      const angle = (2 * Math.PI * i) / nodeList.length - Math.PI / 2;
      coords.set(id, {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      });
    });

    return (
      <div className="p-2 overflow-auto">
        <svg viewBox="0 0 340 250" className="w-full min-h-[210px] max-h-[320px]">
          <defs>
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
          </defs>
          {edgeList.map(([u, v], idx) => {
            const p1 = coords.get(u)!;
            const p2 = coords.get(v)!;
            return (
              <line
                key={idx}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#64748b"
                strokeWidth={1.8}
                markerEnd="url(#arrow)"
              />
            );
          })}
          {nodeList.map((id) => {
            const p = coords.get(id)!;
            return (
              <g key={id}>
                <circle cx={p.x} cy={p.y} r={17} fill="#0f172a" stroke="#a78bfa" strokeWidth={2} />
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="12"
                  fontFamily="monospace"
                  fontWeight="600"
                >
                  {id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          Data Structure Visualizer
        </span>
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: "auto", label: "Auto" },
              { id: "array", label: "Array", icon: List },
              { id: "tree", label: "Tree", icon: GitBranch },
              { id: "linked-list", label: "List", icon: ArrowRight },
              { id: "graph", label: "Graph", icon: Share2 },
              { id: "grid", label: "Grid", icon: Grid3X3 },
            ] as const
          ).map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={mode === item.id ? "default" : "outline"}
              onClick={() => setMode(item.id)}
              className="h-6 px-2 text-[11px]"
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setRawInput(p.value);
              setMode("auto");
            }}
            className="px-2 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700/80 transition"
          >
            {p.label}
          </button>
        ))}
      </div>

      <textarea
        value={rawInput}
        onChange={(e) => setRawInput(e.target.value)}
        rows={3}
        placeholder="Paste JSON array, tree [3,9,20,null,null,15,7], graph edges [[0,1],[1,2]], or 1 -> 2 -> 3"
        className="w-full rounded-md border border-border bg-slate-950/90 p-2 font-mono text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
      />

      <div className="rounded-lg border border-border bg-slate-950/70 min-h-[180px]">
        <div className="px-3 py-1.5 border-b border-border flex items-center justify-between text-[11px] text-slate-400">
          <span>Detected Mode: <strong className="text-sky-300 uppercase">{activeMode}</strong></span>
          <span>SVG Interactive View</span>
        </div>
        {renderDiagram()}
      </div>
    </div>
  );
}
