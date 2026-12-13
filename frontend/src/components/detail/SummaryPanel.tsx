"use client";

import React from "react";
import { Sparkles, ListChecks, Clock, Hash, RefreshCw, BookOpen } from "lucide-react";
import { MeetingDetail } from "@/types/meeting";
import { formatTimestamp } from "@/lib/format";

interface SummaryPanelProps {
  meeting: MeetingDetail;
  onSeek: (time: number) => void;
  onRegenerate: () => void;
  regenerating: boolean;
}

export function SummaryPanel({
  meeting,
  onSeek,
  onRegenerate,
  regenerating,
}: SummaryPanelProps) {
  return (
    <div className="space-y-6">
      {/* AI Overview */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF]/12 text-[#6D4AFF]">
              <Sparkles className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI Executive Summary
            </h3>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={regenerating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#6D4AFF] hover:text-[#6D4AFF] disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3 w-3 ${regenerating ? "animate-spin" : ""}`} />
            {regenerating ? "Regenerating..." : "Regenerate"}
          </button>
        </div>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {meeting.summary_overview || "No summary generated yet."}
        </p>

        {meeting.keywords.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 mr-1">
              <Hash className="h-3 w-3" /> Keywords
            </span>
            {meeting.keywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Bullet Takeaways */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
            <ListChecks className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Key Notes & Decisions
          </h3>
        </div>
        {meeting.summary_bullets.length === 0 ? (
          <p className="text-xs text-slate-500">No bullet points extracted.</p>
        ) : (
          <ul className="space-y-2.5">
            {meeting.summary_bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#6D4AFF] shrink-0" />
                <span className="leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Chapters / Outline */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
            <BookOpen className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Outline & Chapters
          </h3>
        </div>
        {meeting.chapters.length === 0 ? (
          <p className="text-xs text-slate-500">No chapters available for this meeting.</p>
        ) : (
          <div className="space-y-2.5">
            {meeting.chapters.map((chapter) => (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onSeek(chapter.start_time)}
                className="w-full text-left rounded-xl border border-slate-100 dark:border-slate-800/80 hover:border-[#6D4AFF]/50 hover:bg-[#6D4AFF]/4 p-3 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#6D4AFF]">
                    {chapter.title}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 group-hover:bg-[#6D4AFF] group-hover:text-white transition-colors">
                    <Clock className="h-3 w-3" />
                    {formatTimestamp(chapter.start_time)}
                  </span>
                </div>
                {chapter.summary && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {chapter.summary}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
