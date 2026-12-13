"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import {
  Bot,
  MessageSquare,
  Plus,
  X,
  Sparkles,
  Layers,
  Mic,
  ArrowUp,
  Clock,
  Calendar,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { api } from "@/lib/api";
import { AiChatMessage } from "@/types/meeting";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";
import { formatTimestamp } from "@/lib/format";

export function RightAskFredPanel() {
  const pathname = usePathname();
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [showSlackCard, setShowSlackCard] = useState(true);
  const [showSchedulerCard, setShowSchedulerCard] = useState(true);

  const [threadId, setThreadId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const isMeetingDetail = pathname.startsWith("/meetings/") && params?.id;
  const currentMeetingId = isMeetingDetail ? Number(params.id) : null;
  const meetingsTab = searchParams.get("tab");
  const contextLabel = isMeetingDetail
    ? "Current Meeting"
    : meetingsTab === "all"
    ? "All Meetings"
    : meetingsTab === "voice"
    ? "Voice Agent Meetings"
    : meetingsTab === "uploads"
    ? "Uploads"
    : "My Meetings";
  const greetingSubtext =
    meetingsTab === "uploads"
      ? "Get answers from your uploads"
      : "Get ready for your meeting";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string, toolKey = "general") => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || sending) return;

    const tempUserMsg: AiChatMessage = {
      id: Date.now(),
      thread_id: threadId ?? 0,
      role: "user",
      content: prompt,
      citations: [],
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    if (!textOverride) setInput("");
    setSending(true);

    try {
      const res = await api.aiChat({
        message: prompt,
        thread_id: threadId,
        tool_key: toolKey,
        meeting_id: Number.isFinite(currentMeetingId) ? currentMeetingId : null,
      });
      setThreadId(res.thread_id);
      setMessages((prev) => [...prev, res.reply]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ask Fred failed", "error");
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    setThreadId(null);
    setMessages([]);
  };

  const handleVoicePrompt = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      showToast("Voice dictation isn't supported in this browser.", "info");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript || "";
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="fixed right-4 bottom-20 z-30 inline-flex items-center gap-2 rounded-full bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
      >
        <PanelRightOpen className="h-4 w-4" />
        Ask Fred
      </button>
    );
  }

  return (
    <aside className="hidden xl:flex w-[340px] shrink-0 flex-col border-l border-slate-200 dark:border-white/10 bg-white dark:bg-[#13141B] h-[calc(100vh-3.5rem)] sticky top-14">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#6D4AFF]/20 text-[#A78BFA]">
            <Bot className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">Ask Fred</span>
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <button
            type="button"
            onClick={handleNewChat}
            className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
            title="Chat thread"
          >
            <MessageSquare className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNewChat}
            className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
            title="New Ask Fred chat"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
            title="Collapse Ask Fred"
          >
            <PanelRightClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <>
            {showSlackCard && (
              <div className="relative rounded-xl border border-indigo-200 dark:border-indigo-500/20 bg-gradient-to-br from-indigo-50 to-slate-50 dark:from-[#1C1D33] dark:to-[#161726] p-3.5 text-xs text-slate-700 dark:text-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSlackCard(false)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  aria-label="Dismiss"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-start gap-2.5 pr-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6D4AFF]/15 dark:bg-white/10 text-sm font-bold text-[#6D4AFF] dark:text-white">
                    S
                  </div>
                  <div>
                    <p className="leading-snug text-slate-700 dark:text-slate-200">
                      <strong className="text-slate-900 dark:text-white">Connect Slack and Gmail</strong> — get answers with full context.
                    </p>
                    <div className="mt-2 flex justify-end">
                      <Link
                        href="/integrations"
                        className="font-semibold text-[#6D4AFF] dark:text-[#A78BFA] hover:underline"
                      >
                        Connect
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showSchedulerCard && (
              <div className="relative rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1A2B] p-3.5 text-xs text-slate-700 dark:text-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSchedulerCard(false)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  aria-label="Dismiss"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-start gap-2.5 pr-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/25 text-[#6D4AFF] dark:text-[#C4B5FD]">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">Fireflies Scheduler</div>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400 leading-snug">
                      Claim your free booking link,{" "}
                      <button
                        type="button"
                        onClick={() => sendMessage("Show my Fireflies Scheduler booking link", "scheduler")}
                        className="text-[#6D4AFF] dark:text-[#A78BFA] underline"
                      >
                        Try Now
                      </button>
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-8 px-1 space-y-2">
              <Sparkles className="h-5 w-5 text-emerald-400" />
              <div className="text-base font-semibold text-slate-900 dark:text-white">
                Hi {user?.name || "NAVYA"}!
              </div>
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {greetingSubtext}
              </div>
              <div className="pt-2 flex flex-wrap gap-1.5">
                {[
                  { label: "Daily Brief", prompt: "Give me a daily brief", tool: "daily_brief" },
                  { label: "Open Tasks", prompt: "List my open action items", tool: "task_manager" },
                  { label: "Meeting Prep", prompt: "Prep me for my next meeting", tool: "meeting_prep" },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => sendMessage(chip.prompt, chip.tool)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-[#6D4AFF] px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#6D4AFF] text-white rounded-br-xs"
                      : "bg-slate-100 dark:bg-[#1B1D29] text-slate-800 dark:text-slate-200 rounded-bl-xs border border-slate-200 dark:border-white/10"
                  }`}
                >
                  {msg.content}
                </div>
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {msg.citations.map((cit, idx) => (
                      <Link
                        key={`${cit.meeting_id}-${idx}`}
                        href={`/meetings/${cit.meeting_id}${
                          cit.start_time !== null ? `?t=${Math.floor(cit.start_time)}` : ""
                        }`}
                        className="inline-flex items-center gap-1 rounded-md bg-[#6D4AFF]/15 px-2 py-0.5 text-[10px] font-medium text-[#A78BFA] hover:bg-[#6D4AFF] hover:text-white transition-colors"
                      >
                        <Clock className="h-2.5 w-2.5" />
                        {cit.meeting_title.slice(0, 22)}
                        {cit.start_time !== null ? ` @ ${formatTimestamp(cit.start_time)}` : ""}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="text-xs text-slate-400 italic">Fred is thinking...</div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom Prompt Box */}
      <div className="p-3 border-t border-slate-200 dark:border-white/10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#181A24] p-2.5 space-y-2"
        >
          <div className="inline-flex items-center gap-1 rounded-md bg-slate-200/70 dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
            <span>#</span>
            <span className="truncate max-w-[200px]">{contextLabel}</span>
          </div>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything. Type / to run AI skills."
            className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
          />

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 text-slate-400">
              <button
                type="button"
                onClick={handleNewChat}
                className="rounded p-1 hover:bg-slate-200 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                title="New prompt"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => sendMessage("Give me a daily brief", "daily_brief")}
                className="rounded p-1 hover:bg-slate-200 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                title="Run Daily Brief skill"
              >
                <Layers className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleVoicePrompt}
                className={`rounded p-1.5 transition-colors ${
                  listening ? "text-rose-500 bg-rose-500/15" : "text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Voice input"
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 text-white transition-colors"
                aria-label="Send to Ask Fred"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </aside>
  );
}
