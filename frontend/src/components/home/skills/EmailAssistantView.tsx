"use client";

import React, { useState } from "react";
import { Mail, ArrowRight, Sparkles, Copy, Check } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/ToastContext";

export function EmailAssistantView() {
  const { showToast } = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateDraft = async () => {
    setLoading(true);
    try {
      const res = await api.aiChat({
        message: "Draft a follow-up email from my latest meeting",
        tool_key: "email_assistant",
      });
      setDraft(res.reply.content);
      showToast("AI follow-up email drafted from your latest meeting!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to draft email", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between px-4 sm:px-8 py-6 min-h-[calc(100vh-3.5rem)]">
      {/* Top Pill */}
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] px-3.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs">
        <span className="font-bold text-rose-500 dark:text-rose-400">M</span>
        Email Assistant
      </div>

      {/* Center Content matching Screenshot 5 */}
      <div className="w-full max-w-lg my-auto flex flex-col items-center text-center space-y-6 py-8">
        {draft ? (
          <div className="w-full text-left rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151621] p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                <Sparkles className="h-3.5 w-3.5" /> Auto Draft Ready
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(draft).catch(() => {});
                  setCopied(true);
                  showToast("Email draft copied!");
                  window.setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-200 hover:border-[#6D4AFF]"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {draft}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] p-5 text-left space-y-3 shadow-xl">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Mail className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
              <span>janice@acme.com</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <span className="inline-block rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                Hi Max,
              </span>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-indigo-500/15 dark:bg-indigo-500/20 px-1.5 py-0.5 text-indigo-700 dark:text-indigo-200">
                  We’ve shared your feedback...
                </span>
                <span className="h-4 w-14 rounded bg-gradient-to-r from-[#6D4AFF]/40 to-emerald-500/30" />
              </div>
              <div className="h-4 w-16 rounded bg-gradient-to-r from-emerald-500/30 to-[#6D4AFF]/30" />
            </div>
            <button
              type="button"
              onClick={generateDraft}
              className="mt-2 inline-flex items-center rounded-full bg-blue-600 hover:bg-blue-700 px-3.5 py-1 text-[11px] font-semibold text-white"
            >
              Send
            </button>
          </div>
        )}

        <div className="text-xs font-medium text-slate-400">Auto Draft</div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Your inbox, sorted before your first coffee.
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Email Assistant triages your emails, drafts replies, and suggests follow-ups. You review and send.
          </p>
        </div>

        <button
          type="button"
          onClick={generateDraft}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#6D4AFF]/25 transition-colors"
        >
          {loading ? "Generating Draft..." : "Connect Inbox & Draft Reply"}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="h-4" />
    </div>
  );
}
