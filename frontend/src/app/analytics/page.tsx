"use client";

import React from "react";
import Link from "next/link";
import { Star } from "lucide-react";

export default function AnalyticsPage() {
  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] flex items-center justify-center p-6 overflow-hidden">
      {/* Blurred background dashboard preview matching Screenshot 7 */}
      <div className="pointer-events-none select-none opacity-40 dark:opacity-25 blur-sm max-w-5xl w-full space-y-4">
        <div className="h-24 rounded-2xl bg-slate-200 dark:bg-[#1A1B24] border border-slate-300 dark:border-white/10" />
        <div className="h-44 rounded-2xl bg-slate-200 dark:bg-[#1A1B24] border border-slate-300 dark:border-white/10" />
        <div className="h-16 rounded-2xl bg-sky-100 dark:bg-sky-900/30 border border-sky-200 dark:border-sky-500/20" />
      </div>

      {/* Centered Upgrade Modal Card matching Screenshot 7 */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#16171F] p-8 text-center shadow-2xl space-y-5">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/25">
          <Star className="h-5 w-5 fill-current" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white leading-snug">
            Unlock Deal Intelligence &amp; Team Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upgrade to business plan or above to access it.
          </p>
        </div>

        <Link
          href="/upgrade"
          className="inline-flex items-center justify-center rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#6D4AFF]/25 transition-colors"
        >
          Upgrade now
        </Link>
      </div>
    </div>
  );
}
