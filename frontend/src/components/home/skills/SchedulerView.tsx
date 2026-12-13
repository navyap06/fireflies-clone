"use client";

import React, { useState } from "react";
import { Calendar, ArrowRight, Bot, Copy, Check } from "lucide-react";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";

export function SchedulerView() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [claimed, setClaimed] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("Wed · 1:00 PM");
  const [copied, setCopied] = useState(false);

  const email = user?.email || "navya@fireflies.ai";
  const slug = (user?.name || "navya").toLowerCase().replace(/[^a-z0-9]/g, "") || "navya";
  const bookingUrl = `https://fireflies.ai/book/${slug}-30min`;

  const copyLink = () => {
    navigator.clipboard?.writeText(bookingUrl).catch(() => {});
    setCopied(true);
    showToast("Booking link copied to clipboard!");
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-10 min-h-[calc(100vh-3.5rem)]">
      <div className="max-w-md w-full flex flex-col items-center text-center space-y-5">
        {/* Email Badge Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] px-3.5 py-1 text-xs text-slate-700 dark:text-slate-200 shadow-xs">
          <Calendar className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
          <span>{email}</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Claim Your Booking Link
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            It’s free and only takes a minute to set up. Connect your calendar to get started.
          </p>
        </div>

        {!claimed ? (
          <button
            type="button"
            onClick={() => {
              setClaimed(true);
              showToast("Fireflies Scheduler link claimed!");
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#6D4AFF]/25 transition-colors"
          >
            Get Started <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="w-full rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-emerald-300 truncate">{bookingUrl}</span>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1 rounded-lg bg-[#6D4AFF] px-2.5 py-1 text-white font-semibold shrink-0"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}

        <p className="text-[11px] text-slate-500">
          Read only, Fireflies asks before it writes anything.
        </p>

        {/* Mini Calendar Card matching Screenshot 3 */}
        <div className="relative w-full max-w-xs rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#15161F] p-4 shadow-xl space-y-3 mt-2">
          <div className="grid grid-cols-3 gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              "Tue · 11:00 AM",
              "Wed · 11:00 AM",
              "Thu · 11:00 AM",
              "Tue · 1:00 PM",
              "Wed · 1:00 PM",
              "Thu · 1:00 PM",
              "Tue · 3:00 PM",
              "Wed · 3:00 PM",
              "Thu · 3:00 PM",
            ].map((slot) => {
              const active = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(slot);
                    showToast(`Selected slot: ${slot}`, "info");
                  }}
                  className={`h-6 rounded-md border transition-colors ${
                    active
                      ? "border-[#6D4AFF] bg-[#6D4AFF]/20"
                      : "border-slate-200 dark:border-white/5 bg-slate-100 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20"
                  }`}
                  title={slot}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-2 pt-1 text-xs text-slate-700 dark:text-slate-300">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6D4AFF] text-white">
              <Bot className="h-3 w-3" />
            </span>
            <span>
              Fred suggests <strong className="text-[#6D4AFF] dark:text-[#A78BFA]">{selectedSlot.split("· ")[1]}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
