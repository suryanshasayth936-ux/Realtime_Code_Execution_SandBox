"use client";

import React, { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Difficulty, ProblemDTO } from "@codesync/shared";
import { getApiBaseUrl } from "@/lib/utils";

interface CustomProblemModalProps {
  roomId: string;
  hostSecret: string | null;
  isOpen: boolean;
  onClose: () => void;
  onCreated: (problem: ProblemDTO) => void;
}

export function CustomProblemModal({
  roomId,
  hostSecret,
  isOpen,
  onClose,
  onCreated,
}: CustomProblemModalProps) {
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [tagsText, setTagsText] = useState("Arrays, Custom");
  const [description, setDescription] = useState("");
  const [constraints, setConstraints] = useState("- $1 \\le N \\le 10^5$");
  const [testCases, setTestCases] = useState<
    { input: string; expectedOutput: string; isHidden: boolean }[]
  >([{ input: "2 3", expectedOutput: "5", isHidden: false }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/problems`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(hostSecret ? { "x-host-secret": hostSecret } : {}),
        },
        body: JSON.stringify({
          roomId,
          title,
          difficulty,
          tags: tagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          description,
          constraints,
          testCases,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create problem");
      onCreated(data.problem as ProblemDTO);
      onClose();
      setTitle("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save custom problem");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[88vh] rounded-xl border border-border bg-card flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Create / Paste Custom Interview Problem
          </h2>
          <Button type="button" size="icon" variant="ghost" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3 text-xs">
          {error && (
            <div className="rounded bg-rose-500/15 border border-rose-500/30 p-2 text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block mb-1 text-slate-300 font-medium">Problem Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Subarray Sum Equals K"
                className="w-full rounded-md border border-border bg-slate-950 px-3 py-1.5 text-slate-100"
              />
            </div>
            <div>
              <label className="block mb-1 text-slate-300 font-medium">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full rounded-md border border-border bg-slate-950 px-2.5 py-1.5 text-slate-100"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-1 text-slate-300 font-medium">Tags (comma-separated)</label>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="w-full rounded-md border border-border bg-slate-950 px-3 py-1.5 text-slate-100"
            />
          </div>

          <div>
            <label className="block mb-1 text-slate-300 font-medium">
              Description (Markdown & LaTeX supported, e.g. $O(N \log N)$)
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem statement and stdin/stdout format..."
              className="w-full rounded-md border border-border bg-slate-950 px-3 py-2 text-slate-100 font-mono"
            />
          </div>

          <div>
            <label className="block mb-1 text-slate-300 font-medium">Constraints</label>
            <textarea
              rows={2}
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              className="w-full rounded-md border border-border bg-slate-950 px-3 py-1.5 text-slate-100 font-mono"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-slate-300 font-medium">Test Cases (stdin / expected stdout)</label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setTestCases((prev) => [
                    ...prev,
                    { input: "", expectedOutput: "", isHidden: false },
                  ])
                }
              >
                <Plus className="w-3 h-3" /> Add Case
              </Button>
            </div>

            {testCases.map((tc, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-start rounded-md border border-border bg-slate-950/70 p-2"
              >
                <textarea
                  rows={2}
                  placeholder="stdin"
                  value={tc.input}
                  onChange={(e) => {
                    const copy = [...testCases];
                    copy[idx].input = e.target.value;
                    setTestCases(copy);
                  }}
                  className="col-span-5 rounded border border-slate-800 bg-slate-900 p-1.5 font-mono text-[11px]"
                />
                <textarea
                  rows={2}
                  placeholder="expected stdout"
                  value={tc.expectedOutput}
                  onChange={(e) => {
                    const copy = [...testCases];
                    copy[idx].expectedOutput = e.target.value;
                    setTestCases(copy);
                  }}
                  className="col-span-5 rounded border border-slate-800 bg-slate-900 p-1.5 font-mono text-[11px]"
                />
                <div className="col-span-2 flex flex-col gap-1 items-end">
                  <label className="flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tc.isHidden}
                      onChange={(e) => {
                        const copy = [...testCases];
                        copy[idx].isHidden = e.target.checked;
                        setTestCases(copy);
                      }}
                    />
                    Hidden
                  </label>
                  {testCases.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setTestCases((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-400 hover:text-rose-300 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-border flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Save & Activate Problem"}
          </Button>
        </div>
      </form>
    </div>
  );
}
