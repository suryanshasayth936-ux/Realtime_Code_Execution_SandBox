import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PEER_COLORS = [
  "#38bdf8", // sky
  "#34d399", // emerald
  "#f472b6", // pink
  "#fbbf24", // amber
  "#a78bfa", // violet
  "#fb7185", // rose
  "#22d3ee", // cyan
  "#f97316", // orange
];

export function pickPeerColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PEER_COLORS[hash % PEER_COLORS.length];
}

export function generateGuestName(): string {
  const adjectives = ["Swift", "Binary", "Async", "Quantum", "Lambda", "Graph", "Rusty", "Nimble"];
  const nouns = ["Fox", "Falcon", "Solver", "Coder", "Node", "Vertex", "Euler", "Turing"];
  const a = adjectives[Math.floor(Math.random() * adjectives.length)];
  const n = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${a}${n}${num}`;
}

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
    return `${window.location.protocol}//${window.location.hostname}:4000`;
  }
  return process.env.INTERNAL_SERVER_URL || "http://localhost:4000";
}

export function getWsBaseUrl(): string {
  if (typeof window !== "undefined") {
    if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.hostname}:4000`;
  }
  return process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000";
}
