"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastContext";
import { api } from "@/lib/api";
import { MeetingDetail, PlatformType } from "@/types/meeting";

interface EditMeetingModalProps {
  open: boolean;
  meeting: MeetingDetail | null;
  onClose: () => void;
  onUpdated: (meeting: MeetingDetail) => void;
}

function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EditMeetingModal({ open, meeting, onClose, onUpdated }: EditMeetingModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [platform, setPlatform] = useState<PlatformType>("zoom");
  const [participants, setParticipants] = useState("");
  const [tags, setTags] = useState("");
  const [summaryOverview, setSummaryOverview] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (meeting) {
      setTitle(meeting.title);
      setMeetingDate(toLocalDateTimeInput(meeting.meeting_date));
      setPlatform(meeting.platform);
      setParticipants(meeting.participants.map((p) => p.name).join(", "));
      setTags(meeting.tags.map((t) => t.name).join(", "));
      setSummaryOverview(meeting.summary_overview);
    }
  }, [meeting]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meeting) return;
    setSaving(true);
    try {
      const updated = await api.updateMeeting(meeting.id, {
        title: title.trim(),
        meeting_date: meetingDate ? new Date(meetingDate).toISOString() : undefined,
        platform,
        participants: participants.split(",").map((s) => s.trim()).filter(Boolean),
        tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
        summary_overview: summaryOverview,
      });
      showToast("Meeting details updated");
      onUpdated(updated);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Meeting Details">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Meeting Date & Time
            </label>
            <input
              type="datetime-local"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Platform
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as PlatformType)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            >
              <option value="zoom">Zoom</option>
              <option value="google_meet">Google Meet</option>
              <option value="teams">Microsoft Teams</option>
              <option value="upload">Uploaded</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tags
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Participants (comma-separated)
          </label>
          <input
            type="text"
            value={participants}
            onChange={(e) => setParticipants(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            AI Overview
          </label>
          <textarea
            rows={4}
            value={summaryOverview}
            onChange={(e) => setSummaryOverview(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] p-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-sm font-medium text-white"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
