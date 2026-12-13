"use client";

import React, { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { TranscriptSegment } from "@/types/meeting";
import { formatDuration, getInitials, getSpeakerColor } from "@/lib/format";

interface SpeakerAnalyticsPanelProps {
  segments: TranscriptSegment[];
  onFilterSpeaker: (speaker: string) => void;
}

export function SpeakerAnalyticsPanel({ segments, onFilterSpeaker }: SpeakerAnalyticsPanelProps) {
  const stats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; seconds: number; words: number; turns: number }
    >();

    for (const seg of segments) {
      const dur = Math.max(1, seg.end_time - seg.start_time);
      const words = seg.text.trim().split(/\s+/).filter(Boolean).length;
      const prev = map.get(seg.speaker_name) || {
        name: seg.speaker_name,
        seconds: 0,
        words: 0,
        turns: 0,
      };
      prev.seconds += dur;
      prev.words += words;
      prev.turns += 1;
      map.set(seg.speaker_name, prev);
    }

    const list = Array.from(map.values()).sort((a, b) => b.seconds - a.seconds);
    const totalSeconds = list.reduce((acc, s) => acc + s.seconds, 0) || 1;
    return list.map((item) => ({
      ...item,
      pct: Math.round((item.seconds / totalSeconds) * 100),
      wpm: Math.round((item.words / Math.max(item.seconds, 1)) * 60),
    }));
  }, [segments]);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF]/12 text-[#6D4AFF]">
          <BarChart3 className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Speaker Talk-Time Analytics
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click a speaker to filter their lines in the transcript
          </p>
        </div>
      </div>

      {stats.length === 0 ? (
        <p className="text-xs text-slate-500">No transcript segments available.</p>
      ) : (
        <div className="space-y-3.5">
          {stats.map((s) => {
            const color = getSpeakerColor(s.name);
            return (
              <button
                key={s.name}
                type="button"
                onClick={() => onFilterSpeaker(s.name)}
                className="w-full text-left rounded-xl border border-slate-100 dark:border-slate-800 hover:border-[#6D4AFF]/40 p-3 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {getInitials(s.name)}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        {s.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {s.turns} turns · {s.words} words · ~{s.wpm} WPM
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {s.pct}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatDuration(s.seconds)}
                    </div>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${s.pct}%`, backgroundColor: color }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
