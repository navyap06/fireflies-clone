"use client";

import React, { useEffect, useState } from "react";
import { Search, Plus, X, Check, Plug } from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";

interface ConnectorItem {
  id: string;
  name: string;
  description: string;
  badgeColor: string;
  shortLabel: string;
}

const DEFAULT_CONNECTORS: ConnectorItem[] = [
  {
    id: "asana",
    name: "Asana",
    description: "Create tasks in Asana from AI assisted meeting action items or using voice commands.",
    badgeColor: "bg-rose-500/20 text-rose-400",
    shortLabel: "AS",
  },
  {
    id: "clickup",
    name: "ClickUp",
    description: "Create tasks in ClickUp from AI assisted meeting action items or using voice commands.",
    badgeColor: "bg-violet-500/20 text-violet-400",
    shortLabel: "CU",
  },
  {
    id: "gmail",
    name: "Gmail",
    description: "Pull emails, auto-create labels, auto-draft follow-ups, and extract meeting context.",
    badgeColor: "bg-red-500/20 text-red-400",
    shortLabel: "M",
  },
  {
    id: "google-docs",
    name: "Google Docs",
    description: "Automatically push meeting notes, summaries, and transcripts to Google Docs.",
    badgeColor: "bg-blue-500/20 text-blue-400",
    shortLabel: "GD",
  },
  {
    id: "google-drive",
    name: "Google Drive",
    description: "Automatically save Fireflies meeting transcripts, summaries, and recordings to Drive.",
    badgeColor: "bg-amber-500/20 text-amber-400",
    shortLabel: "DR",
  },
  {
    id: "google-sheets",
    name: "Google Sheets",
    description: "Automatically log meeting insights and action items into Google Sheets.",
    badgeColor: "bg-emerald-500/20 text-emerald-400",
    shortLabel: "GS",
  },
  {
    id: "hubspot",
    name: "HubSpot",
    description: "Automatically send transcript data and deal notes to HubSpot CRM after meetings.",
    badgeColor: "bg-orange-500/20 text-orange-400",
    shortLabel: "HS",
  },
  {
    id: "monday",
    name: "Monday.com",
    description: "Create tasks in Monday from AI assisted meeting action items or voice commands.",
    badgeColor: "bg-pink-500/20 text-pink-400",
    shortLabel: "MO",
  },
  {
    id: "notion",
    name: "Notion",
    description: "Automatically log meeting insights, summaries, and action items into Notion.",
    badgeColor: "bg-slate-500/20 text-slate-200",
    shortLabel: "N",
  },
  {
    id: "onedrive",
    name: "OneDrive",
    description: "Automatically send transcript data to OneDrive after every meeting.",
    badgeColor: "bg-sky-500/20 text-sky-400",
    shortLabel: "OD",
  },
  {
    id: "outlook",
    name: "Outlook",
    description: "Sync calendar meetings and auto-draft Outlook follow-up emails.",
    badgeColor: "bg-indigo-500/20 text-indigo-400",
    shortLabel: "OL",
  },
  {
    id: "shortcut",
    name: "Shortcut",
    description: "Turn Fireflies meeting action items into Shortcut stories automatically.",
    badgeColor: "bg-cyan-500/20 text-cyan-400",
    shortLabel: "SC",
  },
  {
    id: "slack",
    name: "Slack",
    description: "Send meeting recaps to Slack channels and ask @Fireflies questions in threads.",
    badgeColor: "bg-fuchsia-500/20 text-fuchsia-400",
    shortLabel: "#",
  },
  {
    id: "linear",
    name: "Linear",
    description: "Create issues in Linear from AI assisted meeting action items.",
    badgeColor: "bg-indigo-500/20 text-indigo-300",
    shortLabel: "LN",
  },
  {
    id: "airbyte",
    name: "Airbyte",
    description: "Let AskFred run and manage Airbyte data connectors and syncs.",
    badgeColor: "bg-violet-500/20 text-violet-300",
    shortLabel: "AB",
  },
  {
    id: "amplitude",
    name: "Amplitude",
    description: "Let AskFred query product analytics, charts, and retention funnels.",
    badgeColor: "bg-blue-500/20 text-blue-300",
    shortLabel: "AM",
  },
  {
    id: "apollo",
    name: "Apollo",
    description: "Let AskFred search prospects, enrich contacts, and sync sequences.",
    badgeColor: "bg-amber-500/20 text-amber-300",
    shortLabel: "AP",
  },
  {
    id: "buildkite",
    name: "Buildkite",
    description: "Let AskFred check CI pipelines, builds, and job logs in Buildkite.",
    badgeColor: "bg-emerald-500/20 text-emerald-300",
    shortLabel: "BK",
  },
  {
    id: "tavily",
    name: "Tavily",
    description: "Let AskFred search and extract real-time web context during prep.",
    badgeColor: "bg-sky-500/20 text-sky-300",
    shortLabel: "TV",
  },
  {
    id: "whimsical",
    name: "Whimsical",
    description: "Let AskFred create flowcharts, wireframes, and docs from meeting specs.",
    badgeColor: "bg-purple-500/20 text-purple-300",
    shortLabel: "WH",
  },
];

interface ConnectorsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ConnectorsModal({ open, onClose }: ConnectorsModalProps) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"all" | "connected">("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [connectors, setConnectors] = useState<ConnectorItem[]>(DEFAULT_CONNECTORS);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ff-connected-apps");
      if (saved) setConnectedIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  if (!open) return null;

  const toggleConnect = (item: ConnectorItem) => {
    setConnectedIds((prev) => {
      const exists = prev.includes(item.id);
      const next = exists ? prev.filter((id) => id !== item.id) : [...prev, item.id];
      window.localStorage.setItem("ff-connected-apps", JSON.stringify(next));
      showToast(exists ? `Disconnected ${item.name}` : `Connected ${item.name}!`);
      return next;
    });
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const id = `custom-${Date.now()}`;
    const created: ConnectorItem = {
      id,
      name: customName.trim(),
      description: `Custom MCP / Webhook connector (${customUrl.trim() || "https://api.fireflies.ai/mcp"}).`,
      badgeColor: "bg-[#6D4AFF]/25 text-[#C4B5FD]",
      shortLabel: customName.trim().slice(0, 2).toUpperCase(),
    };
    setConnectors((prev) => [created, ...prev]);
    setConnectedIds((prev) => {
      const next = [...prev, id];
      window.localStorage.setItem("ff-connected-apps", JSON.stringify(next));
      return next;
    });
    setCustomName("");
    setCustomUrl("");
    setCustomOpen(false);
    showToast(`Added and connected ${created.name}!`);
  };

  const filtered = connectors.filter((c) => {
    if (tab === "connected" && !connectedIds.includes(c.id)) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#17181E] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add Connectors</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Toolbar */}
        <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#121318] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                tab === "all" ? "bg-white dark:bg-[#262833] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setTab("connected")}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                tab === "connected" ? "bg-white dark:bg-[#262833] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Connected{connectedIds.length > 0 ? ` (${connectedIds.length})` : ""}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#1D1E26] hover:border-[#6D4AFF] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Custom Connector
            </button>

            {searchOpen ? (
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search apps..."
                  autoFocus
                  className="w-44 rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#121318] pl-8 pr-7 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSearchOpen(false);
                  }}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="rounded-lg border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#1D1E26] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                aria-label="Search connectors"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Custom Connector Inline Form */}
        {customOpen && (
          <form
            onSubmit={handleAddCustom}
            className="px-6 py-3 bg-slate-50 dark:bg-[#13141B] border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2.5 text-xs"
          >
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Connector name (e.g. Internal MCP)"
              required
              className="flex-1 min-w-[160px] rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0E0F14] px-3 py-1.5 text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
            />
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://your-mcp-endpoint/sse"
              className="flex-1 min-w-[200px] rounded-lg border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0E0F14] px-3 py-1.5 text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3.5 py-1.5 font-semibold text-white"
            >
              Add
            </button>
          </form>
        )}

        {/* Connectors Grid or Empty Connected State matching video 00:22-00:26 */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === "connected" && filtered.length === 0 ? (
            <div className="py-16 flex flex-col items-center text-center space-y-3">
              <Plug className="h-6 w-6 text-slate-400 dark:text-slate-500" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">No connectors connected yet</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                Connect apps to search, automate, and take action across your meetings.
              </p>
              <button
                type="button"
                onClick={() => setTab("all")}
                className="rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
              >
                Discover
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filtered.map((item) => {
                const isConnected = connectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="group rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C24] hover:border-slate-300 dark:hover:border-white/25 p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${item.badgeColor}`}
                      >
                        {item.shortLabel}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleConnect(item)}
                        className={`rounded-lg px-3 py-1 text-[11px] font-semibold transition-colors ${
                          isConnected
                            ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "border border-slate-200 dark:border-white/12 bg-white dark:bg-[#232530] hover:border-[#6D4AFF] text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {isConnected ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3 w-3" /> Connected
                          </span>
                        ) : (
                          "Connect"
                        )}
                      </button>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.name}</div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
