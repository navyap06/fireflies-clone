"use client";

import React, { useState } from "react";
import { Send, Sparkles, Copy, Check } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/ToastContext";

export function SlackAssistantView() {
  const { showToast } = useToast();
  const [recap, setRecap] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateSlackRecap = async () => {
    setLoading(true);
    try {
      const res = await api.aiChat({
        message: "Format a Slack recap from my latest meeting",
        tool_key: "slack_assistant",
      });
      setRecap(res.reply.content);
      showToast("Slack recap generated from your latest meeting!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to generate recap", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between px-4 sm:px-8 py-6 min-h-[calc(100vh-3.5rem)]">
      {/* Top Pill */}
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] px-3.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs">
        <span className="font-bold text-pink-500 dark:text-pink-400">#</span>
        Slack Assistant
      </div>

      {/* Center Slack Thread Preview matching Screenshot 6 */}
      <div className="w-full max-w-md my-auto space-y-6 py-8 flex flex-col items-center text-center">
        {recap ? (
          <div className="w-full text-left rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151621] p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                <Sparkles className="h-3.5 w-3.5" /> @Fireflies Slack Recap
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(recap).catch(() => {});
                  setCopied(true);
                  showToast("Slack snippet copied!");
                  window.setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-200 hover:border-[#6D4AFF]"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {recap}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] p-4 text-left space-y-3.5 shadow-xl">
            <div className="text-xs font-bold text-pink-500 dark:text-pink-400">#</div>
            <div className="flex items-start gap-2.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-amber-500/20 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                S
              </div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900 dark:text-white">Sam</div>
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="text-sky-600 dark:text-sky-400">@Fireflies</span> summarize the conversation
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#6D4AFF] text-[10px] font-bold text-white">
                F
              </div>
              <div className="flex-1 text-xs space-y-1.5">
                <div className="font-semibold text-slate-900 dark:text-white">Fireflies</div>
                <div className="text-slate-600 dark:text-slate-300">Summary of the thread</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">• Sam confirmed the Q3 timeline</div>
                <div className="h-2.5 w-4/5 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-2.5 w-3/5 rounded bg-slate-200 dark:bg-white/10" />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                <span className="text-sky-600 dark:text-sky-400">@Fireflies</span> Recap this thread
              </span>
              <button
                type="button"
                onClick={generateSlackRecap}
                className="flex h-6 w-6 items-center justify-center rounded bg-emerald-600 hover:bg-emerald-700 text-white"
                title="Generate live Slack recap"
              >
                <Send className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-center gap-3 text-sm font-bold">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-pink-500/20 text-pink-400">
              F
            </span>
            <span className="text-pink-400">#</span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Bring Fireflies into Slack
          </h1>
          <p className="text-xs text-slate-400">
            Tag @Fireflies. Get answers, summaries, and more.
          </p>
          <button
            type="button"
            onClick={generateSlackRecap}
            disabled={loading}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {loading ? "Generating..." : "Preview Live Slack Recap"}
          </button>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
}
