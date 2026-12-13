"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Video,
  Star,
} from "lucide-react";
import { MeetingChapter, TranscriptSegment } from "@/types/meeting";
import { api } from "@/lib/api";
import { formatTimestamp, getInitials, getSpeakerColor } from "@/lib/format";

interface MediaPlayerBarProps {
  title: string;
  duration: number;
  audioUrl?: string | null;
  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  segments: TranscriptSegment[];
  chapters: MeetingChapter[];
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onTimeSync?: (time: number) => void;
  onEnded?: () => void;
  onRateChange: (rate: number) => void;
}

const RATES = [1, 1.25, 1.5, 2];

export function MediaPlayerBar({
  title,
  duration,
  audioUrl,
  currentTime,
  isPlaying,
  playbackRate,
  segments,
  chapters,
  onTogglePlay,
  onSeek,
  onTimeSync,
  onEnded,
  onRateChange,
}: MediaPlayerBarProps) {
  const [muted, setMuted] = useState(false);
  const [showStage, setShowStage] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resolvedAudioUrl = api.resolveMediaUrl(audioUrl);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !resolvedAudioUrl) return;
    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying, resolvedAudioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    audio.muted = muted;
  }, [playbackRate, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !resolvedAudioUrl) return;
    if (Math.abs(audio.currentTime - currentTime) > 0.75) {
      audio.currentTime = currentTime;
    }
  }, [currentTime, resolvedAudioUrl]);

  const effectiveDuration = useMemo(() => {
    const segMax = segments.length > 0 ? Math.max(...segments.map((s) => s.end_time)) : 0;
    return Math.max(duration, segMax, 60);
  }, [duration, segments]);

  const activeSegment = useMemo(() => {
    return (
      segments.find((s) => currentTime >= s.start_time && currentTime <= s.end_time) ||
      segments[0] ||
      null
    );
  }, [segments, currentTime]);

  // Deterministic pseudo-waveform bars for authentic Fireflies audio scrubber look
  const waveformBars = useMemo(() => {
    const count = 72;
    return Array.from({ length: count }, (_, i) => {
      const h = 24 + Math.abs(Math.sin(i * 0.65) * 44 + Math.cos(i * 1.3) * 26);
      return Math.min(95, Math.round(h));
    });
  }, []);

  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  const nextRate = () => {
    const idx = RATES.indexOf(playbackRate);
    onRateChange(RATES[(idx + 1) % RATES.length]);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111322]/95 backdrop-blur-md shadow-2xl lg:pl-14 xl:pr-[340px] no-print">
      {resolvedAudioUrl && (
        <audio
          ref={audioRef}
          src={resolvedAudioUrl}
          onTimeUpdate={(e) => onTimeSync?.(e.currentTarget.currentTime)}
          onEnded={() => onEnded?.()}
          preload="metadata"
        />
      )}
      {/* Optional collapsible Video Recording Preview Stage */}
      {showStage && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-950 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-24 items-center justify-center rounded-xl border-2 transition-all ${
                isPlaying ? "border-[#6D4AFF] shadow-lg shadow-[#6D4AFF]/30" : "border-slate-700"
              } bg-slate-900`}
            >
              {activeSegment ? (
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ backgroundColor: getSpeakerColor(activeSegment.speaker_name) }}
                >
                  {getInitials(activeSegment.speaker_name)}
                </div>
              ) : (
                <Video className="h-6 w-6 text-slate-500" />
              )}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                {isPlaying ? "Speaking Now" : "Recording Stage (Preview)"}
              </div>
              <div className="text-sm font-semibold text-white">
                {activeSegment ? activeSegment.speaker_name : title}
              </div>
              {activeSegment && (
                <p className="text-xs text-slate-300 max-w-2xl line-clamp-1 mt-0.5">
                  “{activeSegment.text}”
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowStage(false)}
            className="text-xs text-slate-400 hover:text-white"
          >
            Hide stage
          </button>
        </div>
      )}

      <div className="px-4 sm:px-6 py-3 flex flex-col gap-2">
        <div className="flex items-center gap-3 sm:gap-5">
          {/* Playback controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSeek(Math.max(0, currentTime - 10))}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              title="Back 10s"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#6D4AFF] hover:bg-[#5B38EB] text-white shadow-md shadow-[#6D4AFF]/25 transition-transform active:scale-95"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSeek(Math.min(effectiveDuration, currentTime + 10))}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              title="Forward 10s"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>

          {/* Timestamp */}
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0 w-24">
            {formatTimestamp(currentTime)}{" "}
            <span className="text-slate-400">/ {formatTimestamp(effectiveDuration)}</span>
          </div>

          {/* Interactive Waveform + Seek Bar */}
          <div className="relative flex-1 flex flex-col justify-center group">
            {/* Waveform bars visual */}
            <div className="flex items-end gap-[2px] h-6 pointer-events-none select-none overflow-hidden">
              {waveformBars.map((height, idx) => {
                const barPct = (idx / waveformBars.length) * 100;
                const played = barPct <= progressPct;
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-full transition-colors ${
                      played
                        ? "bg-[#6D4AFF]"
                        : "bg-slate-200 dark:bg-slate-700/70"
                    }`}
                    style={{ height: `${height}%` }}
                  />
                );
              })}
            </div>

            {/* Chapter & Soundbite pins */}
            <div className="relative h-0">
              {chapters.map((ch) => {
                const leftPct = Math.min(99, (ch.start_time / effectiveDuration) * 100);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSeek(ch.start_time)}
                    style={{ left: `${leftPct}%` }}
                    title={`Chapter: ${ch.title} (${formatTimestamp(ch.start_time)})`}
                    className="absolute -top-7 h-2 w-2 -translate-x-1/2 rounded-full bg-sky-500 ring-2 ring-white dark:ring-[#111322] z-10"
                  />
                );
              })}
              {segments
                .filter((s) => s.is_soundbite)
                .map((sb) => {
                  const leftPct = Math.min(99, (sb.start_time / effectiveDuration) * 100);
                  return (
                    <button
                      key={sb.id}
                      type="button"
                      onClick={() => onSeek(sb.start_time)}
                      style={{ left: `${leftPct}%` }}
                      title={`Soundbite by ${sb.speaker_name} (${formatTimestamp(sb.start_time)})`}
                      className="absolute -top-7 -translate-x-1/2 text-amber-500 z-10"
                    >
                      <Star className="h-2.5 w-2.5 fill-current" />
                    </button>
                  );
                })}
            </div>

            {/* Invisible range input spanning waveform for smooth click & drag scrubbing */}
            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.5}
              value={currentTime}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Seek audio timeline"
            />
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {activeSegment && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 max-w-[150px] truncate">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: getSpeakerColor(activeSegment.speaker_name) }}
                />
                {activeSegment.speaker_name}
              </span>
            )}
            <button
              type="button"
              onClick={nextRate}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#6D4AFF]"
              title="Playback speed"
            >
              {playbackRate}x
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="hidden sm:inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowStage((s) => !s)}
              className={`rounded-lg p-1.5 transition-colors ${
                showStage
                  ? "bg-[#6D4AFF]/15 text-[#6D4AFF]"
                  : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
              title="Toggle video stage preview"
            >
              <Video className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
