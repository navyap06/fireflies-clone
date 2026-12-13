"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Bot,
  Mic,
  Search,
  CheckSquare,
  BarChart3,
  ArrowRight,
  Check,
  Video,
  MessageSquare,
  ShieldCheck,
  Zap,
} from "lucide-react";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B0C12] text-slate-100 selection:bg-[#6D4AFF] selection:text-white">
      {/* Top Promo Strip */}
      <div className="bg-gradient-to-r from-[#1A1336] via-[#2B1B5E] to-[#1A1336] border-b border-white/10 py-2 px-4 text-center text-xs text-slate-200 flex items-center justify-center gap-2 flex-wrap">
        <span className="font-bold tracking-wider text-white">FIREFLIES PRO</span>
        <span className="text-slate-300">Your all-in-one AI meeting teammate</span>
        <span className="rounded bg-[#6D4AFF] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
          3 Free Meetings
        </span>
        <Link href="/register" className="text-[#A78BFA] hover:underline font-medium inline-flex items-center gap-1">
          Get started free <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0C12]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#EC4899] text-white shadow-lg shadow-[#6D4AFF]/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              fireflies<span className="text-[#A78BFA]">.ai</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              AI Notetaker
            </a>
            <a href="#askfred" className="hover:text-white transition-colors">
              AskFred
            </a>
            <a href="#integrations" className="hover:text-white transition-colors">
              Integrations
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 transition-colors"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#6D4AFF]/25 transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-[#6D4AFF]/20 blur-[120px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#6D4AFF]/35 bg-[#6D4AFF]/12 px-4 py-1.5 text-xs font-semibold text-[#C4B5FD] mb-6">
            <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
            The #1 AI Teammate to Transcribe, Summarize &amp; Automate Meetings
          </div>

          <h1 className="max-w-4xl mx-auto text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Automate your meeting notes &amp; turn voice into{" "}
            <span className="bg-gradient-to-r from-[#A78BFA] via-[#EC4899] to-[#6D4AFF] bg-clip-text text-transparent">
              instant action
            </span>
          </h1>

          <p className="mt-6 max-w-2xl mx-auto text-base sm:text-lg text-slate-400 leading-relaxed">
            Fireflies.ai captures live Zoom, Google Meet, and Microsoft Teams calls, generates AI summaries and action items, and gives you AskFred—an AI assistant across every conversation.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#6D4AFF]/30 transition-all"
            >
              Start for Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition-all"
            >
              Login to Workspace
            </Link>
          </div>

          <div className="mt-4 text-xs text-slate-400">
            Demo account: <code className="text-[#C4B5FD]">navya@fireflies.ai</code> /{" "}
            <code className="text-[#C4B5FD]">Fireflies@2026</code>
          </div>

          {/* Interactive Workspace Visual Mockup */}
          <div className="mt-14 max-w-6xl mx-auto rounded-2xl border border-white/12 bg-[#12131A] shadow-2xl overflow-hidden text-left">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#171821] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <div className="text-[11px] font-mono text-slate-400">app.fireflies.ai</div>
              <div className="rounded-md bg-[#6D4AFF] px-2.5 py-1 text-[10px] font-semibold text-white">
                Capture
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[340px]">
              {/* Mock Left Channels */}
              <div className="hidden lg:block lg:col-span-3 border-r border-white/10 bg-[#13141B] p-4 space-y-3">
                <div className="rounded-lg bg-[#6D4AFF]/20 border border-[#6D4AFF]/40 px-3 py-2 text-xs font-medium text-white">
                  # My Meetings
                </div>
                <div className="px-3 py-1.5 text-xs text-slate-400">All Meetings</div>
                <div className="px-3 py-1.5 text-xs text-slate-400">Daily Brief</div>
                <div className="px-3 py-1.5 text-xs text-slate-400">Task Manager</div>
              </div>

              {/* Mock Center Summary + Transcript */}
              <div className="lg:col-span-5 border-r border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Q4 Product Roadmap &amp; AI Copilot Sync
                    </div>
                    <div className="text-[11px] text-slate-400">Today · 32 min · 4 speakers</div>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    AI Ready
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#181924] p-3.5 space-y-2 text-xs text-slate-300">
                  <div className="font-semibold text-[#A78BFA] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> AI Summary
                  </div>
                  <p>
                    • AskFred v2 contextual citations passed QA with 94% accuracy.
                  </p>
                  <p>• Search indexing P95 latency dropped by 42% (680ms to 390ms).</p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2 rounded-lg bg-[#6D4AFF]/12 border-l-2 border-[#6D4AFF] p-2.5">
                    <span className="font-semibold text-white shrink-0">Sarah Chen:</span>
                    <span className="text-slate-300">
                      I will run one more benchmark covering 50,000 utterances tomorrow morning.
                    </span>
                  </div>
                </div>
              </div>

              {/* Mock Right AskFred Bot */}
              <div id="askfred" className="lg:col-span-4 bg-[#14151E] p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Bot className="h-4 w-4 text-[#A78BFA]" /> Ask Fred
                  </div>
                  <div className="rounded-xl bg-[#1D1F2D] border border-white/10 p-3 text-xs text-slate-200">
                    <div className="text-emerald-400 font-semibold mb-1">Hi NAVYA!</div>
                    I found 4 open action items from your Q4 Product Roadmap call. Want me to draft the follow-up email?
                  </div>
                </div>
                <div className="rounded-xl border border-white/15 bg-[#1B1D29] p-3 flex items-center justify-between text-xs text-slate-400">
                  <span>Ask anything. Type / to run AI skills.</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#6D4AFF] text-white">
                    ↑
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platforms Strip */}
      <section id="integrations" className="border-y border-white/10 bg-[#0E1018] py-10">
        <div className="max-w-6xl mx-auto px-4 text-center space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Works seamlessly across your favorite meeting &amp; workflow tools
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 text-sm font-semibold text-slate-300">
            <span className="flex items-center gap-2"><Video className="h-4 w-4 text-sky-400" /> Zoom</span>
            <span className="flex items-center gap-2"><Video className="h-4 w-4 text-emerald-400" /> Google Meet</span>
            <span className="flex items-center gap-2"><Video className="h-4 w-4 text-indigo-400" /> Microsoft Teams</span>
            <span className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-pink-400" /> Slack</span>
            <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-orange-400" /> HubSpot</span>
            <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-400" /> Notion</span>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Everything you need after every meeting
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Capture calls in real time, search every word, and let AskFred handle the busywork.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Bot,
              title: "AskFred AI Teammate",
              desc: "Chat across all your meetings from Home or inside the right-hand AskFred dock on any page.",
            },
            {
              icon: Mic,
              title: "Live Audio & Real-Time STT",
              desc: "Capture live microphone or browser tab audio and watch timestamped transcripts stream live.",
            },
            {
              icon: Sparkles,
              title: "AI Summaries & Chapters",
              desc: "Instant executive overviews, bullet takeaways, topic chapters, and keyword extraction.",
            },
            {
              icon: Search,
              title: "Global Transcript Search",
              desc: "Find any quote, speaker, or decision across your entire meeting library in milliseconds.",
            },
            {
              icon: CheckSquare,
              title: "Automated Action Items",
              desc: "Track tasks with assignees, due dates, priorities, and source timestamps across meetings.",
            },
            {
              icon: BarChart3,
              title: "Speaker Talk-Time Analytics",
              desc: "Visualize talk ratios, turn counts, and speaking pace for every meeting participant.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-white/10 bg-[#13141E] p-6 hover:border-[#6D4AFF]/50 transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6D4AFF]/15 text-[#A78BFA] mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 border-t border-white/10 bg-[#0E1018]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-10">Simple, transparent plans</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            {[
              {
                name: "Free",
                price: "$0",
                desc: "For individuals getting started with AI meeting notes",
                items: ["3 Free AI meeting credits", "Interactive transcripts", "AskFred AI assistant"],
                cta: "Start Free",
                highlight: false,
              },
              {
                name: "Pro",
                price: "$10",
                desc: "For teams automating follow-ups & tasks",
                items: ["Unlimited AI summaries", "Markdown / TXT / JSON exports", "Cross-meeting Task Manager"],
                cta: "Try Pro Free",
                highlight: true,
              },
              {
                name: "Business",
                price: "$19",
                desc: "Conversation intelligence & CRM workflows",
                items: ["Speaker talk-time analytics", "Custom topic channels", "Priority support & SSO"],
                cta: "Get Started",
                highlight: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl border p-6 flex flex-col justify-between ${
                  tier.highlight
                    ? "border-[#6D4AFF] bg-[#17162A] shadow-xl shadow-[#6D4AFF]/15"
                    : "border-white/10 bg-[#13141E]"
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-[#A78BFA]">{tier.name}</div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-white">{tier.price}</span>
                    <span className="text-xs text-slate-400">/ user / month</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{tier.desc}</p>
                  <ul className="mt-5 space-y-2.5 text-xs text-slate-200">
                    {tier.items.map((it) => (
                      <li key={it} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/register"
                  className={`mt-6 block text-center rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                    tier.highlight
                      ? "bg-[#6D4AFF] hover:bg-[#5B38EB] text-white"
                      : "bg-white/10 hover:bg-white/15 text-white"
                  }`}
                >
                  {tier.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-300 font-semibold">
            <ShieldCheck className="h-4 w-4 text-[#6D4AFF]" />
            fireflies.ai clone workspace
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-white">Login</Link>
            <Link href="/register" className="hover:text-white">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
