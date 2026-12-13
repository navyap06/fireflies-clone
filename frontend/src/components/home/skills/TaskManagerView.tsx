"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ListChecks,
  Plus,
  Check,
  Trash2,
  ArrowUp,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";
import { api } from "@/lib/api";
import { ActionItem, MeetingListItem } from "@/types/meeting";
import { useToast } from "@/components/ui/ToastContext";

export function TaskManagerView() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"mine" | "all">("mine");
  const [tasks, setTasks] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<MeetingListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showNewInput, setShowNewInput] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [prompt, setPrompt] = useState("");
  const [aiReply, setAiReply] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [taskList, meetingList] = await Promise.all([
        api.listAllActionItems(),
        api.listMeetings(),
      ]);
      setTasks(taskList);
      setMeetings(meetingList);
      if (meetingList.length > 0) {
        setSelectedMeetingId((prev) => prev ?? meetingList[0].id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load tasks", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateTask = async (titleToSave: string) => {
    const clean = titleToSave.trim();
    if (!clean) return;
    const targetMid = selectedMeetingId ?? meetings[0]?.id;
    if (!targetMid) {
      showToast("Create a meeting first to attach tasks.", "error");
      return;
    }
    try {
      const created = await api.createActionItem(targetMid, {
        title: clean,
        assignee: "NAVYA",
        priority: "medium",
      });
      setTasks((prev) => [created, ...prev]);
      setNewTaskTitle("");
      setShowNewInput(false);
      showToast("Task added");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add task", "error");
    }
  };

  const toggleTask = async (item: ActionItem) => {
    try {
      const updated = await api.updateActionItem(item.id, { completed: !item.completed });
      setTasks((prev) => prev.map((t) => (t.id === item.id ? updated : t)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const removeTask = async (id: number) => {
    try {
      await api.deleteActionItem(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast("Task removed");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  const askTaskBot = async (customPrompt?: string) => {
    const q = (customPrompt ?? prompt).trim();
    if (!q) return;
    if (!customPrompt) setPrompt("");
    try {
      const res = await api.aiChat({ message: q, tool_key: "task_manager" });
      setAiReply(res.reply.content);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Task assistant error", "error");
    }
  };

  const visibleTasks = tab === "mine" ? tasks.filter((t) => !t.completed) : tasks;

  return (
    <div className="flex-1 flex flex-col justify-between px-4 sm:px-8 py-6 min-h-[calc(100vh-3.5rem)] bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100">
      {/* Top Pill */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] px-3.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs">
          <ListChecks className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
          Task Manager
        </div>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-3xl mx-auto my-6 space-y-4 flex-1">
        {/* Toolbar matching Screenshot 4 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#151620] p-0.5">
            <button
              type="button"
              onClick={() => setTab("mine")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === "mine" ? "bg-white dark:bg-[#242636] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              My Tasks
            </button>
            <button
              type="button"
              onClick={() => setTab("all")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === "all" ? "bg-white dark:bg-[#242636] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              All Tasks
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300"
            >
              Group by <strong className="text-slate-900 dark:text-white">Created date</strong>
              <ChevronDown className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setShowNewInput(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              New task
            </button>
          </div>
        </div>

        {/* Work apps connect banner */}
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="h-5 w-5 rounded bg-rose-500/20 text-rose-500 dark:text-rose-400 flex items-center justify-center font-bold text-[10px]">
                A
              </span>
              <span className="h-5 w-5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-[10px]">
                M
              </span>
              <span className="h-5 w-5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-[10px]">
                T
              </span>
            </div>
            <span className="text-slate-600 dark:text-slate-300">
              Automatically send all your tasks to your work apps.
            </span>
          </div>
          <Link href="/integrations" className="font-semibold text-[#6D4AFF] dark:text-[#A78BFA] hover:underline shrink-0">
            Connect
          </Link>
        </div>

        {/* Today Section */}
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <span className="h-2 w-2 rounded-full bg-[#6D4AFF]" />
            Today <span className="text-slate-400 dark:text-slate-500 font-normal">{visibleTasks.length}</span>
          </div>

          {showNewInput ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateTask(newTaskTitle);
              }}
              className="rounded-xl border border-[#6D4AFF] bg-white dark:bg-[#151620] p-3 flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Type a task and press Enter..."
                autoFocus
                className="flex-1 min-w-[200px] bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              {meetings.length > 0 && (
                <select
                  value={selectedMeetingId ?? meetings[0].id}
                  onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-2 py-1 text-[11px] text-slate-700 dark:text-slate-300 max-w-[180px]"
                >
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="submit"
                className="rounded-lg bg-[#6D4AFF] px-3 py-1 text-xs font-semibold text-white"
              >
                Add
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowNewInput(true)}
              className="flex w-full items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] hover:border-[#6D4AFF] px-4 py-3 text-xs text-slate-500 dark:text-slate-400 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New Task
            </button>
          )}

          {loading ? (
            <div className="h-20 rounded-xl bg-slate-200 dark:bg-[#151620] animate-pulse" />
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {visibleTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#151620] px-4 py-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task)}
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      task.completed
                        ? "bg-[#6D4AFF] border-[#6D4AFF] text-white"
                        : "border-slate-300 dark:border-slate-600 hover:border-[#6D4AFF]"
                    }`}
                  >
                    {task.completed && <Check className="h-3 w-3" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div
                      className={`${
                        task.completed ? "line-through text-slate-400 dark:text-slate-500" : "text-slate-900 dark:text-slate-100 font-medium"
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{task.assignee}</span>
                      {task.meeting_title && (
                        <Link
                          href={`/meetings/${task.meeting_id}`}
                          className="inline-flex items-center gap-0.5 text-[#6D4AFF] dark:text-[#A78BFA] hover:underline"
                        >
                          {task.meeting_title}
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    className="text-slate-400 hover:text-rose-500"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {aiReply && (
            <div className="rounded-xl border border-[#6D4AFF]/30 bg-[#6D4AFF]/10 p-3.5 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line">
              {aiReply}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Chips + Prompt Bar matching Screenshot 4 */}
      <div className="w-full max-w-3xl mx-auto space-y-2.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => askTaskBot("Plan my day based on my open tasks")}
            className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] hover:border-[#6D4AFF] px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 transition-colors"
          >
            Plan my day
          </button>
          <button
            type="button"
            onClick={() => askTaskBot("List my to-dos for today")}
            className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171822] hover:border-[#6D4AFF] px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 transition-colors"
          >
            Add my to-dos for today
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askTaskBot();
          }}
          className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#171822] px-4 py-2.5 flex items-center gap-3 shadow-xs"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about your tasks or add a new one"
            className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF]/90 hover:bg-[#6D4AFF] text-white"
            aria-label="Ask about tasks"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
