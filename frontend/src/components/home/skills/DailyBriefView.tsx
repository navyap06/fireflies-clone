"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Rss, FileText, Pencil, ArrowUp, ChevronDown, Sparkles, Clock } from "lucide-react";
import { api } from "@/lib/api";
import { AiChatCitation } from "@/types/meeting";
import { useToast } from "@/components/ui/ToastContext";
import { formatTimestamp } from "@/lib/format";

export function DailyBriefView() {
  const { showToast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [briefContent, setBriefContent] = useState<string | null>(null);
  const [citations, setCitations] = useState<AiChatCitation[]>([]);
  const [loading, setLoading] = useState(false);

  const runBrief = async (customPrompt?: string) => {
    const q = (customPrompt ?? prompt).trim() || "Generate my Daily Brief across recent meetings";
    setLoading(true);
    if (!customPrompt) setPrompt("");
    try {
      const res = await api.aiChat({ message: q, tool_key: "daily_brief" });
      setBriefContent(res.reply.content);
      setCitations(res.reply.citations || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to generate brief", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between px-4 sm:px-8 py-6 min-h-[calc(100vh-3.5rem)]">
      {/* Top Pill */}
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] px-3.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs">
        <span className="flex h-4 w-4 items-center justify-center rounded bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/30 text-[#6D4AFF] dark:text-[#A78BFA]">
          <Rss className="h-3 w-3" />
        </span>
        Daily Brief
      </div>

      {/* Main Content */}
      <div className="w-full max-w-2xl my-auto py-8 space-y-8">
        {/* Daily Brief Title Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D4AFF] to-indigo-600 text-white shadow-lg shadow-[#6D4AFF]/25">
              <Rss className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900 dark:text-white">
                Daily Brief
              </h1>
              <button
                type="button"
                onClick={() => runBrief("Generate my Daily Brief for today")}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
              >
                Today <ChevronDown className="h-3 w-3" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => runBrief("Generate my Daily Brief across recent meetings")}
            className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171822] p-2 text-slate-400 hover:text-white transition-colors"
            title="Generate / Edit Daily Brief"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>

        {/* Empty State or Generated Brief */}
        {briefContent ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151621] p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
              <Sparkles className="h-4 w-4" /> Today’s Meeting Brief
            </div>
            <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {briefContent}
            </div>
            {citations.length > 0 && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
                {citations.map((c, idx) => (
                  <Link
                    key={`${c.meeting_id}-${idx}`}
                    href={`/meetings/${c.meeting_id}${c.start_time !== null ? `?t=${Math.floor(c.start_time)}` : ""}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#6D4AFF]/15 px-2.5 py-1 text-xs text-[#A78BFA] hover:bg-[#6D4AFF] hover:text-white transition-colors"
                  >
                    <Clock className="h-3 w-3" />
                    {c.meeting_title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center text-center py-8 space-y-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] text-[#6D4AFF] dark:text-[#A78BFA] shadow-xs">
              <FileText className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                No daily brief yet
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect Slack and email for context beyond meetings
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Link
                href="/integrations"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#171822] hover:border-[#6D4AFF] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                <span className="text-pink-400 font-bold">#</span> Connect Slack
              </Link>
              <Link
                href="/integrations"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#171822] hover:border-[#6D4AFF] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                <span className="text-rose-400 font-bold">M</span> Connect Gmail
              </Link>
              <button
                type="button"
                onClick={() => runBrief("Generate my Daily Brief from recent meetings")}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {loading ? "Generating..." : "Generate from Meetings"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Prompt Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runBrief();
        }}
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#171822] px-4 py-2.5 flex items-center gap-3"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about this brief"
          className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF]/80 hover:bg-[#6D4AFF] text-white transition-colors"
          aria-label="Ask about this brief"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
