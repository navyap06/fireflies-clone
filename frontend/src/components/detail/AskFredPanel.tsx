"use client";

import React, { useState } from "react";
import { Sparkles, Send, Clock } from "lucide-react";
import { api } from "@/lib/api";
import { AskFredCitation } from "@/types/meeting";
import { formatTimestamp } from "@/lib/format";
import { useToast } from "@/components/ui/ToastContext";

interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: AskFredCitation[];
  mode?: "llm" | "extractive";
}

interface AskFredPanelProps {
  meetingId: number;
  meetingTitle: string;
  onSeek: (time: number) => void;
}

const SUGGESTIONS = [
  "Summarize the key decisions from this meeting",
  "What are the action items and deadlines?",
  "What blockers or risks were mentioned?",
];

export function AskFredPanel({ meetingId, meetingTitle, onSeek }: AskFredPanelProps) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hi! I'm AskFred. Ask me anything about "${meetingTitle}" — I'll cite exact timestamps from the transcript.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const ask = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await api.askFred(meetingId, q);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.answer,
          citations: res.citations,
          mode: res.mode,
        },
      ]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "AskFred failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] shadow-xs overflow-hidden h-[520px]">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3 bg-gradient-to-r from-[#6D4AFF]/10 to-pink-500/10">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF] text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">AskFred</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              AI meeting assistant with transcript citations
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#6D4AFF] text-white rounded-br-xs"
                  : "bg-slate-100 dark:bg-[#1C1F33] text-slate-800 dark:text-slate-200 rounded-bl-xs"
              }`}
            >
              {msg.content}
            </div>
            {msg.citations && msg.citations.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {msg.citations.map((cit) => (
                  <button
                    key={cit.segment_id}
                    type="button"
                    onClick={() => onSeek(cit.start_time)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#6D4AFF]/25 bg-[#6D4AFF]/8 px-2 py-0.5 text-[11px] font-medium text-[#6D4AFF] hover:bg-[#6D4AFF] hover:text-white transition-colors"
                  >
                    <Clock className="h-3 w-3" />
                    {cit.speaker_name} @ {formatTimestamp(cit.start_time)}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-400 italic">AskFred is scanning the transcript...</div>
        )}
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/70 dark:bg-[#0F111D]/60">
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171929] px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about this meeting..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171929] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 px-3.5 py-2 text-white"
            aria-label="Send question"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
