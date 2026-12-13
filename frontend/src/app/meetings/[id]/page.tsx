"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  Pencil,
  Trash2,
  Share2,
  Sparkles,
  CheckSquare,
  BarChart3,
  Bot,
  Printer,
  Mail,
} from "lucide-react";
import { api } from "@/lib/api";
import { MeetingDetail } from "@/types/meeting";
import {
  formatDuration,
  formatMeetingDateTime,
  getInitials,
  getPlatformMeta,
} from "@/lib/format";
import { SummaryPanel } from "@/components/detail/SummaryPanel";
import { ActionItemsPanel } from "@/components/detail/ActionItemsPanel";
import { SpeakerAnalyticsPanel } from "@/components/detail/SpeakerAnalyticsPanel";
import { AskFredPanel } from "@/components/detail/AskFredPanel";
import { TranscriptPanel } from "@/components/detail/TranscriptPanel";
import { MediaPlayerBar } from "@/components/detail/MediaPlayerBar";
import { EditMeetingModal } from "@/components/meetings/EditMeetingModal";
import { DeleteConfirmModal } from "@/components/meetings/DeleteConfirmModal";
import { EmailSummaryModal } from "@/components/meetings/EmailSummaryModal";
import { useToast } from "@/components/ui/ToastContext";

type LeftTab = "summary" | "tasks" | "analytics" | "askfred";

export default function MeetingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const meetingId = Number(params.id);

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [leftTab, setLeftTab] = useState<LeftTab>("summary");
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState("all");

  // Media player synced state
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const loadMeeting = useCallback(async () => {
    if (!Number.isFinite(meetingId)) return;
    setLoading(true);
    try {
      const data = await api.getMeeting(meetingId);
      setMeeting(data);
      const tParam = searchParams.get("t");
      if (tParam && !Number.isNaN(Number(tParam))) {
        setCurrentTime(Math.max(0, Number(tParam)));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load meeting", "error");
    } finally {
      setLoading(false);
    }
  }, [meetingId, searchParams, showToast]);

  useEffect(() => {
    loadMeeting();
  }, [loadMeeting]);

  // Smooth playback timer synced with transcript & seek bar (used when no recorded audio file is attached)
  useEffect(() => {
    if (!isPlaying || !meeting || meeting.audio_url) return;
    const segMax =
      meeting.segments.length > 0
        ? Math.max(...meeting.segments.map((s) => s.end_time))
        : 0;
    const maxDur = Math.max(meeting.duration_seconds, segMax, 60);

    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * playbackRate;
        if (next >= maxDur) {
          setIsPlaying(false);
          return maxDur;
        }
        return next;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [isPlaying, playbackRate, meeting]);

  const handleSeek = (time: number) => {
    setCurrentTime(Math.max(0, time));
  };

  const handleRegenerate = async () => {
    if (!meeting) return;
    setRegenerating(true);
    try {
      const updated = await api.regenerateSummary(meeting.id);
      setMeeting(updated);
      showToast("AI summary & chapters regenerated");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Regeneration failed", "error");
    } finally {
      setRegenerating(false);
    }
  };

  const handleDelete = async () => {
    if (!meeting) return;
    setDeleting(true);
    try {
      await api.deleteMeeting(meeting.id);
      showToast(`Deleted "${meeting.title}"`);
      router.push("/meetings");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto space-y-4 animate-pulse">
        <div className="h-16 rounded-2xl bg-white dark:bg-[#141625]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 rounded-2xl bg-white dark:bg-[#141625]" />
          <div className="lg:col-span-7 h-96 rounded-2xl bg-white dark:bg-[#141625]" />
        </div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-10 text-center space-y-3">
        <h2 className="text-lg font-semibold">Meeting not found</h2>
        <Link
          href="/meetings"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] px-4 py-2 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Meetings
        </Link>
      </div>
    );
  }

  const platform = getPlatformMeta(meeting.platform);

  return (
    <div className="max-w-7xl mx-auto pb-24 space-y-5">
      {/* Top Meeting Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/meetings"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Meetings
              </Link>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${platform.badgeClass}`}
              >
                {platform.label}
              </span>
              {meeting.tags.map((t) => (
                <span
                  key={t.id}
                  className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                >
                  #{t.name}
                </span>
              ))}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
              {meeting.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatMeetingDateTime(meeting.meeting_date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(meeting.duration_seconds)}
              </span>
              <div className="flex items-center gap-1.5">
                <div className="flex -space-x-1.5">
                  {meeting.participants.map((p) => (
                    <span
                      key={p.id}
                      title={p.name}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-white dark:border-[#141625] text-[10px] font-semibold text-white"
                      style={{ backgroundColor: p.avatar_color }}
                    >
                      {getInitials(p.name)}
                    </span>
                  ))}
                </div>
                <span>{meeting.participants.map((p) => p.name).join(", ")}</span>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setLeftTab("askfred")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#EC4899] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95"
            >
              <Bot className="h-3.5 w-3.5" />
              AskFred
            </button>

            <button
              type="button"
              onClick={() => setEmailModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#6D4AFF]/40 bg-[#6D4AFF]/12 px-3 py-2 text-xs font-semibold text-[#C4B5FD] hover:bg-[#6D4AFF] hover:text-white transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              Email Summary
            </button>

            <button
              type="button"
              onClick={() =>
                showToast("Team workspace sharing & Slack push are configured in Integrations.", "info")
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </button>
              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171929] p-1.5 shadow-xl z-40 text-xs">
                  <a
                    href={api.getExportUrl(meeting.id, "md")}
                    onClick={() => setExportMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Download Markdown (.md)
                  </a>
                  <a
                    href={api.getExportUrl(meeting.id, "txt")}
                    onClick={() => setExportMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Download Text (.txt)
                  </a>
                  <a
                    href={api.getExportUrl(meeting.id, "json")}
                    onClick={() => setExportMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Download JSON (.json)
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      window.print();
                    }}
                    className="flex w-full items-center gap-1.5 rounded-lg px-3 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>

            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Fireflies Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: AI Summary / Action Items / Analytics / AskFred */}
        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-1.5 shadow-xs">
            {[
              { id: "summary", label: "Summary", icon: Sparkles },
              {
                id: "tasks",
                label: `Tasks (${meeting.action_items.length})`,
                icon: CheckSquare,
              },
              { id: "analytics", label: "Speakers", icon: BarChart3 },
              { id: "askfred", label: "AskFred", icon: Bot },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = leftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id as LeftTab)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[#6D4AFF] text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {leftTab === "summary" && (
            <SummaryPanel
              meeting={meeting}
              onSeek={handleSeek}
              onRegenerate={handleRegenerate}
              regenerating={regenerating}
            />
          )}

          {leftTab === "tasks" && (
            <ActionItemsPanel
              meetingId={meeting.id}
              items={meeting.action_items}
              participants={meeting.participants.map((p) => p.name)}
              onItemsChange={(nextItems) =>
                setMeeting((prev) => (prev ? { ...prev, action_items: nextItems } : prev))
              }
              onSeek={handleSeek}
            />
          )}

          {leftTab === "analytics" && (
            <SpeakerAnalyticsPanel
              segments={meeting.segments}
              onFilterSpeaker={(speaker) => {
                setSelectedSpeakerFilter((prev) => (prev === speaker ? "all" : speaker));
                showToast(`Filtered transcript by ${speaker}`, "info");
              }}
            />
          )}

          {leftTab === "askfred" && (
            <AskFredPanel
              meetingId={meeting.id}
              meetingTitle={meeting.title}
              onSeek={handleSeek}
            />
          )}
        </div>

        {/* Right Pane: Interactive Transcript */}
        <div className="lg:col-span-7">
          <TranscriptPanel
            segments={meeting.segments}
            currentTime={currentTime}
            selectedSpeakerFilter={selectedSpeakerFilter}
            onSpeakerFilterChange={setSelectedSpeakerFilter}
            onSeek={(time) => {
              handleSeek(time);
              setIsPlaying(true);
            }}
            onSegmentsChange={(nextSegs) =>
              setMeeting((prev) => (prev ? { ...prev, segments: nextSegs } : prev))
            }
          />
        </div>
      </div>

      {/* Bottom Sticky Media Player */}
      <MediaPlayerBar
        title={meeting.title}
        duration={meeting.duration_seconds}
        audioUrl={meeting.audio_url}
        currentTime={currentTime}
        isPlaying={isPlaying}
        playbackRate={playbackRate}
        segments={meeting.segments}
        chapters={meeting.chapters}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onSeek={handleSeek}
        onTimeSync={(t) => setCurrentTime(t)}
        onEnded={() => setIsPlaying(false)}
        onRateChange={setPlaybackRate}
      />

      <EditMeetingModal
        open={editOpen}
        meeting={meeting}
        onClose={() => setEditOpen(false)}
        onUpdated={(updated) => setMeeting(updated)}
      />

      <DeleteConfirmModal
        open={deleteOpen}
        title={meeting.title}
        deleting={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />

      <EmailSummaryModal
        open={emailModalOpen}
        meetingId={meeting.id}
        meetingTitle={meeting.title}
        onClose={() => setEmailModalOpen(false)}
      />
    </div>
  );
}
