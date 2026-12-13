"use client";

import React from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  CheckSquare,
  MessageSquareText,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { MeetingListItem } from "@/types/meeting";
import {
  formatDuration,
  formatMeetingDateTime,
  getInitials,
  getPlatformMeta,
} from "@/lib/format";

interface MeetingCardProps {
  meeting: MeetingListItem;
  onDelete: (meeting: MeetingListItem) => void;
}

export function MeetingCard({ meeting, onDelete }: MeetingCardProps) {
  const platform = getPlatformMeta(meeting.platform);

  return (
    <div className="group relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-5 shadow-xs hover:border-[#6D4AFF]/50 hover:shadow-md transition-all">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${platform.badgeClass}`}
            >
              {platform.label}
            </span>
            {meeting.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
              >
                #{tag.name}
              </span>
            ))}
          </div>

          <Link
            href={`/meetings/${meeting.id}`}
            className="block text-base sm:text-lg font-semibold text-slate-900 dark:text-white group-hover:text-[#6D4AFF] transition-colors truncate"
          >
            {meeting.title}
          </Link>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {formatMeetingDateTime(meeting.meeting_date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(meeting.duration_seconds)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquareText className="h-3.5 w-3.5" />
              {meeting.segment_count} utterances
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckSquare className="h-3.5 w-3.5" />
              {meeting.action_items_completed}/{meeting.action_items_total} tasks
            </span>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
            {meeting.matched_snippet ? (
              <span className="inline-block rounded-lg bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
                Match: {meeting.matched_snippet}
              </span>
            ) : (
              meeting.summary_overview
            )}
          </p>
        </div>

        {/* Right Side: Participants & Actions */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
          <div className="flex -space-x-2">
            {meeting.participants.slice(0, 4).map((p) => (
              <div
                key={p.id}
                title={p.name}
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white dark:border-[#141625] text-[11px] font-semibold text-white"
                style={{ backgroundColor: p.avatar_color }}
              >
                {getInitials(p.name)}
              </div>
            ))}
            {meeting.participants.length > 4 && (
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white dark:border-[#141625] bg-slate-200 dark:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                +{meeting.participants.length - 4}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onDelete(meeting)}
              className="rounded-xl p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
              title="Delete meeting"
              aria-label={`Delete ${meeting.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <Link
              href={`/meetings/${meeting.id}`}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#6D4AFF] hover:text-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              Open
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
