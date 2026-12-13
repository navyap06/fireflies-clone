"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Bell,
  Menu,
  Video,
  ChevronDown,
  Upload,
  Calendar,
  Mic,
  Clock,
  FileText,
  User,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { GlobalSearchHit } from "@/types/meeting";
import { formatMeetingDate, formatTimestamp } from "@/lib/format";

interface TopBarProps {
  onOpenSidebar: () => void;
  onOpenJoinLive: () => void;
  onOpenSchedule: () => void;
  onOpenStartRecording: () => void;
}

export function TopBar({
  onOpenSidebar,
  onOpenJoinLive,
  onOpenSchedule,
  onOpenStartRecording,
}: TopBarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<GlobalSearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [captureMenuOpen, setCaptureMenuOpen] = useState(false);
  const [showBell, setShowBell] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLDivElement>(null);

  const meetingsTab = searchParams.get("tab");
  const pageTitle = pathname.startsWith("/meetings")
    ? meetingsTab === "uploads"
      ? "Uploads"
      : "Meetings"
    : pathname.startsWith("/skills")
    ? "AI Skills"
    : pathname.startsWith("/voice-agents")
    ? "Voice Agents"
    : pathname.startsWith("/upgrade")
    ? "Plan"
    : pathname.startsWith("/tasks")
    ? "Task Manager"
    : pathname.startsWith("/live")
    ? "Live Capture"
    : pathname.startsWith("/upload")
    ? "Uploads"
    : pathname.startsWith("/integrations")
    ? "Integrations"
    : pathname.startsWith("/settings")
    ? "Settings"
    : "";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => searchRef.current?.focus(), 50);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setCaptureMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (captureRef.current && !captureRef.current.contains(e.target as Node)) {
        setCaptureMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.globalSearch(trimmed);
        setHits(res);
      } catch {
        setHits([]);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  const navigateHit = (hit: GlobalSearchHit) => {
    setSearchOpen(false);
    setQuery("");
    const tsParam = hit.start_time !== null ? `?t=${Math.floor(hit.start_time)}` : "";
    router.push(`/meetings/${hit.meeting_id}${tsParam}`);
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0E0F14]/95 backdrop-blur-md px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {pageTitle && (
          <h2 className="text-sm font-medium text-slate-900 dark:text-slate-200">{pageTitle}</h2>
        )}
      </div>

      {/* Right Controls matching Screenshots 1-10 */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSearchOpen(true);
            window.setTimeout(() => searchRef.current?.focus(), 50);
          }}
          className="rounded-lg p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
          title="Global Search (Ctrl+K)"
          aria-label="Global Search"
        >
          <Search className="h-4 w-4" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161720] px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300">
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-emerald-600 px-1 text-[10px] font-bold text-white">
            3
          </span>
          <span>Free meetings</span>
        </div>

        <Link
          href="/upgrade"
          className="hidden sm:inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 transition-colors"
        >
          Upgrade
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowBell((v) => !v)}
            className="relative rounded-lg p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
          </button>
          {showBell && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161722] p-3.5 shadow-2xl z-50 text-xs space-y-2">
              <div className="font-semibold text-slate-900 dark:text-white">Notifications</div>
              <div className="rounded-lg bg-slate-50 dark:bg-white/5 p-2.5 text-slate-600 dark:text-slate-300">
                AskFred AI Teammate is ready across all your meetings.
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-white/5 p-2.5 text-slate-600 dark:text-slate-300">
                Use Capture &rarr; Add Fred to Live Meeting to transcribe calls live.
              </div>
            </div>
          )}
        </div>

        {/* Purple Capture Dropdown */}
        <div ref={captureRef} className="relative">
          <button
            type="button"
            onClick={() => setCaptureMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors"
          >
            <Video className="h-3.5 w-3.5" />
            Capture
            <ChevronDown className="h-3 w-3" />
          </button>

          {captureMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171925] p-1.5 shadow-2xl z-50 text-xs">
              <button
                type="button"
                onClick={() => {
                  setCaptureMenuOpen(false);
                  onOpenJoinLive();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <Video className="h-3.5 w-3.5 text-slate-400" />
                Add to live meeting
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaptureMenuOpen(false);
                  onOpenSchedule();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Schedule new meeting
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaptureMenuOpen(false);
                  router.push("/upload");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <Upload className="h-3.5 w-3.5 text-slate-400" />
                Upload audio or video
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaptureMenuOpen(false);
                  onOpenStartRecording();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <Mic className="h-3.5 w-3.5 text-slate-400" />
                Start recording
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#151621] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-white/10 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search across all meetings, transcripts & speakers..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
              {!query.trim() ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Type a keyword, speaker name, or topic to search across every meeting.
                </div>
              ) : searching ? (
                <div className="p-6 text-center text-xs text-slate-400">Searching...</div>
              ) : hits.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No matches found.</div>
              ) : (
                hits.map((hit, idx) => (
                  <button
                    key={`${hit.meeting_id}-${idx}`}
                    type="button"
                    onClick={() => navigateHit(hit)}
                    className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-white">
                      <span>{hit.meeting_title}</span>
                      <span className="text-[11px] font-normal text-slate-400">
                        {formatMeetingDate(hit.meeting_date)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                      {hit.hit_type === "transcript" && hit.start_time !== null ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#6D4AFF]/15 px-1.5 py-0.5 text-[10px] font-mono text-[#A78BFA]">
                          <Clock className="h-2.5 w-2.5" /> {formatTimestamp(hit.start_time)}
                        </span>
                      ) : hit.hit_type === "participant" ? (
                        <User className="h-3 w-3 text-emerald-400 shrink-0" />
                      ) : (
                        <FileText className="h-3 w-3 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{hit.snippet}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
