"use client";

import React, { useState } from "react";
import { Check, Plus, Trash2, Pencil, Clock, Calendar, User } from "lucide-react";
import { ActionItem, PriorityType } from "@/types/meeting";
import { api } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import { useToast } from "@/components/ui/ToastContext";

interface ActionItemsPanelProps {
  meetingId: number;
  items: ActionItem[];
  participants: string[];
  onItemsChange: (items: ActionItem[]) => void;
  onSeek: (time: number) => void;
}

function getTodayLocalIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function ActionItemsPanel({
  meetingId,
  items,
  participants,
  onItemsChange,
  onSeek,
}: ActionItemsPanelProps) {
  const { showToast } = useToast();
  const todayIso = getTodayLocalIso();
  const [filter, setFilter] = useState<"all" | "open" | "completed">("all");
  const [newTitle, setNewTitle] = useState("");
  const [newAssignee, setNewAssignee] = useState(participants[0] || "Alex Morgan");
  const [newPriority, setNewPriority] = useState<PriorityType>("medium");
  const [newDue, setNewDue] = useState("");
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editPriority, setEditPriority] = useState<PriorityType>("medium");
  const [editDue, setEditDue] = useState("");

  const filtered = items.filter((item) => {
    if (filter === "open") return !item.completed;
    if (filter === "completed") return item.completed;
    return true;
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (newDue && newDue < todayIso) {
      showToast("Due date cannot be in the past", "error");
      return;
    }
    setAdding(true);
    try {
      const created = await api.createActionItem(meetingId, {
        title: newTitle.trim(),
        assignee: newAssignee.trim() || "Unassigned",
        priority: newPriority,
        due_date: newDue || null,
      });
      onItemsChange([...items, created]);
      setNewTitle("");
      setNewDue("");
      showToast("Action item added");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add action item", "error");
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (item: ActionItem) => {
    try {
      const updated = await api.updateActionItem(item.id, { completed: !item.completed });
      onItemsChange(items.map((x) => (x.id === item.id ? updated : x)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update task", "error");
    }
  };

  const startEdit = (item: ActionItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditAssignee(item.assignee);
    setEditPriority(item.priority);
    setEditDue(item.due_date || "");
  };

  const saveEdit = async (itemId: number) => {
    if (!editTitle.trim()) return;
    const existingItem = items.find((x) => x.id === itemId);
    const prevDue = existingItem?.due_date || "";
    if (editDue && editDue !== prevDue && editDue < todayIso) {
      showToast("Due date cannot be in the past", "error");
      return;
    }
    try {
      const updated = await api.updateActionItem(itemId, {
        title: editTitle.trim(),
        assignee: editAssignee.trim() || "Unassigned",
        priority: editPriority,
        due_date: editDue || null,
      });
      onItemsChange(items.map((x) => (x.id === itemId ? updated : x)));
      setEditingId(null);
      showToast("Action item updated");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleDelete = async (itemId: number) => {
    try {
      await api.deleteActionItem(itemId);
      onItemsChange(items.filter((x) => x.id !== itemId));
      showToast("Action item deleted");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  const priorityBadge = (p: PriorityType) => {
    if (p === "high") return "bg-rose-500/12 text-rose-600 dark:text-rose-400";
    if (p === "low") return "bg-slate-500/12 text-slate-600 dark:text-slate-400";
    return "bg-amber-500/12 text-amber-600 dark:text-amber-400";
  };

  return (
    <div className="space-y-4">
      {/* Add Task Card */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-4 shadow-xs space-y-3"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a new action item or follow-up..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F111D] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#6D4AFF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !newTitle.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={newAssignee}
            onChange={(e) => setNewAssignee(e.target.value)}
            placeholder="Assignee"
            list="participant-suggestions"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 w-36"
          />
          <datalist id="participant-suggestions">
            {participants.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as PriorityType)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
          <input
            type="date"
            min={todayIso}
            value={newDue}
            onChange={(e) => setNewDue(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
          />
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
          {(["all", "open", "completed"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? "bg-white dark:bg-[#1E2136] text-[#6D4AFF] shadow-xs"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          {items.filter((i) => i.completed).length} of {items.length} completed
        </span>
      </div>

      {/* Items List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
            No action items in this view.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141625] p-3.5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700"
            >
              {editingId === item.id ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-lg border border-[#6D4AFF] bg-white dark:bg-[#0F111D] px-3 py-1.5 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={editAssignee}
                      onChange={(e) => setEditAssignee(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2.5 py-1 text-xs w-36"
                    />
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as PriorityType)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2 py-1 text-xs"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <input
                      type="date"
                      min={item.due_date && item.due_date < todayIso ? item.due_date : todayIso}
                      value={editDue}
                      onChange={(e) => setEditDue(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F111D] px-2 py-1 text-xs"
                    />
                    <div className="ml-auto flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="rounded-lg bg-[#6D4AFF] px-3 py-1 text-xs font-medium text-white"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      item.completed
                        ? "bg-[#6D4AFF] border-[#6D4AFF] text-white"
                        : "border-slate-300 dark:border-slate-600 hover:border-[#6D4AFF]"
                    }`}
                    aria-label="Toggle action item"
                  >
                    {item.completed && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm leading-snug ${
                        item.completed
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "text-slate-800 dark:text-slate-100 font-medium"
                      }`}
                    >
                      {item.title}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-600 dark:text-slate-300">
                        <User className="h-3 w-3" /> {item.assignee}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 font-medium capitalize ${priorityBadge(item.priority)}`}>
                        {item.priority}
                      </span>
                      {item.due_date && (
                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          <Calendar className="h-3 w-3" /> {item.due_date}
                        </span>
                      )}
                      {item.source_timestamp !== null && (
                        <button
                          type="button"
                          onClick={() => onSeek(item.source_timestamp!)}
                          className="inline-flex items-center gap-1 text-[#6D4AFF] hover:underline font-mono"
                        >
                          <Clock className="h-3 w-3" /> {formatTimestamp(item.source_timestamp)}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Edit action item"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      aria-label="Delete action item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
