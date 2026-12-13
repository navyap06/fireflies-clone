"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Plus, Globe, Mic, MonitorSpeaker, Radio, Mail, Users } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastContext";
import { useAuth } from "@/components/ui/AuthContext";
import { api } from "@/lib/api";
import { LiveCaptureMode } from "@/types/meeting";

interface JoinLiveModalProps {
  open: boolean;
  onClose: () => void;
}

function detectPlatformLabel(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("meet.google.com")) return "Google Meet";
  if (lower.includes("teams.microsoft.com") || lower.includes("teams.live.com")) return "Microsoft Teams";
  if (lower.includes("zoom.us") || lower.includes("zoom.com")) return "Zoom";
  return "Live Call";
}

export function JoinLiveModal({ open, onClose }: JoinLiveModalProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [meetingUrl, setMeetingUrl] = useState("");
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [title, setTitle] = useState("");
  const [remoteParticipants, setRemoteParticipants] = useState("");
  const [language, setLanguage] = useState("English (Global)");
  const [mode, setMode] = useState<LiveCaptureMode>("tab");
  const [notifyEmail, setNotifyEmail] = useState(user?.email || "navya@fireflies.ai");
  const [autoSendEmail, setAutoSendEmail] = useState(true);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    if (user?.email) {
      setNotifyEmail((prev) => (prev && prev !== "navya@fireflies.ai" ? prev : user.email));
    }
  }, [user]);

  const detectedPlatform = useMemo(() => detectPlatformLabel(meetingUrl), [meetingUrl]);

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaunching(true);
    try {
      const effectiveTitle =
        title.trim() ||
        (meetingUrl.trim() ? `${detectedPlatform} Live Meeting` : "Live Team Sync");
      const extraSpeakers = remoteParticipants
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const allParticipants = Array.from(
        new Set([user?.name || "NAVYA", ...extraSpeakers])
      );
      const session = await api.createLiveSession({
        title: effectiveTitle,
        meeting_url: meetingUrl.trim(),
        bot_name: "Fred (Fireflies Notetaker)",
        mode,
        participants: allParticipants,
        tags: ["live"],
        notify_email: notifyEmail.trim() || null,
        auto_send_email: autoSendEmail,
      });
      showToast(`${session.bot_name} joined the waiting room — click Admit Agent in the meeting!`);
      onClose();
      router.push(`/live?session=${session.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to start capture", "error");
    } finally {
      setLaunching(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add to live meeting" maxWidth="max-w-md">
      <form onSubmit={handleLaunch} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Meeting link</label>
            {meetingUrl.trim() && (
              <span className="rounded-full bg-[#6D4AFF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                {detectedPlatform}
              </span>
            )}
          </div>
          <div className="relative">
            <Link2 className="h-4 w-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="https://meet.google.com/abc-mnop-xyz"
              className="w-full rounded-xl border border-[#6D4AFF]/50 bg-slate-50 dark:bg-[#14151D] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "tab" as const, label: "Tab + Mic", icon: MonitorSpeaker },
              { id: "mic" as const, label: "Mic Only", icon: Mic },
              { id: "bot_stream" as const, label: "Fred Demo", icon: Radio },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11px] font-medium transition-colors ${
                    active
                      ? "border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-white"
                      : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
          {mode === "tab" && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Records meeting tab speakers clearly at all times + captures your mic only when unmuted. Zero room noise when muted.
            </p>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Other speakers in meeting (optional, comma-separated)
          </label>
          <div className="relative">
            <Users className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={remoteParticipants}
              onChange={(e) => setRemoteParticipants(e.target.value)}
              placeholder="e.g. Kabir, Riya, Sarah"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#14151D] pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>

        {!showTitleInput ? (
          <button
            type="button"
            onClick={() => setShowTitleInput(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Title (Optional)
          </button>
        ) : (
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting title (optional)"
            className="w-full rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#14151D] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
          />
        )}

        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#14151D] p-3 space-y-2">
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSendEmail}
              onChange={(e) => setAutoSendEmail(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 text-[#6D4AFF]"
            />
            Send AI summary to my email after meeting
          </label>
          {autoSendEmail && (
            <div className="relative">
              <Mail className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="relative flex-1">
            <Globe className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C24] pl-8 pr-2 py-2 text-xs text-slate-800 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
            >
              <option>English (Global)</option>
              <option>English (US)</option>
              <option>Spanish</option>
              <option>German</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={launching}
            className="rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white shrink-0 transition-colors"
          >
            {launching ? "Connecting..." : "Join Meeting"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
