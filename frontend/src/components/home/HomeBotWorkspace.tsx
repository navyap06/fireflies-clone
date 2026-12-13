"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Rss,
  Calendar,
  CalendarClock,
  ListChecks,
  Mail,
  MessageSquare,
  Layers,
  Mic,
  ArrowUp,
  Sparkles,
  Clock,
  Trash2,
  X,
  HelpCircle,
  CheckCircle2,
  HardDrive,
  MonitorDown,
  Upload,
} from "lucide-react";
import { api } from "@/lib/api";
import { AiChatMessage, AiChatThread } from "@/types/meeting";
import { useToast } from "@/components/ui/ToastContext";
import { formatTimestamp } from "@/lib/format";
import { DailyBriefView } from "@/components/home/skills/DailyBriefView";
import { MeetingPrepView } from "@/components/home/skills/MeetingPrepView";
import { SchedulerView } from "@/components/home/skills/SchedulerView";
import { TaskManagerView } from "@/components/home/skills/TaskManagerView";
import { EmailAssistantView } from "@/components/home/skills/EmailAssistantView";
import { SlackAssistantView } from "@/components/home/skills/SlackAssistantView";
import { ConnectorsModal } from "@/components/modals/ConnectorsModal";
import { DesktopAppModal } from "@/components/modals/DesktopAppModal";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";

type ActivePanel =
  | "chat"
  | "daily_brief"
  | "meeting_prep"
  | "scheduler"
  | "task_manager"
  | "email_assistant"
  | "slack_assistant";

const ASSISTANT_TOOLS: Array<{
  key: Exclude<ActivePanel, "chat">;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
}> = [
  { key: "daily_brief", label: "Daily Brief", icon: Rss },
  { key: "meeting_prep", label: "Meeting Prep", icon: Calendar },
  { key: "scheduler", label: "Scheduler", icon: CalendarClock },
  { key: "task_manager", label: "Task Manager", icon: ListChecks },
  { key: "email_assistant", label: "Email Assistant", icon: Mail, iconColor: "text-rose-400" },
  { key: "slack_assistant", label: "Slack Assistant", icon: MessageSquare, iconColor: "text-amber-400" },
];

export function HomeBotWorkspace() {
  const router = useRouter();
  const { showToast } = useToast();

  const [activePanel, setActivePanel] = useState<ActivePanel>("chat");
  const [threads, setThreads] = useState<AiChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [showChecklist, setShowChecklist] = useState(false);
  const [listening, setListening] = useState(false);
  const [connectorsOpen, setConnectorsOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const loadThreads = async () => {
    try {
      const data = await api.listAiThreads();
      setThreads(data);
    } catch {
      // ignore initial load errors
    }
  };

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleNewChat = () => {
    setActivePanel("chat");
    setActiveThreadId(null);
    setMessages([]);
  };

  const selectThread = async (thread: AiChatThread) => {
    setActivePanel("chat");
    setActiveThreadId(thread.id);
    try {
      const full = await api.getAiThread(thread.id);
      setMessages(full.messages);
    } catch {
      setMessages(thread.messages || []);
    }
  };

  const handleDeleteThread = async (e: React.MouseEvent, threadId: number) => {
    e.stopPropagation();
    try {
      await api.deleteAiThread(threadId);
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
      if (activeThreadId === threadId) {
        handleNewChat();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete chat", "error");
    }
  };

  const sendMessage = async (promptText?: string, toolKeyOverride = "general") => {
    const prompt = (promptText ?? input).trim();
    if (!prompt || sending) return;

    setActivePanel("chat");
    const tempUser: AiChatMessage = {
      id: Date.now(),
      thread_id: activeThreadId ?? 0,
      role: "user",
      content: prompt,
      citations: [],
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUser]);
    if (!promptText) setInput("");
    setSending(true);

    try {
      const res = await api.aiChat({
        message: prompt,
        thread_id: activeThreadId,
        tool_key: toolKeyOverride,
      });
      setActiveThreadId(res.thread_id);
      setMessages((prev) => [...prev, res.reply]);
      loadThreads();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "AskFred failed", "error");
    } finally {
      setSending(false);
    }
  };

  const handleVoiceInput = () => {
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
      showToast("Voice input isn't supported in this browser.", "info");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev) => {
      const text = ev.results[0]?.[0]?.transcript || "";
      if (text) setInput((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] bg-white dark:bg-[#0E0F14]">
      {/* Left Secondary AI Teammate Panel matching Fireflies screenshots */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#13141B] p-3">
        <div className="space-y-4 overflow-y-auto">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1D1F28] hover:bg-slate-100 dark:hover:bg-[#262936] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            New Chat
          </button>

          <div className="space-y-0.5">
            {ASSISTANT_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isSelected = activePanel === tool.key;
              return (
                <button
                  key={tool.key}
                  type="button"
                  onClick={() => setActivePanel(tool.key)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-slate-200 dark:bg-[#22242F] text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${tool.iconColor || ""}`} />
                  {tool.label}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
            <div className="px-2 text-[11px] font-medium text-slate-400">Chats</div>
            {threads.length === 0 ? (
              <div className="px-2 py-1 text-xs text-slate-500">No chats yet</div>
            ) : (
              <div className="space-y-1">
                {threads.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => selectThread(t)}
                    className={`group flex items-center justify-between gap-1.5 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                      activePanel === "chat" && activeThreadId === t.id
                        ? "bg-white/10 text-white font-medium"
                        : "text-slate-500 dark:text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    <span className="truncate">{t.title}</span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteThread(e, t.id)}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-400"
                      aria-label="Delete chat"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConnectorsOpen(true)}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-white/5 hover:text-slate-200 text-left"
        >
          <Layers className="h-3.5 w-3.5" />
          Connectors
        </button>
      </aside>

      {/* Main Content Switching between Chat Home & the 6 AI Assistant Pages */}
      {activePanel === "daily_brief" ? (
        <DailyBriefView />
      ) : activePanel === "meeting_prep" ? (
        <MeetingPrepView onOpenCapture={() => router.push("/live")} />
      ) : activePanel === "scheduler" ? (
        <SchedulerView />
      ) : activePanel === "task_manager" ? (
        <TaskManagerView />
      ) : activePanel === "email_assistant" ? (
        <EmailAssistantView />
      ) : activePanel === "slack_assistant" ? (
        <SlackAssistantView />
      ) : (
        <div className="relative flex-1 flex flex-col items-center justify-between px-4 sm:px-8 py-8 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="w-full max-w-2xl my-auto space-y-7 pt-6">
              <h1 className="text-center text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                How can I help you today?
              </h1>

              {/* Center AI Prompt Box */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#171822] p-4 shadow-xl space-y-4 focus-within:border-[#6D4AFF]/70 transition-colors"
              >
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask, find, or tell me what to do next"
                  className="w-full resize-none bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none"
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-400">
                    <button
                      type="button"
                      onClick={handleNewChat}
                      className="rounded-lg p-1.5 hover:bg-white/5 hover:text-white"
                      title="Attach or reset"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePanel("daily_brief")}
                      className="rounded-lg p-1.5 hover:bg-white/5 hover:text-white"
                      title="Open Daily Brief"
                    >
                      <Layers className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      className={`rounded-lg p-1.5 transition-colors ${
                        listening ? "text-rose-400 bg-rose-500/15" : "text-slate-400 hover:text-white"
                      }`}
                      title="Speak your prompt"
                    >
                      <Mic className="h-4 w-4" />
                    </button>
                    <button
                      type="submit"
                      disabled={sending || !input.trim()}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 text-white transition-colors"
                      aria-label="Submit prompt"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </form>

              {/* 4 Quick Starter Cards matching video 00:21 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    title: "Connect Slack",
                    sub: "Get thread recaps",
                    icon: MessageSquare,
                    onClick: () => setConnectorsOpen(true),
                    color: "text-pink-400",
                  },
                  {
                    title: "Connect Drive",
                    sub: "Search every file",
                    icon: HardDrive,
                    onClick: () => setConnectorsOpen(true),
                    color: "text-amber-400",
                  },
                  {
                    title: "Get desktop app",
                    sub: "Take notes botless",
                    icon: MonitorDown,
                    onClick: () => setDesktopOpen(true),
                    color: "text-fuchsia-400",
                  },
                  {
                    title: "Upload recording",
                    sub: "Get instant AI notes",
                    icon: Upload,
                    onClick: () => setUploadOpen(true),
                    color: "text-indigo-400",
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={card.onClick}
                      className="text-left rounded-xl border border-slate-200 dark:border-white/8 bg-slate-50/70 dark:bg-[#14151E] hover:border-[#6D4AFF]/50 p-3.5 space-y-2 transition-all group"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200/70 dark:bg-[#1D1F2B]">
                        <Icon className={`h-3.5 w-3.5 ${card.color}`} />
                      </div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {card.title}
                      </div>
                      <div className="text-[11px] text-slate-400">{card.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Conversation Thread */
            <div className="w-full max-w-3xl flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-4 pb-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                        msg.role === "user"
                          ? "bg-[#6D4AFF] text-white rounded-br-xs"
                          : "bg-slate-100 dark:bg-[#171822] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 rounded-bl-xs"
                      }`}
                    >
                      {msg.content}
                    </div>
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.citations.map((cit, idx) => (
                          <Link
                            key={`${cit.meeting_id}-${idx}`}
                            href={`/meetings/${cit.meeting_id}${
                              cit.start_time !== null ? `?t=${Math.floor(cit.start_time)}` : ""
                            }`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#6D4AFF]/15 px-2.5 py-1 text-xs font-medium text-[#A78BFA] hover:bg-[#6D4AFF] hover:text-white transition-colors"
                          >
                            <Clock className="h-3 w-3" />
                            {cit.meeting_title}
                            {cit.start_time !== null ? ` @ ${formatTimestamp(cit.start_time)}` : ""}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {sending && (
                  <div className="text-xs text-slate-400 italic">AskFred is searching your meetings...</div>
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="sticky bottom-0 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#171822] p-3 shadow-xl flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a follow-up question..."
                  className="flex-1 bg-transparent px-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 text-white"
                  aria-label="Send"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          {/* Bottom Personal Assistant Banner */}
          {messages.length === 0 && showBanner && (
            <div className="mt-8 w-full max-w-2xl rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-[#18162B] via-[#1C1A35] to-[#18162B] px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6D4AFF]/20 text-[#A78BFA] shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Meet your Personal Assistant</div>
                  <div className="text-[11px] text-slate-400">
                    Stay ahead with daily briefs, meeting prep and tasks.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-[#A78BFA] hover:underline"
                >
                  Manage
                </Link>
                <button
                  type="button"
                  onClick={() => setShowBanner(false)}
                  className="text-slate-400 hover:text-white"
                  aria-label="Dismiss banner"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom-Right Get Started Pill + Help Button present across Home & Assistant pages */}
      <div className="fixed bottom-4 right-5 z-20 flex items-center gap-2.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowChecklist((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-[#171822] px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-lg"
          >
            <span className="h-3.5 w-3.5 rounded-full border-2 border-slate-500" />
            Get started · 0/7
          </button>
          {showChecklist && (
            <div className="absolute right-0 bottom-11 w-64 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] p-4 shadow-2xl text-xs space-y-2.5 text-slate-700 dark:text-slate-200">
              <div className="font-semibold text-slate-900 dark:text-white">Workspace Checklist</div>
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Sign in to Fireflies
              </div>
              <button
                type="button"
                onClick={() => {
                  setActivePanel("daily_brief");
                  setShowChecklist(false);
                }}
                className="block text-left text-slate-600 dark:text-slate-300 hover:text-[#6D4AFF] dark:hover:text-[#A78BFA]"
              >
                ○ Try Daily Brief
              </button>
              <Link href="/meetings" className="block text-slate-600 dark:text-slate-300 hover:text-[#6D4AFF] dark:hover:text-[#A78BFA]">
                ○ Browse Meetings Notebook
              </Link>
              <Link href="/live" className="block text-slate-600 dark:text-slate-300 hover:text-[#6D4AFF] dark:hover:text-[#A78BFA]">
                ○ Capture a Live Meeting
              </Link>
            </div>
          )}
        </div>
        <Link
          href="/meetings"
          title="Open Meetings Notebook"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg hover:bg-slate-200"
        >
          <HelpCircle className="h-4 w-4" />
        </Link>
      </div>

      <ConnectorsModal open={connectorsOpen} onClose={() => setConnectorsOpen(false)} />
      <DesktopAppModal open={desktopOpen} onClose={() => setDesktopOpen(false)} />
      <CreateMeetingModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onCreated={(m) => router.push(`/meetings/${m.id}`)}
      />
    </div>
  );
}
