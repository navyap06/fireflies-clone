"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  ChevronUp,
  ChevronDown,
  Star,
  MessageSquarePlus,
  Play,
  Trash2,
  X,
  User,
  Pencil,
  Check,
} from "lucide-react";
import { TranscriptSegment } from "@/types/meeting";
import { formatTimestamp, getInitials, getSpeakerColor } from "@/lib/format";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/ToastContext";

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  currentTime: number;
  selectedSpeakerFilter: string;
  onSpeakerFilterChange: (speaker: string) => void;
  onSeek: (time: number) => void;
  onSegmentsChange: (segments: TranscriptSegment[]) => void;
}

function highlightText(text: string, query: string) {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const lower = trimmed.toLowerCase();
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase() === lower ? (
      <mark
        key={idx}
        className="rounded-xs bg-amber-300/70 dark:bg-amber-400/35 text-slate-900 dark:text-amber-100 px-0.5"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export function TranscriptPanel({
  segments,
  currentTime,
  selectedSpeakerFilter,
  onSpeakerFilterChange,
  onSeek,
  onSegmentsChange,
}: TranscriptPanelProps) {
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [soundbitesOnly, setSoundbitesOnly] = useState(false);
  const [matchCursor, setMatchCursor] = useState(0);
  const [commentingSegId, setCommentingSegId] = useState<number | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [editingSegId, setEditingSegId] = useState<number | null>(null);
  const [editSpeaker, setEditSpeaker] = useState("");
  const [editText, setEditText] = useState("");
  const [savingSeg, setSavingSeg] = useState(false);

  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const speakers = useMemo(
    () => Array.from(new Set(segments.map((s) => s.speaker_name))),
    [segments]
  );

  const filteredSegments = useMemo(() => {
    return segments.filter((seg) => {
      if (selectedSpeakerFilter !== "all" && seg.speaker_name !== selectedSpeakerFilter) {
        return false;
      }
      if (soundbitesOnly && !seg.is_soundbite) {
        return false;
      }
      return true;
    });
  }, [segments, selectedSpeakerFilter, soundbitesOnly]);

  const matchingIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return filteredSegments
      .filter((s) => s.text.toLowerCase().includes(q) || s.speaker_name.toLowerCase().includes(q))
      .map((s) => s.id);
  }, [filteredSegments, searchQuery]);

  useEffect(() => {
    setMatchCursor(0);
  }, [searchQuery]);

  const activeSegmentId = useMemo(() => {
    const found = segments.find(
      (s) => currentTime >= s.start_time && currentTime <= s.end_time
    );
    if (found) return found.id;
    let closest: TranscriptSegment | null = null;
    for (const seg of segments) {
      if (seg.start_time <= currentTime) closest = seg;
    }
    return closest?.id ?? null;
  }, [segments, currentTime]);

  useEffect(() => {
    if (!autoScroll || !activeSegmentId || searchQuery.trim()) return;
    const el = rowRefs.current[activeSegmentId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeSegmentId, autoScroll, searchQuery]);

  const stepMatch = (delta: number) => {
    if (matchingIds.length === 0) return;
    const nextIdx = (matchCursor + delta + matchingIds.length) % matchingIds.length;
    setMatchCursor(nextIdx);
    const targetId = matchingIds[nextIdx];
    const el = rowRefs.current[targetId];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const targetSeg = segments.find((s) => s.id === targetId);
    if (targetSeg) onSeek(targetSeg.start_time);
  };

  const handleToggleSoundbite = async (seg: TranscriptSegment) => {
    try {
      const updated = await api.toggleSoundbite(seg.id, !seg.is_soundbite);
      onSegmentsChange(segments.map((s) => (s.id === seg.id ? updated : s)));
      showToast(updated.is_soundbite ? "Added to Soundbites" : "Removed from Soundbites");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update soundbite", "error");
    }
  };

  const handleAddComment = async (segId: number) => {
    if (!commentDraft.trim()) return;
    try {
      const created = await api.addSegmentComment(segId, commentDraft.trim());
      onSegmentsChange(
        segments.map((s) =>
          s.id === segId ? { ...s, comments: [...s.comments, created] } : s
        )
      );
      setCommentDraft("");
      setCommentingSegId(null);
      showToast("Comment added");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add comment", "error");
    }
  };

  const handleDeleteComment = async (segId: number, commentId: number) => {
    try {
      await api.deleteComment(commentId);
      onSegmentsChange(
        segments.map((s) =>
          s.id === segId
            ? { ...s, comments: s.comments.filter((c) => c.id !== commentId) }
            : s
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete comment", "error");
    }
  };

  const startEditSegment = (seg: TranscriptSegment) => {
    setEditingSegId(seg.id);
    setEditSpeaker(seg.speaker_name);
    setEditText(seg.text);
  };

  const handleSaveSegment = async (segId: number) => {
    if (!editSpeaker.trim() || !editText.trim()) return;
    setSavingSeg(true);
    try {
      const updated = await api.updateSegment(segId, {
        speaker_name: editSpeaker.trim(),
        text: editText.trim(),
      });
      onSegmentsChange(segments.map((s) => (s.id === segId ? updated : s)));
      setEditingSegId(null);
      showToast("Transcript line updated");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update transcript line", "error");
    } finally {
      setSavingSeg(false);
    }
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] shadow-xs overflow-hidden h-[calc(100vh-250px)] min-h-[520px]">
      {/* Transcript Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 bg-slate-50/70 dark:bg-[#101220]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inside transcript..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171929] pl-9 pr-24 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            />
            {searchQuery && (
              <div className="absolute right-2 top-1.5 flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-500 mr-1">
                  {matchingIds.length > 0 ? `${matchCursor + 1}/${matchingIds.length}` : "0/0"}
                </span>
                <button
                  type="button"
                  onClick={() => stepMatch(-1)}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Previous match"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepMatch(1)}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Next match"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <User className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <select
                value={selectedSpeakerFilter}
                onChange={(e) => onSpeakerFilterChange(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171929] pl-8 pr-3 py-2 text-xs text-slate-700 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
              >
                <option value="all">All Speakers ({speakers.length})</option>
                {speakers.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSoundbitesOnly((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                soundbitesOnly
                  ? "border-amber-500/40 bg-amber-500/12 text-amber-600 dark:text-amber-400"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171929] text-slate-600 dark:text-slate-300"
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${soundbitesOnly ? "fill-current" : ""}`} />
              Soundbites
            </button>

            <label className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded border-slate-300 text-[#6D4AFF] focus:ring-[#6D4AFF]"
              />
              Auto-scroll
            </label>
          </div>
        </div>
      </div>

      {/* Utterances List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {filteredSegments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No transcript segments match the active filter.
          </div>
        ) : (
          filteredSegments.map((seg) => {
            const isActive = seg.id === activeSegmentId;
            const isSearchFocused = matchingIds[matchCursor] === seg.id;
            const color = getSpeakerColor(seg.speaker_name);

            return (
              <div
                key={seg.id}
                ref={(el) => {
                  rowRefs.current[seg.id] = el;
                }}
                className={`group rounded-xl border-l-4 px-3.5 py-3 transition-all ${
                  isActive
                    ? "border-l-[#6D4AFF] bg-[#6D4AFF]/8 dark:bg-[#6D4AFF]/15"
                    : isSearchFocused
                    ? "border-l-amber-400 bg-amber-50/70 dark:bg-amber-500/10"
                    : "border-l-transparent hover:bg-slate-50 dark:hover:bg-[#191C2E]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {getInitials(seg.speaker_name)}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {highlightText(seg.speaker_name, searchQuery)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSeek(seg.start_time)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-[#6D4AFF] hover:text-white px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 transition-colors"
                      title="Seek audio to this line"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      {formatTimestamp(seg.start_time)}
                    </button>
                    {seg.is_soundbite && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                        <Star className="h-2.5 w-2.5 fill-current" /> Soundbite
                      </span>
                    )}
                  </div>

                  {/* Hover actions */}
                  <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => handleToggleSoundbite(seg)}
                      className={`rounded-lg p-1.5 transition-colors ${
                        seg.is_soundbite
                          ? "text-amber-500 bg-amber-500/10"
                          : "text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title="Toggle Soundbite highlight"
                    >
                      <Star className={`h-3.5 w-3.5 ${seg.is_soundbite ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCommentingSegId(commentingSegId === seg.id ? null : seg.id)
                      }
                      className="rounded-lg p-1.5 text-slate-400 hover:text-[#6D4AFF] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Add comment"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        editingSegId === seg.id ? setEditingSegId(null) : startEditSegment(seg)
                      }
                      className={`rounded-lg p-1.5 transition-colors ${
                        editingSegId === seg.id
                          ? "text-[#6D4AFF] bg-[#6D4AFF]/10"
                          : "text-slate-400 hover:text-[#6D4AFF] hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title="Edit transcript line"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {editingSegId === seg.id ? (
                  <div className="mt-2 pl-9.5 space-y-2">
                    <input
                      type="text"
                      value={editSpeaker}
                      onChange={(e) => setEditSpeaker(e.target.value)}
                      placeholder="Speaker name"
                      className="w-full sm:w-56 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-lg border border-[#6D4AFF] bg-white dark:bg-[#0F111D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingSeg}
                        onClick={() => handleSaveSegment(seg.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3 py-1 text-xs font-medium text-white"
                      >
                        <Check className="h-3 w-3" />
                        {savingSeg ? "Saving..." : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSegId(null)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs text-slate-600 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p
                    onClick={() => onSeek(seg.start_time)}
                    className="mt-1.5 pl-9.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {highlightText(seg.text, searchQuery)}
                  </p>
                )}

                {/* Existing comments */}
                {seg.comments.length > 0 && (
                  <div className="mt-2.5 pl-9.5 space-y-1.5">
                    {seg.comments.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101220] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 mr-1.5">
                            {c.author_name}:
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">{c.content}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(seg.id, c.id)}
                          className="text-slate-400 hover:text-rose-500 shrink-0"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add comment inline form */}
                {commentingSegId === seg.id && (
                  <div className="mt-2.5 pl-9.5 flex gap-2">
                    <input
                      type="text"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddComment(seg.id);
                        }
                      }}
                      placeholder="Add a comment on this moment..."
                      autoFocus
                      className="flex-1 rounded-lg border border-[#6D4AFF] bg-white dark:bg-[#0F111D] px-3 py-1.5 text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(seg.id)}
                      className="rounded-lg bg-[#6D4AFF] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      Post
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
