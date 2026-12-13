"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, X } from "lucide-react";
import { api } from "@/lib/api";
import { MeetingListItem } from "@/types/meeting";
import { MeetingCard } from "@/components/meetings/MeetingCard";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";
import { DeleteConfirmModal } from "@/components/meetings/DeleteConfirmModal";
import { useToast } from "@/components/ui/ToastContext";

export default function UploadAudioVideoPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [showBanner, setShowBanner] = useState(true);
  const [uploads, setUploads] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MeetingListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dragging, setDragging] = useState(false);

  const loadUploads = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listMeetings({ platform: "upload" });
      setUploads(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUploads();
  }, [loadUploads]);

  const handleQuickFile = async (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["txt", "vtt", "json"].includes(ext)) {
      setCreateOpen(true);
      showToast("Tip: Use .txt, .vtt, or .json transcript files for instant AI parsing.", "info");
      return;
    }
    const fd = new FormData();
    fd.append("title", file.name.replace(/\.[^.]+$/, ""));
    fd.append("platform", "upload");
    fd.append("participants", "NAVYA");
    fd.append("tags", "upload");
    fd.append("file", file);
    try {
      const created = await api.uploadMeetingTranscript(fd);
      showToast(`Uploaded "${created.title}" with AI summary!`);
      router.push(`/meetings/${created.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteMeeting(deleteTarget.id);
      setUploads((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Blue Info Banner matching Video 00:07 */}
      {showBanner && (
        <div className="relative bg-sky-50 dark:bg-[#0D2E3F] border-b border-sky-200 dark:border-sky-500/20 px-4 py-2 text-center text-xs text-sky-900 dark:text-sky-100">
          Uploads are moving — you’ll find them on the{" "}
          <button
            type="button"
            onClick={() => router.push("/meetings?tab=uploads")}
            className="underline font-medium hover:text-sky-700 dark:hover:text-white"
          >
            Meetings page
          </button>{" "}
          soon.
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sky-600 dark:text-sky-200 hover:text-sky-900 dark:hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="max-w-3xl w-full mx-auto px-6 py-10 space-y-8 flex-1">
        {/* Drag-and-Drop Upload Box matching Video 00:07 */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleQuickFile(file);
          }}
          className={`rounded-2xl border-2 border-dashed p-10 text-center space-y-4 transition-colors ${
            dragging
              ? "border-[#6D4AFF] bg-[#6D4AFF]/10"
              : "border-slate-300 dark:border-white/15 bg-white dark:bg-[#12131A]"
          }`}
        >
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300">
            <Upload className="h-5 w-5" />
          </div>

          <div className="space-y-1">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              Upload a file to generate a transcript
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Browse or drag and drop .txt, .vtt, .json transcripts (plus MP3, M4A, WAV, MP4, WEBM).
            </p>
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <label className="cursor-pointer rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white transition-colors">
              Browse Files
              <input
                type="file"
                accept=".txt,.vtt,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleQuickFile(file);
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="rounded-lg border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#1A1B24] hover:border-[#6D4AFF] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
            >
              Paste / Form
            </button>
          </div>
        </div>

        {/* Recent Uploads Section */}
        {loading ? (
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-[#14151E] animate-pulse" />
        ) : uploads.length === 0 ? (
          <div className="py-10 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
            You have no recent uploads!
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recent Uploads ({uploads.length})
            </div>
            {uploads.map((m) => (
              <MeetingCard key={m.id} meeting={m} onDelete={(item) => setDeleteTarget(item)} />
            ))}
          </div>
        )}
      </div>

      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => router.push(`/meetings/${created.id}`)}
      />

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
