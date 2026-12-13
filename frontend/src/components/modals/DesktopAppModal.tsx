"use client";

import React from "react";
import Link from "next/link";
import { Download, Monitor, Laptop, Radio } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastContext";

interface DesktopAppModalProps {
  open: boolean;
  onClose: () => void;
}

export function DesktopAppModal({ open, onClose }: DesktopAppModalProps) {
  const { showToast } = useToast();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Get desktop app"
      subtitle="Capture system audio & meetings directly from Windows or macOS without a bot."
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              showToast("Windows desktop installer download simulated — or use Live Capture in your browser!", "info");
              onClose();
            }}
            className="rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#181924] hover:border-[#6D4AFF] p-4 text-left space-y-2 transition-colors"
          >
            <Monitor className="h-5 w-5 text-[#6D4AFF] dark:text-[#A78BFA]" />
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Windows (.exe)</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Windows 10 &amp; 11 (64-bit)</div>
            <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] pt-1">
              <Download className="h-3.5 w-3.5" /> Download v2.4
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              showToast("macOS Apple Silicon installer download simulated — or use Live Capture in your browser!", "info");
              onClose();
            }}
            className="rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#181924] hover:border-[#6D4AFF] p-4 text-left space-y-2 transition-colors"
          >
            <Laptop className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div className="text-sm font-semibold text-slate-900 dark:text-white">macOS (.dmg)</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Apple Silicon &amp; Intel</div>
            <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-1">
              <Download className="h-3.5 w-3.5" /> Download v2.4
            </div>
          </button>
        </div>

        <div className="rounded-xl border border-[#6D4AFF]/30 bg-[#6D4AFF]/10 p-3.5 flex items-center justify-between gap-3 text-xs">
          <div className="text-slate-700 dark:text-slate-200">
            Want to record right now without installing? Use browser Tab Audio &amp; Mic capture.
          </div>
          <Link
            href="/live"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3 py-1.5 font-semibold text-white shrink-0"
          >
            <Radio className="h-3.5 w-3.5" /> Open Live
          </Link>
        </div>
      </div>
    </Modal>
  );
}
