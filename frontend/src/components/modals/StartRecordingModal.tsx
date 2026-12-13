"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/ToastContext";

interface StartRecordingModalProps {
  open: boolean;
  onClose: () => void;
}

export function StartRecordingModal({ open, onClose }: StartRecordingModalProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [language, setLanguage] = useState("English (Global)");
  const [remember, setRemember] = useState(false);
  const [starting, setStarting] = useState(false);

  const handleStart = async () => {
    setStarting(true);
    try {
      if (remember) {
        window.localStorage.setItem("ff-recording-lang", language);
      }
      const session = await api.createLiveSession({
        title: "New Recording",
        meeting_url: "",
        bot_name: "Fred (Fireflies Notetaker)",
        mode: "mic",
        participants: ["NAVYA"],
        tags: ["live"],
      });
      onClose();
      router.push(`/live?session=${session.id}&autostart=1`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to start recording", "error");
    } finally {
      setStarting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Meeting Language" maxWidth="max-w-sm">
      <div className="space-y-4">
        <div className="relative">
          <Globe className="h-4 w-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#1A1B24] pl-10 pr-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
          >
            <option>English (Global)</option>
            <option>English (US)</option>
            <option>English (UK)</option>
            <option>Spanish</option>
            <option>French</option>
            <option>German</option>
          </select>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          You can still change it from the menu while recording.
        </p>

        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="rounded border-slate-300 dark:border-slate-600 bg-transparent text-[#6D4AFF] focus:ring-[#6D4AFF]"
          />
          Remember my choice
        </label>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C24] hover:bg-slate-100 dark:hover:bg-white/5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleStart}
            disabled={starting}
            className="rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-60 py-2.5 text-xs font-semibold text-white"
          >
            {starting ? "Starting..." : "Start Recording"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
