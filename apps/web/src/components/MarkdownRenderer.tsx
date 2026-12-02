"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  return (
    <div className={`text-sm leading-relaxed text-slate-700 dark:text-slate-300 space-y-2.5 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-3 mb-1">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-3 mb-1">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200 mt-3 mb-1">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-950 dark:text-white">{children}</strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-sky-500 pl-3 italic text-slate-600 dark:text-slate-400">
              {children}
            </blockquote>
          ),
          pre: ({ children }) => (
            <pre className="rounded-lg border border-slate-800 bg-slate-950 p-3 overflow-x-auto text-xs font-mono text-slate-200">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children }) => {
            const isBlock = Boolean(codeClassName && /language-/.test(codeClassName));
            if (isBlock) {
              return <code className="font-mono text-xs text-slate-200">{children}</code>;
            }
            return (
              <code className="rounded bg-slate-200/80 dark:bg-slate-800/80 px-1.5 py-0.5 font-mono text-[0.85em] text-sky-700 dark:text-sky-300">
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
