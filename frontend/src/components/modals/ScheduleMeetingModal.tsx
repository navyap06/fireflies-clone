"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastContext";

interface ScheduleMeetingModalProps {
  open: boolean;
  onClose: () => void;
}

export function ScheduleMeetingModal({ open, onClose }: ScheduleMeetingModalProps) {
  const { showToast } = useToast();

  const openGoogleCalendar = () => {
    window.open(
      "https://calendar.google.com/calendar/u/0/r/eventedit?add=fred@fireflies.ai",
      "_blank",
      "noopener,noreferrer"
    );
    showToast("Opened Google Calendar with Fred Notetaker (fred@fireflies.ai)!");
    onClose();
  };

  const openOutlookCalendar = () => {
    window.open(
      "https://outlook.office.com/calendar/0/deeplink/compose?to=fred@fireflies.ai",
      "_blank",
      "noopener,noreferrer"
    );
    showToast("Opened Microsoft Outlook Calendar with Fred Notetaker!");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Schedule Meeting" maxWidth="max-w-md">
      <div className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
          Your AI Notetaker will be invited to the calendar meeting to record, transcribe and summarize.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={openGoogleCalendar}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C24] hover:border-[#6D4AFF] py-3 text-xs font-medium text-slate-900 dark:text-white transition-colors"
          >
            <Calendar className="h-4 w-4 text-sky-500 dark:text-sky-400" />
            Google Calendar
          </button>

          <button
            type="button"
            onClick={openOutlookCalendar}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C24] hover:border-[#6D4AFF] py-3 text-xs font-medium text-slate-900 dark:text-white transition-colors"
          >
            <Calendar className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
            Microsoft Outlook
          </button>
        </div>
      </div>
    </Modal>
  );
}
