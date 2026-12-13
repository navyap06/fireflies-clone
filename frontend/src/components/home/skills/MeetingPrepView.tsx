"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, ListChecks, Plus, ArrowUp, Sparkles, Clock } from "lucide-react";
import { api } from "@/lib/api";
import { AiChatCitation } from "@/types/meeting";
import { useToast } from "@/components/ui/ToastContext";

interface MeetingPrepViewProps {
  onOpenCapture: () => void;
}

export function MeetingPrepView({ onOpenCapture }: MeetingPrepViewProps) {
  const { showToast } = useToast();
  const [prompt, setPrompt] = useState("");
  const [prepReply, setPrepReply] = useState<string | null>(null);
  const [citations, setCitations] = useState<AiChatCitation[]>([]);
  const [loading, setLoading] = useState(false);

  const runPrep = async (customPrompt?: string) => {
    const q = (customPrompt ?? prompt).trim() || "Prepare me for my next meeting";
    setLoading(true);
    if (!customPrompt) setPrompt("");
    try {
      const res = await api.aiChat({ message: q, tool_key: "meeting_prep" });
      setPrepReply(res.reply.content);
      setCitations(res.reply.citations || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Meeting prep failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-4 sm:px-8 py-6 min-h-[calc(100vh-3.5rem)]">
      {/* Top Centered Pill */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] px-3.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs">
          <Calendar className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
          Upcoming
        </div>
      </div>

      {/* Main Split Area matching Screenshot 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-5xl w-full mx-auto my-auto py-8">
        <div className="lg:col-span-8 flex flex-col items-center text-center space-y-4">
          {prepReply ? (
            <div className="w-full text-left rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151621] p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                <Sparkles className="h-4 w-4" /> AI Meeting Prep Brief
              </div>
              <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                {prepReply}
              </div>
              {citations.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-2">
                  {citations.map((c, idx) => (
                    <Link
                      key={`${c.meeting_id}-${idx}`}
                      href={`/meetings/${c.meeting_id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#6D4AFF]/15 px-2.5 py-1 text-xs text-[#6D4AFF] dark:text-[#A78BFA] hover:bg-[#6D4AFF] hover:text-white"
                    >
                      <Clock className="h-3 w-3" /> {c.meeting_title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] text-[#6D4AFF] dark:text-[#A78BFA] shadow-xs">
                <ListChecks className="h-5 w-5" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                  No upcoming meetings to prepare for
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Review key takeaways from past meetings and get insights on participants.
                </p>
              </div>
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onOpenCapture}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-[#6D4AFF]/25 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Capture
                </button>
                <button
                  type="button"
                  onClick={() => runPrep("Prepare talking points from my past meetings")}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#171822] hover:border-[#6D4AFF] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                  {loading ? "Preparing..." : "Prep from Past Meetings"}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right Upcoming Calendar Empty Panel */}
        <div className="lg:col-span-4 flex flex-col items-center text-center space-y-2.5 rounded-2xl border border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-[#12131B]/60 p-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] text-[#6D4AFF] dark:text-[#A78BFA]">
            <Calendar className="h-4 w-4" />
          </div>
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">No upcoming meetings</div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Meetings from your calendar show up here. Turn Fred on for any of them to take notes.
          </p>
        </div>
      </div>

      {/* Bottom Prompt Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runPrep();
        }}
        className="w-full max-w-2xl mx-auto rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#171822] px-4 py-2.5 flex items-center gap-3"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about this meeting or add a talking point"
          className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF]/80 hover:bg-[#6D4AFF] text-white transition-colors"
          aria-label="Submit prep prompt"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
