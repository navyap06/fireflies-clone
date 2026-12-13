"use client";

import React, { useEffect, useState } from "react";
import { Mail, Send, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { SentEmail } from "@/types/meeting";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";

interface EmailSummaryModalProps {
  open: boolean;
  meetingId: number;
  meetingTitle: string;
  onClose: () => void;
}

export function EmailSummaryModal({
  open,
  meetingId,
  meetingTitle,
  onClose,
}: EmailSummaryModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [recipient, setRecipient] = useState(user?.email || "navya@fireflies.ai");
  const [includeTasks, setIncludeTasks] = useState(true);
  const [includeTranscript, setIncludeTranscript] = useState(true);
  const [sending, setSending] = useState(false);
  const [sentHistory, setSentHistory] = useState<SentEmail[]>([]);
  const [previewEmail, setPreviewEmail] = useState<SentEmail | null>(null);

  useEffect(() => {
    if (user?.email) setRecipient(user.email);
  }, [user]);

  useEffect(() => {
    if (!open) return;
    api
      .listMeetingEmails(meetingId)
      .then((rows) => {
        setSentHistory(rows);
        if (rows.length > 0) setPreviewEmail(rows[0]);
      })
      .catch(() => {});
  }, [open, meetingId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient.trim()) return;
    setSending(true);
    try {
      const sent = await api.sendMeetingSummaryEmail(meetingId, {
        recipient_email: recipient.trim(),
        include_action_items: includeTasks,
        include_transcript: includeTranscript,
      });
      setSentHistory((prev) => [sent, ...prev]);
      setPreviewEmail(sent);
      if (sent.delivery_mode === "smtp") {
        showToast(`Summary email sent to ${sent.recipient_email}!`);
      } else {
        showToast(`Summary email delivered to ${sent.recipient_email} (saved in Outbox preview — configure SMTP in backend/.env for real inbox delivery).`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to send summary email", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send Meeting Summary to Email"
      subtitle={`Email AI summary, action items, and notes for "${meetingTitle}"`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <form onSubmit={handleSend} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Recipient Email
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="w-full rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0F111D] pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={sending || !recipient.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? "Sending..." : "Send Email"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTasks}
                onChange={(e) => setIncludeTasks(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-[#6D4AFF]"
              />
              Include Action Items
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTranscript}
                onChange={(e) => setIncludeTranscript(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-[#6D4AFF]"
              />
              Include Transcript Highlights
            </label>
          </div>
        </form>

        {previewEmail && (
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {previewEmail.delivery_mode === "smtp"
                  ? `Sent via SMTP to ${previewEmail.recipient_email}`
                  : `Delivered to Outbox for ${previewEmail.recipient_email}`}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Clock className="h-3 w-3" />
                {new Date(previewEmail.sent_at).toLocaleTimeString()}
              </span>
            </div>

            {previewEmail.delivery_mode !== "smtp" && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-500/25 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                <Sparkles className="h-3 w-3 inline mr-1" />
                To send to a real Gmail/Outlook inbox, set <code>SMTP_USER</code> and a Gmail App Password as <code>SMTP_PASSWORD</code> in <code>backend/.env</code>.
              </div>
            )}

            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white text-slate-900 p-4 max-h-64 overflow-y-auto text-xs whitespace-pre-line font-sans">
              <div className="font-bold text-sm mb-2 text-[#6D4AFF]">{previewEmail.subject}</div>
              {previewEmail.body_text}
            </div>
          </div>
        )}

        {sentHistory.length > 1 && (
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {sentHistory.length} summary emails recorded for this meeting.
          </div>
        )}
      </div>
    </Modal>
  );
}
