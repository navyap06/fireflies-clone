"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Headphones,
  Play,
  Plus,
  Mic,
  PhoneOff,
  Sparkles,
  X,
  Bot,
} from "lucide-react";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";

export default function VoiceAgentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<"discover" | "mine">("discover");
  const [showCloningBanner, setShowCloningBanner] = useState(true);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Centered Sub-Tabs matching Screenshots 6, 8, 9 */}
      <div className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-transparent flex justify-center gap-8 text-xs font-medium">
        <button
          type="button"
          onClick={() => setTab("discover")}
          className={`py-3.5 border-b-2 transition-colors ${
            tab === "discover"
              ? "border-[#6D4AFF] text-slate-900 dark:text-white font-semibold"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          Discover
        </button>
        <button
          type="button"
          onClick={() => setTab("mine")}
          className={`py-3.5 border-b-2 transition-colors ${
            tab === "mine"
              ? "border-[#6D4AFF] text-slate-900 dark:text-white font-semibold"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          My Voice Agents
        </button>
      </div>

      {tab === "mine" ? (
        /* My Voice Agents Tab matching Screenshot 6 */
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="relative w-72 h-44 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-[#0F241D] via-[#132C24] to-[#0C1814] flex flex-col items-center justify-center p-5 shadow-2xl">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/20 text-emerald-300 mb-3">
              <Bot className="h-5 w-5" />
            </div>
            <div className="text-xs font-semibold text-white">Sales Rep</div>
            <div className="text-[11px] text-slate-300 mt-0.5">By David Williamson</div>
          </div>

          <div className="space-y-1.5 max-w-sm">
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              Automate Your Calls With Fireflies Voice Agents
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Let your Voice Agent handle your next call with natural, human-like responses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTab("discover")}
            className="rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-5 py-2 text-xs font-semibold text-white"
          >
            Discover
          </button>
        </div>
      ) : (
        /* Discover Tab matching Screenshots 8 & 9 */
        <div className="flex-1 space-y-6 pb-12">
          {/* Gradient Hero Banner */}
          <div className="bg-gradient-to-r from-[#64697B] via-[#53586E] to-[#3B3F56] px-6 sm:px-14 py-8">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-3 max-w-md">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-white">
                    Experience Voice Agents
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    <Sparkles className="h-3 w-3" /> 50 free AI credits
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-100/90 leading-relaxed">
                  Voice Agents handle your calls, ask the right questions, and deliver clear insights.
                </p>
                <div className="flex items-center gap-2.5 pt-1">
                  <Link
                    href="/live"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white shadow-md"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    Try It Live
                  </Link>
                  <button
                    type="button"
                    onClick={() => showToast("Opening live Voice Agent demo inside /live...", "info")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F212C] hover:bg-[#2B2E3D] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Watch Demo
                  </button>
                </div>
              </div>

              {/* Right Call Orb Widget */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative flex items-center gap-3">
                  <div className="hidden sm:block rounded-lg bg-[#3A3C6B] px-3 py-1.5 text-[11px] text-white shadow-lg">
                    How do you handle tight deadlines?
                  </div>
                  <div className="w-44 h-28 rounded-xl border border-[#6D4AFF]/50 bg-gradient-to-br from-[#15112B] via-[#261447] to-[#120F24] flex flex-col items-center justify-center relative shadow-2xl">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/50 bg-[#6D4AFF]/25 text-white shadow-lg shadow-purple-500/30">
                      <Headphones className="h-5 w-5" />
                    </div>
                    <span className="mt-2 text-[10px] text-slate-300">Acme’s Voice Agent</span>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#181922] border border-white/10 px-3 py-1.5">
                  <Mic className="h-3.5 w-3.5 text-slate-300" />
                  <span className="flex h-5 w-8 items-center justify-center rounded-full bg-rose-600 text-white">
                    <PhoneOff className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto px-6 space-y-6">
            {/* Voice Cloning Banner */}
            {showCloningBanner && (
              <div className="rounded-xl border border-cyan-200 dark:border-cyan-500/20 bg-cyan-50 dark:bg-[#11222B] px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="text-slate-700 dark:text-slate-200">
                  <strong className="text-slate-900 dark:text-white">Try Voice Cloning</strong> — Make your agent sound exactly like you in 30 seconds.
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Link href="/live" className="font-semibold text-[#6D4AFF] dark:text-[#A78BFA] hover:underline">
                    Create Voice Agent
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowCloningBanner(false)}
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Setup Section */}
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {user?.name || "NAVYA"}, set up your Voice Agent in 2 minutes
              </h2>
              <Link
                href="/live"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Custom Agent
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  title: "Screening Interview Agent",
                  desc: "Hire faster with automatic screening calls that assess candidate skills.",
                  badgeColor: "bg-fuchsia-500",
                },
                {
                  title: "Discovery Call Agent",
                  desc: "Qualify prospects with focused discovery calls that uncover needs and buying signals.",
                  badgeColor: "bg-teal-500",
                },
              ].map((agent) => (
                <div
                  key={agent.title}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-4 flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${agent.badgeColor} text-white font-bold text-sm`}
                    >
                      F
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{agent.title}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{agent.desc}</p>
                    </div>
                  </div>
                  <div>
                    <Link
                      href="/live"
                      className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1E202B] hover:border-[#6D4AFF] px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      Set-Up
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
