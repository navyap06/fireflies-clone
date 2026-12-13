"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Crown,
  Sparkles,
  Plus,
  Search,
  Copy,
  Check,
  Zap,
  ExternalLink,
  Rss,
  Calendar,
  Mail,
  Video,
  Lock,
  Globe,
  Bot,
  MessageSquare,
  Mic,
  Users,
  SlidersHorizontal,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastContext";

export type TeamSection =
  | "recording"
  | "compliance"
  | "ai"
  | "live_meeting"
  | "rules"
  | "members";

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-label={label}
      className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${
        checked ? "bg-[#6D4AFF]" : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span
        className={`block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function TeamPolicySelect({
  defaultVal = "Allow teammates to choose",
}: {
  defaultVal?: string;
}) {
  const [val, setVal] = useState(defaultVal);
  return (
    <select
      value={val}
      onChange={(e) => setVal(e.target.value)}
      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
    >
      <option>Allow teammates to choose</option>
      <option>Enabled for all teammates</option>
      <option>Disabled for all teammates</option>
    </select>
  );
}

export function TeamSettingsPanels({
  section,
  userName,
  userEmail,
  avatarColor,
  onOpenInvite,
}: {
  section: TeamSection;
  userName: string;
  userEmail: string;
  avatarColor: string;
  onOpenInvite: () => void;
}) {
  const { showToast } = useToast();
  const [notetakerName, setNotetakerName] = useState("Fireflies.ai Notetaker");
  const [dailyBriefTeam, setDailyBriefTeam] = useState(false);
  const [meetingPrepTeam, setMeetingPrepTeam] = useState(false);
  const [emailAssistantTeam, setEmailAssistantTeam] = useState(false);
  const [memberTab, setMemberTab] = useState<"teammates" | "groups" | "advanced">("teammates");
  const [memberSearch, setMemberSearch] = useState("");
  const [copiedInvite, setCopiedInvite] = useState(false);

  if (section === "recording") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Recording</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                <Calendar className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
                Auto-record meetings
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fireflies notetaker will join and record workspace members’ calendar events.
              </p>
              <TeamPolicySelect />
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Video className="h-3.5 w-3.5 text-slate-400" />
                Capture meeting video
                <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Capture your meeting screen and shared content as video.
              </p>
              <TeamPolicySelect />
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Meeting language</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set the default language for transcripts and summaries across the workspace.
              </p>
              <TeamPolicySelect />
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                Auto-delete meetings
                <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically delete workspace members’ meetings after the set retention period.
              </p>
              <TeamPolicySelect />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Privacy &amp; Access</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                Meeting privacy
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Defaults apply to all new meetings.</p>
              <TeamPolicySelect />
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Globe className="h-3.5 w-3.5 text-slate-400" />
                Public meeting access
                <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Allow anyone to view workspace members’ public meetings without logging in.
              </p>
              <TeamPolicySelect />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email Notification</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              Meeting recap email
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Send a recap email to selected recipients after each meeting for workspace members.
            </p>
            <TeamPolicySelect />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Recording Rules</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Record and restriction rules</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fireflies will record / will not record your workspace member’s meetings if the calendar meeting title has mentioned keywords or emails id or domains.
            </p>
            <TeamPolicySelect />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Notetaker Preference</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <Bot className="h-3.5 w-3.5 text-slate-400" />
              Notetaker name
              <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your Fireflies bot will join meetings using this name. Applies to all future meetings.
            </p>
            <input
              type="text"
              value={notetakerName}
              onChange={(e) => setNotetakerName(e.target.value)}
              placeholder="Fireflies.ai Notetaker Name"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>
      </div>
    );
  }

  if (section === "compliance") {
    return (
      <div className="space-y-2">
        <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Compliance Notification</h2>
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              Notify participants via email
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Notify all participants 1 hour before a meeting that Fireflies will record it.
            </p>
            <TeamPolicySelect />
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
              Meeting chat notification
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Send a message in the meeting chat to let attendees know the meeting is being recorded.
            </p>
            <TeamPolicySelect />
          </div>
        </div>
      </div>
    );
  }

  if (section === "ai") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">AI Skills</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                Who can create AI Skills in the workspace
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AI Skills can be created by selected people in the workspace.
              </p>
              <TeamPolicySelect defaultVal="Allow teammates to create AI Skills" />
            </div>
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                Who can access AI Skills in the workspace
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose who can customize and use AI Skills created in the workspace.
              </p>
              <TeamPolicySelect />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Personal Assistant</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                Who can access personal assistant in the workspace
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose who can view output from personal assistant
              </p>
              <TeamPolicySelect defaultVal="Enable for all teammates" />
            </div>

            <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <Rss className="h-3.5 w-3.5 text-slate-400" />
                  Daily Brief
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Get daily updates for action items, open questions &amp; blockers.
                </p>
              </div>
              <Toggle
                checked={dailyBriefTeam}
                onChange={setDailyBriefTeam}
                label="Daily Brief"
              />
            </div>

            <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Meeting Prep
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Prepare for your upcoming calls with full context from past discussions.
                </p>
              </div>
              <Toggle
                checked={meetingPrepTeam}
                onChange={setMeetingPrepTeam}
                label="Meeting Prep"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email assistant</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Allow email assistant
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                When off, the email assistant is disabled for all non-admin teammates.
              </p>
            </div>
            <Toggle
              checked={emailAssistantTeam}
              onChange={setEmailAssistantTeam}
              label="Allow email assistant"
            />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Meeting summaries</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">Workspace template</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Used when no group template or rule applies
                </p>
              </div>
              <select className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3 py-2 text-xs text-slate-900 dark:text-slate-200">
                <option>General Summary</option>
                <option>Sales MEDDIC</option>
                <option>Engineering Standup</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/5">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">User-group templates</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Give a group its own template instead of the workspace one
                </p>
              </div>
              <button
                type="button"
                onClick={() => showToast("User-group templates require Business/Enterprise.", "info")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1C1D27] px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" /> Add user group
              </button>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Meeting rules</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use a template for meetings that match a condition, like a title keyword
              </p>
              <button
                type="button"
                onClick={() => showToast("Meeting summary rule builder opened.", "info")}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] hover:border-[#6D4AFF] py-2 text-xs text-slate-700 dark:text-slate-200 transition-colors"
              >
                + Add rule
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "live_meeting") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Real-Time Pane Notification</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Real-time pane notification
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time pane link shared via email to participants for meetings in the workspace.
              </p>
              <TeamPolicySelect />
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                Send key takeaways on meeting chat
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                For workspace meetings, action items will be sent in the meeting chat 5 minutes before the call ends.
              </p>
              <TeamPolicySelect />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Talk to Fireflies</h2>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                Interact with Fireflies
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Workspace members can interact with Fireflies through chat or voice to ask questions or search the web.
              </p>
              <TeamPolicySelect />
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Mic className="h-3.5 w-3.5 text-slate-400" />
                Voice Triggers
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Workspace members can say “Hey Fireflies” to activate and ask questions about the current meeting.
              </p>
              <TeamPolicySelect />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "rules") {
    return (
      <div className="py-8 flex flex-col items-center text-center space-y-5">
        <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px]">
            <span className="rounded-md bg-sky-500/15 border border-sky-500/25 px-2.5 py-1 text-sky-700 dark:text-sky-300 -rotate-2">
              Add to #sales
            </span>
            <span className="rounded-md bg-sky-500/15 border border-sky-500/25 px-2.5 py-1 text-sky-700 dark:text-sky-300 rotate-2">
              Share with @design-team
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-3.5 flex items-center gap-3 text-left text-xs text-slate-700 dark:text-slate-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#6D4AFF] text-white">
              <Zap className="h-3.5 w-3.5" />
            </span>
            <span>Share with...</span>
          </div>
        </div>

        <div className="space-y-2 max-w-md">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Automate what happens after every meeting
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Create rules to automatically route meetings to channels, share them with the right teams, or apply privacy settings based on meeting details.
          </p>
        </div>

        <div className="flex flex-col gap-2 w-48">
          <Link
            href="/upgrade"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] py-2 text-xs font-semibold text-white"
          >
            <Zap className="h-3.5 w-3.5" />
            Upgrade To Enterprise
          </Link>
          <button
            type="button"
            onClick={() => showToast("Rules automate channel routing & CRM sharing.", "info")}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191A23] py-2 text-xs text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            How To Use Rules <ExternalLink className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    /* Teammates and groups (Image 12) */
    <div className="space-y-5">
      <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#14151D] p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setMemberTab("teammates")}
          className={`rounded-lg px-3 py-1.5 ${
            memberTab === "teammates" ? "bg-white dark:bg-[#242632] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          1 Teammate
        </button>
        <button
          type="button"
          onClick={() => setMemberTab("groups")}
          className={`rounded-lg px-3 py-1.5 ${
            memberTab === "groups" ? "bg-white dark:bg-[#242632] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          0 User Groups
        </button>
        <button
          type="button"
          onClick={() => setMemberTab("advanced")}
          className={`rounded-lg px-3 py-1.5 ${
            memberTab === "advanced" ? "bg-white dark:bg-[#242632] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          Advanced Settings
        </button>
      </div>

      {memberTab === "teammates" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search teammates"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Invite Teammate
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(`${window.location.origin}/register?invite=team`)
                  .catch(() => {});
                setCopiedInvite(true);
                showToast("Team invite link copied!");
                window.setTimeout(() => setCopiedInvite(false), 1800);
              }}
              className="rounded-xl bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/20 hover:bg-[#6D4AFF]/25 p-2 text-[#6D4AFF] dark:text-[#C4B5FD]"
              title="Copy invite link"
            >
              {copiedInvite ? <Check className="h-4 w-4 text-emerald-500 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">All teammates (1)</div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-4 flex items-center gap-3">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: avatarColor }}
            >
              {userName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                {userName}
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                  ADMIN
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{userEmail}</div>
            </div>
          </div>
        </div>
      )}

      {memberTab === "groups" && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-8 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <Users className="h-6 w-6 text-slate-400 mx-auto" />
          <div className="font-semibold text-slate-900 dark:text-white">0 User Groups</div>
          <p>Organize teammates into groups like Sales, Product, or Engineering.</p>
        </div>
      )}

      {memberTab === "advanced" && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <SlidersHorizontal className="h-4 w-4 text-[#6D4AFF] dark:text-[#A78BFA]" />
            Workspace Domain Auto-Join
          </div>
          <p className="text-slate-500 dark:text-slate-400">
            Allow verified colleagues from your company email domain to request access to this workspace.
          </p>
        </div>
      )}
    </div>
  );
}
