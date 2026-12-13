"use client";

import React, { useState } from "react";
import { Gift, Link2, Check, ChevronRight, X } from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";

interface InviteTeamModalProps {
  open: boolean;
  onClose: () => void;
}

export function InviteTeamModal({ open, onClose }: InviteTeamModalProps) {
  const { showToast } = useToast();
  const [emails, setEmails] = useState("");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const copyInviteLink = () => {
    const link = `${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/register?invite=team-navya`;
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true);
    showToast("Team invite link copied!");
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emails.trim()) return;
    showToast(`Invitations sent to ${emails.trim()}`);
    setEmails("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl space-y-3"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1B1C22] p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Invite your teammates</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={copyInviteLink}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D4AFF] dark:text-[#A78BFA] hover:underline"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Invite Link"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50 dark:bg-[#0B2A22] px-4 py-2.5 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-slate-200">
            <Gift className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              <strong className="text-emerald-950 dark:text-white">Unlock free meetings</strong> for every new teammate that joins
            </span>
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2.5">
            <input
              type="text"
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              placeholder="Emails separated by comma or tab"
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#14151B] px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!emails.trim()}
              className="rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white shrink-0 transition-colors"
            >
              Send Invite
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => {
            showToast("Workspace import (Teams / HubSpot / Slack) previewed.", "info");
            onClose();
          }}
          className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1B1C22] hover:border-slate-300 dark:hover:border-white/20 px-5 py-3.5 flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 shadow-xl transition-colors"
        >
          <span className="font-medium">Invite teammates from other workspaces</span>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-indigo-500/20 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
              T
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-orange-500/20 text-[10px] font-bold text-orange-600 dark:text-orange-300">
              H
            </span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-pink-500/20 text-[10px] font-bold text-pink-600 dark:text-pink-300">
              #
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </div>
        </button>
      </div>
    </div>
  );
}
