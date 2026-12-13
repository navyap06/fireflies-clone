"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Plus,
  Search,
  Copy,
  Zap,
  ArrowRight,
  X,
  Check,
  Code2,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";
import { api } from "@/lib/api";

interface SkillItem {
  id: string;
  name: string;
  author: string;
  runs: string;
  description: string;
  category: string;
  color: string;
  enabled: boolean;
  prompt: string;
}

const INITIAL_SKILLS: SkillItem[] = [
  {
    id: "automation-finder",
    name: "Automation Finder",
    author: "Fireflies",
    runs: "72.6k",
    description: "Identify tasks that could benefit from automation.",
    category: "Engineering",
    color: "from-indigo-500 to-blue-500",
    enabled: false,
    prompt: "Identify repetitive tasks and workflows from recent meetings that can be automated.",
  },
  {
    id: "process-improvement",
    name: "Process Improvement",
    author: "Fireflies",
    runs: "59.6k",
    description: "Surface bottlenecks, handoff friction, and concrete process upgrades.",
    category: "Engineering",
    color: "from-emerald-500 to-teal-500",
    enabled: false,
    prompt: "What process bottlenecks or workflow improvements were discussed across recent meetings?",
  },
  {
    id: "feature-requirements",
    name: "Feature Requirements",
    author: "Fireflies",
    runs: "58.1k",
    description: "Extract structured product specs, edge cases, and acceptance criteria.",
    category: "Engineering",
    color: "from-violet-500 to-indigo-500",
    enabled: true,
    prompt: "Summarize key feature requirements, latency targets, and edge cases from recent meetings.",
  },
];

export default function AiSkillsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"discover" | "active" | "feed">("discover");
  const [category, setCategory] = useState("Engineering");
  const [search, setSearch] = useState("");
  const [skills, setSkills] = useState<SkillItem[]>(INITIAL_SKILLS);
  const [selectedId, setSelectedId] = useState("automation-finder");
  const [showBanner, setShowBanner] = useState(true);
  const [running, setRunning] = useState(false);
  const [skillOutput, setSkillOutput] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const visibleSkills = skills.filter((s) => {
    if (tab === "active" && !s.enabled) return false;
    if (search.trim() && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const selected = skills.find((s) => s.id === selectedId) || visibleSkills[0] || skills[0];

  const toggleSkill = (id: string) => {
    setSkills((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const next = !s.enabled;
        showToast(`${s.name} ${next ? "enabled" : "disabled"}`);
        return { ...s, enabled: next };
      })
    );
  };

  const trySkill = async () => {
    if (!selected) return;
    setRunning(true);
    try {
      const res = await api.aiChat({ message: selected.prompt, tool_key: "general" });
      setSkillOutput(res.reply.content);
      showToast(`Ran ${selected.name} across your meetings`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to run skill", "error");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Promo Info Strip */}
      {showBanner && (
        <div className="relative border-b border-slate-200 dark:border-white/10 bg-indigo-50/70 dark:bg-[#141520] px-4 py-2 text-center text-xs text-slate-700 dark:text-slate-300 flex items-center justify-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-pink-500 dark:text-pink-400" />
          <span>Meet AI Skills — Automate meeting insights, follow-ups, and reports.</span>
          <button
            type="button"
            onClick={() => trySkill()}
            className="inline-flex items-center gap-1 text-[#6D4AFF] dark:text-[#A78BFA] hover:underline font-medium"
          >
            See how it works <ArrowRight className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="absolute right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Subheader Tabs */}
      <div className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-transparent px-6 flex items-center justify-between">
        <div className="flex items-center gap-6 text-xs font-medium">
          {[
            { id: "discover" as const, label: "Discover" },
            {
              id: "active" as const,
              label: `Active Skills (${skills.filter((s) => s.enabled).length})`,
            },
            { id: "feed" as const, label: "Feed" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setSkillOutput(null);
              }}
              className={`py-3.5 border-b-2 transition-colors ${
                tab === t.id
                  ? "border-[#6D4AFF] text-slate-900 dark:text-white font-semibold"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => showToast("Custom AI Skill builder opens with Pro/Business plans.", "info")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Create Skill
        </button>
      </div>

      {/* Main Split Skills Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Skills List */}
        <div className="lg:col-span-5 border-r border-slate-200 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Code2 className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
              >
                <option value="Engineering">Engineering</option>
                <option value="Product">Product</option>
                <option value="Sales">Sales</option>
              </select>
            </div>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-32 sm:w-36 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] pl-8 pr-2.5 py-2 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            {visibleSkills.map((skill) => {
              const active = selected?.id === skill.id;
              return (
                <div
                  key={skill.id}
                  onClick={() => {
                    setSelectedId(skill.id);
                    setSkillOutput(null);
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-4 cursor-pointer transition-all ${
                    active
                      ? "border-[#6D4AFF] bg-[#6D4AFF]/5 dark:bg-[#161726]"
                      : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] hover:border-slate-300 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${skill.color} text-white`}
                    >
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {skill.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {skill.author}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Zap className="h-3 w-3" /> {skill.runs}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSkill(skill.id);
                      }}
                      className={`h-5 w-9 rounded-full p-0.5 transition-colors ${
                        skill.enabled ? "bg-[#6D4AFF]" : "bg-slate-300 dark:bg-slate-600"
                      }`}
                      aria-label={`Toggle ${skill.name}`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                          skill.enabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Skill Detail Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
          {selected && (
            <div className="max-w-xl space-y-5">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-6 space-y-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${selected.color} text-white`}
                  >
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(window.location.href).catch(() => {});
                      setCopied(true);
                      showToast("Skill link copied!");
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy Link
                  </button>
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{selected.name}</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{selected.description}</p>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>{selected.author}</span>
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3 w-3" /> {selected.runs}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSkill(selected.id)}
                      className="rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors"
                    >
                      {selected.enabled ? "Enabled" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={trySkill}
                      disabled={running}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1E202E] hover:border-[#6D4AFF] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                      {running ? "Running..." : "Try Skill"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast("Skill prompt customization saved.", "info")}
                    className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C26] px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {skillOutput && (
                <div className="rounded-2xl border border-[#6D4AFF]/35 bg-[#6D4AFF]/5 dark:bg-[#151624] p-5 space-y-2">
                  <div className="text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                    Live Output — {selected.name}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                    {skillOutput}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-pink-500 dark:text-pink-400">#</span>
                  <span className="text-slate-600 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">Get insights on Slack</strong> — Receive skills output to your Slack channel.
                  </span>
                </div>
                <Link
                  href="/integrations"
                  className="inline-flex items-center gap-1 text-[#6D4AFF] dark:text-[#A78BFA] hover:underline shrink-0"
                >
                  Connect <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
