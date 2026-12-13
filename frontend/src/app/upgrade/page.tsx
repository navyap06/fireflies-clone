"use client";

import React, { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";

export default function UpgradePlanPage() {
  const { showToast } = useToast();
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");

  const plans = [
    {
      name: "Free",
      desc: "For individuals starting with Fireflies",
      monthly: "$0",
      annual: "$0",
      oldAnnual: null,
      features: ["Unlimited transcription*", "Limited AI summaries"],
      current: true,
      popular: false,
    },
    {
      name: "Pro",
      desc: "Best suited for individuals and small teams",
      monthly: "$10",
      annual: "$7",
      oldAnnual: "$10",
      features: ["Unlimited transcription", "Unlimited AI summaries"],
      current: false,
      popular: false,
    },
    {
      name: "Business",
      desc: "Manage your fast growing team or business",
      monthly: "$19",
      annual: "$13.30",
      oldAnnual: "$19",
      features: ["Unlimited transcription", "Unlimited AI summaries"],
      current: false,
      popular: true,
    },
    {
      name: "Enterprise",
      desc: "For advanced security, control & support",
      monthly: "$39",
      annual: "$27.30",
      oldAnnual: "$39",
      features: ["Unlimited transcription", "Unlimited AI summaries"],
      current: false,
      popular: false,
    },
  ];

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 px-4 sm:px-8 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Heading */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            You are on the <span className="text-[#6D4AFF] dark:text-[#A78BFA]">Free</span> plan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            You need to upgrade your plan to perform this action.
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="flex justify-center">
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#151620] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              className={`rounded-lg px-4 py-2 transition-colors ${
                billing === "monthly" ? "bg-white dark:bg-[#232534] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              MONTHLY
            </button>
            <button
              type="button"
              onClick={() => setBilling("annual")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 transition-colors ${
                billing === "annual" ? "bg-white dark:bg-[#232534] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              ANNUAL
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                40% OFF
              </span>
            </button>
          </div>
        </div>

        {/* Black Friday Banner */}
        <div className="max-w-xl mx-auto rounded-xl border border-white/10 bg-gradient-to-r from-[#1A1335] via-[#271954] to-[#1A1335] px-4 py-2 text-center text-xs text-slate-200 flex items-center justify-center gap-2 flex-wrap">
          <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
          <span className="font-bold text-white">BLACK FRIDAY</span>
          <span>One platform. Multiple AI products.</span>
          <span className="rounded bg-[#6D4AFF] px-2 py-0.5 text-[10px] font-bold text-white">
            FLAT 30% OFF
          </span>
        </div>

        {/* 4 Plan Cards matching Screenshot 10 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => {
            const price = billing === "annual" ? p.annual : p.monthly;
            return (
              <div
                key={p.name}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-6 flex flex-col justify-between space-y-6 shadow-xs"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-semibold text-[#6D4AFF] dark:text-[#C4B5FD] flex items-center gap-1.5">
                      {p.name}
                      {p.current && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#6D4AFF] text-[10px] text-white">
                          ✓
                        </span>
                      )}
                    </span>
                    {p.popular && (
                      <span className="rounded bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#6D4AFF] dark:text-[#A78BFA]">
                        MOST POPULAR
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 min-h-[32px]">{p.desc}</p>

                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-900 dark:text-white">{price}</span>
                      {billing === "annual" && p.oldAnnual && (
                        <span className="text-sm text-slate-400 dark:text-slate-500 line-through">{p.oldAnnual}</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {p.name === "Free"
                        ? "Free forever"
                        : `Per seat/month billed ${billing === "annual" ? "annually" : "monthly"}`}
                    </div>
                  </div>

                  <ul className="space-y-2.5 pt-2 text-xs text-slate-700 dark:text-slate-200">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="underline decoration-dotted decoration-slate-300 dark:decoration-slate-600 underline-offset-4">
                          {f}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {p.current ? (
                  <button
                    type="button"
                    disabled
                    className="w-full rounded-lg bg-slate-100 dark:bg-[#222430] py-2.5 text-xs font-medium text-slate-500 dark:text-slate-300"
                  >
                    Current
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`${p.name} plan upgrade simulated for demo workspace!`, "success")
                    }
                    className="w-full rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] py-2.5 text-xs font-semibold text-white transition-colors"
                  >
                    Upgrade
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
