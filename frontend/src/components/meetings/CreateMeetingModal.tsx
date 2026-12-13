"use client";

import React, { useState } from "react";
import { Upload, FileText, ListPlus, Sparkles, Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastContext";
import { api } from "@/lib/api";
import { MeetingDetail, PlatformType } from "@/types/meeting";

interface CreateMeetingModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (meeting: MeetingDetail) => void;
}

const SAMPLE_TRANSCRIPT = `[00:05] Alex Morgan: Thanks everyone for joining our Q1 Launch Readiness sync.
[00:22] Sarah Chen: Backend API latency is down to 120ms and the SQLite schema migration is complete.
[00:45] Marcus Vance: I will finalize the onboarding checklist and share the beta link by Thursday.
[01:08] Alex Morgan: Awesome. Let's schedule a final QA walkthrough with the design team tomorrow afternoon.`;

export function CreateMeetingModal({ open, onClose, onCreated }: CreateMeetingModalProps) {
  const { showToast } = useToast();
  const [mode, setMode] = useState<"paste" | "upload" | "form">("paste");
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<PlatformType>("zoom");
  const [participants, setParticipants] = useState("Alex Morgan, Sarah Chen");
  const [tags, setTags] = useState("product, engineering");
  const [rawTranscript, setRawTranscript] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState([
    { speaker_name: "Alex Morgan", start_time: 0, end_time: 15, text: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setTitle("");
    setPlatform("zoom");
    setParticipants("Alex Morgan, Sarah Chen");
    setTags("product, engineering");
    setRawTranscript("");
    setFile(null);
    setRows([{ speaker_name: "Alex Morgan", start_time: 0, end_time: 15, text: "" }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Please enter a meeting title.", "error");
      return;
    }

    setSubmitting(true);
    try {
      let created: MeetingDetail;
      if (mode === "upload") {
        if (!file) {
          showToast("Please choose a .txt, .vtt, or .json transcript file.", "error");
          setSubmitting(false);
          return;
        }
        const fd = new FormData();
        fd.append("title", title.trim());
        fd.append("platform", platform);
        fd.append("participants", participants);
        fd.append("tags", tags);
        fd.append("file", file);
        created = await api.uploadMeetingTranscript(fd);
      } else if (mode === "paste") {
        if (!rawTranscript.trim()) {
          showToast("Please paste transcript text or load the sample.", "error");
          setSubmitting(false);
          return;
        }
        created = await api.createMeeting({
          title: title.trim(),
          platform,
          participants: participants.split(",").map((s) => s.trim()).filter(Boolean),
          tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
          raw_transcript: rawTranscript,
        });
      } else {
        const validRows = rows.filter((r) => r.text.trim());
        if (validRows.length === 0) {
          showToast("Add at least one transcript line.", "error");
          setSubmitting(false);
          return;
        }
        created = await api.createMeeting({
          title: title.trim(),
          platform,
          participants: participants.split(",").map((s) => s.trim()).filter(Boolean),
          tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
          segments: validRows,
        });
      }

      showToast("Meeting created with AI summary & action items!");
      reset();
      onCreated(created);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create meeting", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transcribe / Import Meeting"
      subtitle="Upload a .txt, .vtt, or .json transcript or paste text to auto-generate AI summary & tasks."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
          {[
            { id: "paste", label: "Paste Transcript", icon: FileText },
            { id: "upload", label: "Upload File", icon: Upload },
            { id: "form", label: "Structured Form", icon: ListPlus },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as "paste" | "upload" | "form")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all ${
                  active
                    ? "bg-white dark:bg-[#1E2136] text-[#6D4AFF] shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Meeting Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q1 Product Kickoff Sync"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Source Platform
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as PlatformType)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            >
              <option value="zoom">Zoom</option>
              <option value="google_meet">Google Meet</option>
              <option value="teams">Microsoft Teams</option>
              <option value="upload">Uploaded Audio/Text</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Participants (comma-separated)
            </label>
            <input
              type="text"
              value={participants}
              onChange={(e) => setParticipants(e.target.value)}
              placeholder="Alex Morgan, Sarah Chen"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tags / Topics (comma-separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="product, engineering, sales"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>

        {mode === "paste" && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Transcript Text
              </label>
              <button
                type="button"
                onClick={() => setRawTranscript(SAMPLE_TRANSCRIPT)}
                className="text-xs font-medium text-[#6D4AFF] hover:underline"
              >
                Insert sample transcript
              </button>
            </div>
            <textarea
              rows={7}
              value={rawTranscript}
              onChange={(e) => setRawTranscript(e.target.value)}
              placeholder="[00:05] Alex: Welcome everyone!&#10;[00:18] Sarah: I will share the updated metrics today."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] p-3.5 text-sm font-mono text-slate-800 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        )}

        {mode === "upload" && (
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0F111D]/60 p-8 cursor-pointer hover:border-[#6D4AFF] transition-colors">
            <Upload className="h-8 w-8 text-[#6D4AFF] mb-2" />
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {file ? file.name : "Click to select .txt, .vtt, or .json transcript"}
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Supports WebVTT cues, speaker-prefixed text, or JSON utterance arrays
            </span>
            <input
              type="file"
              accept=".txt,.vtt,.json"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        )}

        {mode === "form" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Transcript Utterances
              </span>
              <button
                type="button"
                onClick={() => {
                  const lastEnd = rows[rows.length - 1]?.end_time || 0;
                  setRows([
                    ...rows,
                    { speaker_name: "Sarah Chen", start_time: lastEnd + 1, end_time: lastEnd + 15, text: "" },
                  ]);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6D4AFF] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add line
              </button>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-800 p-2"
                >
                  <input
                    type="text"
                    value={row.speaker_name}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx].speaker_name = e.target.value;
                      setRows(next);
                    }}
                    placeholder="Speaker"
                    className="col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={row.start_time}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx].start_time = Number(e.target.value);
                      next[idx].end_time = Math.max(next[idx].end_time, next[idx].start_time + 5);
                      setRows(next);
                    }}
                    placeholder="Sec"
                    className="col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={row.text}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx].text = e.target.value;
                      setRows(next);
                    }}
                    placeholder="Spoken utterance..."
                    className="col-span-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => rows.length > 1 && setRows(rows.filter((_, i) => i !== idx))}
                    className="col-span-1 flex justify-center text-slate-400 hover:text-rose-500"
                    aria-label="Remove line"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-60 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? "Processing..." : "Create & Generate AI Notes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
