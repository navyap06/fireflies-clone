"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  SlidersHorizontal,
  Hash,
  Video,
  Upload,
  Bot,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { MeetingListItem, Participant, Tag } from "@/types/meeting";
import { MeetingCard } from "@/components/meetings/MeetingCard";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";
import { DeleteConfirmModal } from "@/components/meetings/DeleteConfirmModal";
import { JoinLiveModal } from "@/components/meetings/JoinLiveModal";
import { useToast } from "@/components/ui/ToastContext";

type NotebookTab = "mine" | "all" | "voice" | "uploads";

function MeetingsNotebookContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const tabParam = (searchParams.get("tab") as NotebookTab | null) || "mine";
  const activeNav: NotebookTab = ["mine", "all", "voice", "uploads"].includes(tabParam)
    ? tabParam
    : "mine";

  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  const [channelQuery, setChannelQuery] = useState("");
  const [hostTab, setHostTab] = useState<"hosted" | "shared">("hosted");
  const [showFilters, setShowFilters] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [selectedParticipant, setSelectedParticipant] = useState<string>("");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [dateRange, setDateRange] = useState<"all" | "today" | "7d" | "30d">("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "duration_desc" | "title_asc">("newest");

  const [createOpen, setCreateOpen] = useState(false);
  const [joinLiveOpen, setJoinLiveOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MeetingListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const switchTab = (nextTab: NotebookTab) => {
    setSelectedTag("");
    router.replace(nextTab === "mine" ? "/meetings" : `/meetings?tab=${nextTab}`);
  };

  const loadMetadata = useCallback(async () => {
    try {
      const [tList, pList] = await Promise.all([api.listTags(), api.listParticipants()]);
      setTags(tList);
      setParticipants(pList);
    } catch {
      // ignore
    }
  }, []);

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const platformFilter =
        activeNav === "uploads" ? "upload" : selectedPlatform;
      const data = await api.listMeetings({
        q: search || undefined,
        tag: activeNav === "voice" ? "live" : selectedTag || undefined,
        participant: selectedParticipant || undefined,
        platform: platformFilter,
        date_range: dateRange,
        sort,
        scope: activeNav === "mine" ? hostTab : "all",
      });
      setMeetings(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load meetings", "error");
    } finally {
      setLoading(false);
    }
  }, [
    activeNav,
    hostTab,
    search,
    selectedTag,
    selectedParticipant,
    selectedPlatform,
    dateRange,
    sort,
    showToast,
  ]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadMeetings();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadMeetings]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteMeeting(deleteTarget.id);
      setMeetings((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      loadMetadata();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  };

  const visibleChannels = tags.filter((t) =>
    t.name.toLowerCase().includes(channelQuery.trim().toLowerCase())
  );

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] bg-white dark:bg-[#0E0F14]">
      {/* Left Channels Panel matching Screenshots 1-4 */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#13141B] p-3 space-y-4">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={channelQuery}
            onChange={(e) => setChannelQuery(e.target.value)}
            placeholder="Search channels"
            className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#181A24] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          {[
            { id: "mine" as const, label: "My Meetings", icon: Hash },
            { id: "all" as const, label: "All Meetings", icon: Video },
            { id: "voice" as const, label: "Voice Agent Meetings", icon: Bot },
            { id: "uploads" as const, label: "Uploads", icon: Upload, badge: "NEW" },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id && !selectedTag;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#6D4AFF]/12 text-[#6D4AFF] dark:bg-[#6D4AFF]/20 dark:text-white border border-[#6D4AFF]/35"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2 flex-1 overflow-y-auto">
          <div className="px-2 text-[11px] font-medium text-slate-400">All channels</div>
          {visibleChannels.length === 0 ? (
            <div className="px-2 py-6 text-center space-y-2">
              <div className="text-sm text-slate-500">#</div>
              <p className="text-[11px] text-slate-500">
                Create channels to organize your conversations
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {visibleChannels.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag.name ? "" : tag.name)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    selectedTag === tag.name
                      ? "bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/20 text-[#6D4AFF] dark:text-white font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <span>#</span>
                  <span className="truncate">{tag.name}</span>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191B26] hover:border-[#6D4AFF] py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Channel
          </button>
        </div>
      </aside>

      {/* Center Meetings Feed */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 space-y-4 overflow-y-auto">
        {activeNav !== "uploads" && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {activeNav === "mine" && (
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#151620] p-0.5">
                  <button
                    type="button"
                    onClick={() => setHostTab("hosted")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      hostTab === "hosted"
                        ? "bg-white dark:bg-[#232534] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Hosted by me
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostTab("shared")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      hostTab === "shared"
                        ? "bg-white dark:bg-[#232534] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Shared with me
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showFilters
                    ? "border-[#6D4AFF] bg-[#6D4AFF]/15 text-[#A78BFA]"
                    : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] text-slate-700 dark:text-slate-300"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
              </button>
            </div>

            <div className="flex items-center gap-2">
              {showSearchInput ? (
                <div className="relative w-56">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search meetings..."
                    autoFocus
                    className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] pl-8 pr-7 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setShowSearchInput(false);
                    }}
                    className="absolute right-2 top-2 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSearchInput(true)}
                  className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] p-2 text-slate-400 hover:text-white"
                  title="Search meetings"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Collapsible Filters Drawer */}
        {showFilters && activeNav !== "uploads" && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#14151F] p-3">
            <select
              value={selectedParticipant}
              onChange={(e) => setSelectedParticipant(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] px-2.5 py-1.5 text-xs"
            >
              <option value="">All Participants</option>
              {participants.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as "all" | "today" | "7d" | "30d")}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] px-2.5 py-1.5 text-xs"
            >
              <option value="all">Any Date</option>
              <option value="today">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Platforms</option>
              <option value="zoom">Zoom</option>
              <option value="google_meet">Google Meet</option>
              <option value="teams">MS Teams</option>
              <option value="upload">Uploaded</option>
            </select>

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "newest" | "oldest" | "duration_desc" | "title_asc")
              }
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] px-2.5 py-1.5 text-xs"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="duration_desc">Longest first</option>
              <option value="title_asc">Title A-Z</option>
            </select>
          </div>
        )}

        {/* Uploads Tab Hero matching Screenshot 3 */}
        {activeNav === "uploads" && (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#13141C] p-8 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upload audio or video recordings
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Supports .txt, .vtt, .json transcripts (plus MP3, WAV, WEBM, MP4 media workflows).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-6 py-2 text-xs font-semibold text-white shadow-md shadow-[#6D4AFF]/25"
            >
              <Plus className="h-3.5 w-3.5" />
              Upload Meeting
            </button>
          </div>
        )}

        {/* Voice Agent Meetings Empty Card matching Screenshot 2 */}
        {activeNav === "voice" && meetings.length === 0 && !loading && (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#13141C] p-10 text-center space-y-4">
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Let a voice agent take your meetings
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create a voice agent to attend meetings on your behalf, or explore existing agents.
              </p>
            </div>
            <Link
              href="/voice-agents"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Create
            </Link>
          </div>
        )}

        {/* Meetings List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#14151F] animate-pulse"
              />
            ))}
          </div>
        ) : meetings.length === 0 && activeNav !== "voice" && activeNav !== "uploads" ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-12 text-center space-y-3">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Looks like you haven’t recorded a meeting yet
            </div>
            <p className="text-xs text-slate-400">
              Once you record or upload your first meeting with Fireflies, it’ll show up right here.
            </p>
            <button
              type="button"
              onClick={() => setJoinLiveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Capture
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {meetings.map((meeting) => (
              <MeetingCard
                key={meeting.id}
                meeting={meeting}
                onDelete={(m) => setDeleteTarget(m)}
              />
            ))}
          </div>
        )}
      </div>

      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => router.push(`/meetings/${created.id}`)}
      />

      <JoinLiveModal open={joinLiveOpen} onClose={() => setJoinLiveOpen(false)} />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.title || ""}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function MeetingsNotebookPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] animate-pulse" />
      }
    >
      <MeetingsNotebookContent />
    </Suspense>
  );
}
