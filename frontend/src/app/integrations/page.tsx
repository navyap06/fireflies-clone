"use client";

import React, { useEffect, useState } from "react";
import {
  Layers,
  Plus,
  Search,
  ChevronDown,
  ArrowUp,
  Sparkles,
  Check,
  Send,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";

interface IntegrationApp {
  id: string;
  name: string;
  vendor: string;
  category: "Audio recording" | "Applicant tracking system" | "CRM" | "MCP";
  description: string;
  accent: string;
  comingSoon?: boolean;
}

const APPS: IntegrationApp[] = [
  { id: "activecampaign", name: "ActiveCampaign", vendor: "Fireflies", category: "CRM", description: "Sync Fireflies meeting notes to ActiveCampaign CRM and keep your contact timelines updated.", accent: "text-blue-400" },
  { id: "activepieces", name: "Activepieces", vendor: "Activepieces", category: "MCP", description: "Activepieces offers a no-code integration with Fireflies.ai, enabling users to automate post-meeting workflows.", accent: "text-violet-400" },
  { id: "affinity", name: "Affinity", vendor: "Fireflies", category: "CRM", description: "Automatically sync meeting data and tasks to the relevant people and relationships in Affinity.", accent: "text-sky-400" },
  { id: "airbyte", name: "Airbyte", vendor: "Fireflies", category: "MCP", description: "Let AskFred run and manage Airbyte data connectors and syncs.", accent: "text-indigo-400" },
  { id: "aircall", name: "Aircall", vendor: "Fireflies", category: "Audio recording", description: "Automatically capture, transcribe, and generate meeting notes for calls made through Aircall.", accent: "text-emerald-400" },
  { id: "airtable", name: "Airtable", vendor: "Fireflies", category: "CRM", description: "Automatically push meeting data and summaries to your Airtable bases.", accent: "text-amber-400" },
  { id: "amplitude", name: "Amplitude", vendor: "Fireflies", category: "MCP", description: "Let AskFred query product analytics, funnels, and retention metrics.", accent: "text-blue-400" },
  { id: "bamboohr", name: "BambooHR", vendor: "Fireflies", category: "Applicant tracking system", description: "Audio clips, recordings, and notes from your meetings will be seamlessly sent to BambooHR.", accent: "text-lime-400" },
  { id: "box", name: "Box", vendor: "Fireflies", category: "Audio recording", description: "Automatically send transcript data to Box after every meeting.", accent: "text-sky-400" },
  { id: "calendly", name: "Calendly", vendor: "Fireflies", category: "CRM", description: "Record, transcribe, and search meetings scheduled via Calendly.", accent: "text-blue-400", comingSoon: true },
  { id: "clickup", name: "ClickUp", vendor: "Fireflies", category: "CRM", description: "Create tasks in ClickUp from AI assisted meeting action items or voice commands.", accent: "text-violet-400" },
  { id: "cloudflare", name: "Cloudflare", vendor: "Fireflies", category: "MCP", description: "Let AskFred manage Cloudflare Workers, DNS, storage, and account resources.", accent: "text-orange-400" },
  { id: "coda", name: "Coda", vendor: "Fireflies", category: "MCP", description: "Let AskFred read and update Coda docs, tables, and pages.", accent: "text-rose-400" },
  { id: "confluence", name: "Confluence", vendor: "Fireflies", category: "CRM", description: "Push transcripts, recordings, and notes from meetings to a Confluence workspace.", accent: "text-blue-400" },
  { id: "discord", name: "Discord", vendor: "Fireflies", category: "Audio recording", description: "Send meeting notes to your selected Discord server and channel to keep your team in the loop.", accent: "text-indigo-400" },
  { id: "dropbox", name: "Dropbox", vendor: "Fireflies", category: "Audio recording", description: "Automatically send transcript data to Dropbox after every meeting.", accent: "text-sky-400" },
  { id: "microsoft-excel", name: "Microsoft Excel", vendor: "Fireflies", category: "CRM", description: "Automatically log meeting insights in Microsoft Excel for easy tracking, filtering, and reporting.", accent: "text-emerald-400" },
  { id: "fireflies-api", name: "Fireflies API", vendor: "Fireflies", category: "MCP", description: "Access meeting data using Fireflies GraphQL/REST API and accompanying documentation.", accent: "text-pink-400" },
  { id: "greenhouse", name: "Greenhouse", vendor: "Fireflies", category: "Applicant tracking system", description: "Push structured candidate interview scorecards and transcripts directly into Greenhouse.", accent: "text-emerald-400" },
  { id: "hubspot", name: "HubSpot", vendor: "Fireflies", category: "CRM", description: "Log call summaries, transcripts, and action items directly under HubSpot Deals.", accent: "text-orange-400" },
  { id: "lever", name: "Lever", vendor: "Fireflies", category: "Applicant tracking system", description: "Sync interview notes and candidate transcripts automatically to Lever.", accent: "text-slate-300" },
  { id: "linear", name: "Linear App", vendor: "Fireflies", category: "CRM", description: "Create tasks in Linear from AI assisted meeting action items.", accent: "text-indigo-400" },
  { id: "microsoft-teams", name: "Teams", vendor: "Fireflies", category: "Audio recording", description: "Auto-capture and transcribe Microsoft Teams calls with Fred Notetaker.", accent: "text-indigo-300" },
  { id: "monday", name: "Monday.com", vendor: "Fireflies", category: "CRM", description: "Create tasks in Monday from AI assisted meeting action items or voice commands.", accent: "text-rose-400" },
  { id: "n8n", name: "n8n", vendor: "Fireflies", category: "MCP", description: "Connect Fireflies with n8n to automate meeting workflows and summaries.", accent: "text-pink-400" },
  { id: "notion", name: "Notion", vendor: "Fireflies", category: "CRM", description: "Automatically push meeting notes, summaries, and action items into Notion.", accent: "text-slate-200" },
  { id: "onedrive", name: "OneDrive", vendor: "Fireflies", category: "Audio recording", description: "Automatically send transcript data to OneDrive after every meeting.", accent: "text-sky-400" },
  { id: "postman", name: "Postman", vendor: "Fireflies", category: "MCP", description: "Let AskFred work with API collections, workspaces, and requests in Postman.", accent: "text-orange-400" },
  { id: "salesforce", name: "Salesforce", vendor: "Fireflies", category: "CRM", description: "Automatically push call notes and MEDDIC takeaways to Salesforce Opportunities.", accent: "text-sky-400" },
  { id: "slack", name: "Slack", vendor: "Fireflies", category: "CRM", description: "Fireflies works inside Slack — share recaps and ask @Fireflies about meetings.", accent: "text-fuchsia-400" },
  { id: "telegram", name: "Telegram", vendor: "Fireflies", category: "CRM", description: "Automatically log meeting insights from Fireflies into Telegram for easy tracking.", accent: "text-sky-400" },
  { id: "todoist", name: "Todoist", vendor: "Fireflies", category: "CRM", description: "Effortlessly sync action items and tasks from meetings to Todoist.", accent: "text-red-400" },
  { id: "trello", name: "Trello", vendor: "Fireflies", category: "CRM", description: "Create tasks in Trello from AI assisted meeting action items or voice commands.", accent: "text-blue-400" },
  { id: "zapier", name: "Zapier", vendor: "Fireflies", category: "MCP", description: "Send audio files to Fireflies or push transcripts from Fireflies to 6,000+ apps.", accent: "text-orange-400" },
  { id: "zoho", name: "Zoho", vendor: "Fireflies", category: "CRM", description: "Automatically send transcript data to Zoho CRM after a meeting.", accent: "text-emerald-400" },
  { id: "zoom-connector", name: "Zoom Connector", vendor: "Fireflies", category: "Audio recording", description: "Automatic transcripts and notes for Zoom calls. Fireflies AI notetaker joins as a participant.", accent: "text-sky-400" },
];

const CATEGORIES = [
  "All",
  "Audio recording",
  "Applicant tracking system",
  "CRM",
  "MCP",
] as const;

export default function IntegrationsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"discover" | "connected">("discover");
  const [category, setCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [mcpEnabled, setMcpEnabled] = useState(true);

  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ff-connected-integrations");
      if (saved) setConnectedIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  // Auto-advancing hero slideshow (3 slides matching video 00:00-00:04)
  useEffect(() => {
    if (tab !== "discover" || paused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % 3);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [tab, paused]);

  const toggleConnect = (id: string, name: string) => {
    setConnectedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      window.localStorage.setItem("ff-connected-integrations", JSON.stringify(next));
      showToast(exists ? `Disconnected ${name}` : `Connected ${name}!`);
      return next;
    });
  };

  const filteredApps = APPS.filter((app) => {
    if (tab === "connected" && !connectedIds.includes(app.id)) return false;
    if (category !== "All" && app.category !== category) return false;
    if (
      search.trim() &&
      !app.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      !app.description.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const slideBg =
    slideIndex === 0
      ? "bg-[#1B1B20]"
      : slideIndex === 1
      ? "bg-gradient-to-r from-[#1F141E] via-[#271825] to-[#1A121B]"
      : "bg-gradient-to-r from-[#0F2117] via-[#13291C] to-[#0E1D14]";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Centered Discover / Connected Tabs */}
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
          onClick={() => setTab("connected")}
          className={`py-3.5 border-b-2 transition-colors ${
            tab === "connected"
              ? "border-[#6D4AFF] text-slate-900 dark:text-white font-semibold"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          Connected{connectedIds.length > 0 ? ` (${connectedIds.length})` : ""}
        </button>
      </div>

      {/* Animated 3-Slide Hero Carousel matching Images 2 & 3 + Video */}
      {tab === "discover" && (
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className={`relative border-b border-white/10 ${slideBg} px-6 sm:px-14 py-8 transition-colors duration-700 overflow-hidden`}
        >
          {/* Prev/Next subtle controls */}
          <button
            type="button"
            onClick={() => setSlideIndex((prev) => (prev + 2) % 3)}
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-black/25 hover:bg-black/45 text-slate-300 hover:text-white transition-colors z-10"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIndex((prev) => (prev + 1) % 3)}
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 h-8 w-8 items-center justify-center rounded-full bg-black/25 hover:bg-black/45 text-slate-300 hover:text-white transition-colors z-10"
            aria-label="Next slide"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="max-w-5xl mx-auto overflow-hidden">
            <div
              className="flex transition-transform duration-700 ease-out"
              style={{ transform: `translateX(-${slideIndex * 100}%)` }}
            >
              {/* Slide 0: Fireflies MCP for Claude */}
              <div className="w-full shrink-0 flex flex-col lg:flex-row items-center justify-between gap-8 px-1">
                <div className="flex items-start gap-4 max-w-md">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-orange-600 shadow-lg">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-semibold text-white">
                        Fireflies MCP for Claude
                      </h2>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        NEW
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Ask Claude anything about your meetings — surface insights, track action items, and search past calls with Fireflies MCP.
                    </p>
                    <div className="pt-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => toggleConnect("fireflies-mcp", "Fireflies MCP for Claude")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors"
                      >
                        {connectedIds.includes("fireflies-mcp") ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Connected
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" /> Connect
                          </>
                        )}
                      </button>
                      <div className="text-[11px] text-slate-400">*Also available for ChatGPT.</div>
                    </div>
                  </div>
                </div>

                <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-[#25262C] p-4 shadow-2xl space-y-5">
                  <div className="text-xs text-slate-200">
                    What did I discuss in my last meeting with Sam?
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-sm">+</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1C22] px-3 py-2 text-xs">
                    <span className="font-semibold text-white flex items-center gap-2">
                      <span className="flex h-4 w-4 items-center justify-center rounded bg-pink-500/20 text-pink-400 font-bold text-[10px]">
                        F
                      </span>
                      Fireflies
                    </span>
                    <button
                      type="button"
                      onClick={() => setMcpEnabled((v) => !v)}
                      className={`h-5 w-9 rounded-full p-0.5 transition-colors ${
                        mcpEnabled ? "bg-sky-500" : "bg-slate-600"
                      }`}
                      aria-label="Toggle Fireflies MCP"
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                          mcpEnabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Slide 1: Telegram (Image 3) */}
              <div className="w-full shrink-0 flex flex-col lg:flex-row items-center justify-between gap-8 px-1">
                <div className="flex items-start gap-4 max-w-md">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white shadow-lg shadow-sky-500/30">
                    <Send className="h-5 w-5" />
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-semibold text-white">Telegram</h2>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        NEW
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Automatically log meeting insights from Fireflies into Telegram for easy tracking.
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleConnect("telegram", "Telegram")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors"
                    >
                      {connectedIds.includes("telegram") ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Connected
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" /> Connect
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Product Sync + Mobile Telegram Preview Card */}
                <div className="relative flex items-end gap-3">
                  <div className="hidden sm:block w-52 rounded-xl bg-white text-slate-900 p-4 shadow-xl space-y-2">
                    <div className="text-xs font-bold">Product Sync</div>
                    <div className="text-[10px] text-slate-500">Sarah Watts</div>
                    <div className="text-[10px] font-semibold text-slate-600 pt-1">Summary</div>
                    <div className="h-2 w-full rounded bg-slate-100" />
                    <div className="text-[10px] font-semibold text-emerald-600 pt-1">✓ Tasks</div>
                    <div className="h-2 w-4/5 rounded bg-slate-100" />
                  </div>
                  <div className="w-44 rounded-2xl border-4 border-slate-900 bg-white text-slate-900 p-3 shadow-2xl space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span>Fireflies.ai</span>
                      <span className="h-4 w-4 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center text-[8px]">
                        F
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-100 p-2 text-[9px] leading-snug space-y-1">
                      <p className="font-semibold">
                        Hi! Here are the meeting insights from “Product Sync.”
                      </p>
                      <p className="text-slate-600">
                        Decisions Made: Proceed with phased rollout starting next Monday.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slide 2: Microsoft Excel (Image 2) */}
              <div className="w-full shrink-0 flex flex-col lg:flex-row items-center justify-between gap-8 px-1">
                <div className="flex items-start gap-4 max-w-md">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30">
                    <FileSpreadsheet className="h-6 w-6" />
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-semibold text-white">
                        Microsoft Excel
                      </h2>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        NEW
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Automatically log meeting insights in Microsoft Excel for easy tracking, filtering, and reporting.
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleConnect("microsoft-excel", "Microsoft Excel")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors"
                    >
                      {connectedIds.includes("microsoft-excel") ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Connected
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" /> Connect
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* ACME <> Kieth + Excel Action Items Table Preview */}
                <div className="relative flex items-start gap-2">
                  <div className="w-48 rounded-xl bg-white text-slate-900 p-4 shadow-xl space-y-2">
                    <div className="text-xs font-bold">ACME &lt;&gt; Kieth</div>
                    <div className="text-[10px] text-slate-500">Kieth Watts</div>
                    <div className="text-[10px] font-semibold text-slate-600 pt-1">Overview</div>
                    <div className="h-2 w-full rounded bg-slate-100" />
                    <div className="text-[10px] font-semibold text-emerald-600 pt-1">✓ Tasks</div>
                    <div className="h-2 w-3/4 rounded bg-slate-100" />
                  </div>
                  <div className="w-40 rounded-xl bg-white text-slate-800 p-3 shadow-2xl border border-emerald-500/30 -ml-8 mt-4 space-y-2">
                    <div className="grid grid-cols-2 gap-1 text-[9px] font-semibold text-slate-500 border-b border-slate-100 pb-1">
                      <span>Title</span>
                      <span>Action items</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 w-full rounded bg-slate-100" />
                      <div className="h-2 w-5/6 rounded bg-slate-100" />
                      <div className="h-2 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Clickable Slideshow Dots */}
          <div className="flex justify-center gap-2 mt-6">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  slideIndex === idx ? "w-5 bg-[#6D4AFF]" : "w-2 bg-slate-600 hover:bg-slate-400"
                }`}
                aria-label={`Show slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar & Rich Integration Cards Grid */}
      <div className="max-w-5xl w-full mx-auto px-6 py-6 space-y-5 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? "border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#6D4AFF] dark:text-white"
                    : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25"
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCategory("All")}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              More <ChevronDown className="h-3 w-3" />
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>

        {tab === "connected" && filteredApps.length === 0 ? (
          <div className="py-16 flex flex-col items-center text-center space-y-3">
            <Layers className="h-6 w-6 text-slate-400 dark:text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">No integrations connected yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
              You don’t have any integrations connected yet. Explore 80+ apps to auto-sync meetings notes, action items, AI app outputs and more.
            </p>
            <button
              type="button"
              onClick={() => setTab("discover")}
              className="mt-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
            >
              Discover
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredApps.map((app) => {
              const isConnected = connectedIds.includes(app.id);
              return (
                <div
                  key={app.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 flex flex-col justify-between space-y-4 hover:border-slate-300 dark:hover:border-white/20 transition-colors shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`text-lg font-bold ${app.accent}`}>
                        {app.name.slice(0, 2).toUpperCase()}
                      </div>
                      {app.comingSoon && (
                        <span className="rounded bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{app.name}</h3>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{app.vendor}</div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{app.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleConnect(app.id, app.name)}
                    className={`w-full rounded-lg py-2 text-xs font-semibold transition-colors ${
                      isConnected
                        ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1D1E29] hover:border-[#6D4AFF] text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {isConnected ? "Connected ✓" : "Connect"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
