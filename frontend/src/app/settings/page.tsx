"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  MessageSquare,
  SlidersHorizontal,
  Video,
  Bell,
  Bot,
  Sparkles,
  BookOpen,
  Code2,
  Lock,
  Gift,
  UserCheck,
  Shield,
  Sun,
  Moon,
  Monitor,
  Crown,
  Plus,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  Mail,
  X,
  HelpCircle,
  ExternalLink,
  Trash2,
  LogOut,
  ChevronDown,
  Send,
  Users,
  Pencil,
  Repeat,
  UserMinus,
  XCircle,
} from "lucide-react";
import { useTheme } from "@/components/ui/ThemeContext";
import { useToast } from "@/components/ui/ToastContext";
import { useAuth } from "@/components/ui/AuthContext";
import { InviteTeamModal } from "@/components/modals/InviteTeamModal";
import {
  TeamSettingsPanels,
  TeamSection,
} from "@/components/settings/TeamSettingsPanels";

type SettingsSection =
  | "appearance"
  | "recording"
  | "compliance"
  | "assistants"
  | "ai"
  | "live_assist"
  | "knowledge"
  | "mcp"
  | "cookies"
  | "account"
  | "security";

const NAV_ITEMS: Array<{
  id: SettingsSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}> = [
  { id: "appearance", label: "Language & Appearance", icon: SlidersHorizontal, keywords: "theme dark light system language" },
  { id: "recording", label: "Recording & Privacy", icon: Video, keywords: "auto record video language delete" },
  { id: "compliance", label: "Compliance Notification", icon: Bell, keywords: "notify email chat end compliance" },
  { id: "assistants", label: "Assistants", icon: Bot, keywords: "email slack assistant" },
  { id: "ai", label: "AI Settings", icon: Sparkles, keywords: "skills topic tracker vocabulary summary template" },
  { id: "live_assist", label: "Live Assist", icon: MessageSquare, keywords: "real-time pane talk to fireflies voice trigger" },
  { id: "knowledge", label: "Knowledge Base", icon: BookOpen, keywords: "knowledge base sources sales" },
  { id: "mcp", label: "MCP & API", icon: Code2, keywords: "mcp api key developer webhook" },
  { id: "cookies", label: "Cookies", icon: Lock, keywords: "cookies privacy analytics" },
];

const TEAM_NAV_ITEMS: Array<{
  id: TeamSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "recording", label: "Recording & Privacy", icon: Video },
  { id: "compliance", label: "Compliance Notification", icon: Bell },
  { id: "ai", label: "AI Settings", icon: Sparkles },
  { id: "live_meeting", label: "Live Meeting", icon: MessageSquare },
  { id: "rules", label: "Rules", icon: SlidersHorizontal },
  { id: "members", label: "Teammates and groups", icon: Users },
];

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
        className={`block h-4 w-4 rounded-full bg-white transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setThemePreference } = useTheme();
  const { showToast } = useToast();
  const { user, logout } = useAuth();

  const [scope, setScope] = useState<"personal" | "team">("personal");
  const [section, setSection] = useState<SettingsSection>("appearance");
  const [teamSection, setTeamSection] = useState<TeamSection>("recording");
  const [teamAlertOpen, setTeamAlertOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [teamName, setTeamName] = useState(`${user?.name || "NAVYA"}'s Team`);
  const [assistantTab, setAssistantTab] = useState<"email" | "slack">("email");
  const [searchQuery, setSearchQuery] = useState("");
  const [showPromo, setShowPromo] = useState(true);
  const [showEmailBanner, setShowEmailBanner] = useState(true);

  // Appearance & Language
  const [displayLang, setDisplayLang] = useState("English");

  // Recording & Privacy
  const [autoRecord, setAutoRecord] = useState(true);
  const [autoRecordRule, setAutoRecordRule] = useState("Record all calendar events with a meeting link");
  const [captureVideo, setCaptureVideo] = useState(false);
  const [meetingLang, setMeetingLang] = useState("English (Global)");
  const [autoDelete, setAutoDelete] = useState(false);

  // Compliance
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [chatNotification, setChatNotification] = useState(true);
  const [editingChatMsg, setEditingChatMsg] = useState(false);
  const [chatMsgText, setChatMsgText] = useState(
    "NAVYA invited Fireflies.ai here to record & take notes. By continuing, you agree to the meeting recording notice."
  );
  const [endNotification, setEndNotification] = useState(true);

  // AI Settings
  const [skillsAccess, setSkillsAccess] = useState("Only me");
  const [topics, setTopics] = useState<string[]>([]);
  const [addingTopic, setAddingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState("");
  const [phrases, setPhrases] = useState<string[]>([]);
  const [addingPhrase, setAddingPhrase] = useState(false);
  const [phraseDraft, setPhraseDraft] = useState("");
  const [summaryTemplate, setSummaryTemplate] = useState("General Summary");

  // Live Assist
  const [rtViaChat, setRtViaChat] = useState(true);
  const [rtViaEmail, setRtViaEmail] = useState(false);
  const [rtEmailScope, setRtEmailScope] = useState("Only me");
  const [sendTakeaways, setSendTakeaways] = useState(true);
  const [chatWithFf, setChatWithFf] = useState(true);
  const [voiceTrigger, setVoiceTrigger] = useState(true);
  const [respondVoice, setRespondVoice] = useState(false);

  // Knowledge Base
  const [kbFolders, setKbFolders] = useState<Array<{ name: string; sources: number }>>([
    { name: "Sales", sources: 0 },
  ]);
  const [creatingKb, setCreatingKb] = useState(false);
  const [kbName, setKbName] = useState("");

  // MCP & API
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [apiKey, setApiKey] = useState("ff_live_98a4c2e17b09d44f81a2c33d9e0f5b12");
  const [revealKey, setRevealKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  // Cookies (Image 1)
  const [functionalityCookies, setFunctionalityCookies] = useState(true);
  const [analyticsCookies, setAnalyticsCookies] = useState(true);
  const [advertisingCookies, setAdvertisingCookies] = useState(true);
  const [personalizationCookies, setPersonalizationCookies] = useState(true);

  // Account
  const [accountName, setAccountName] = useState(user?.name || "NAVYA");

  useEffect(() => {
    if (user?.name) {
      setAccountName(user.name);
      setTeamName(`${user.name}'s Team`);
    }
  }, [user]);

  // Jump to first matching section when searching settings
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const match = NAV_ITEMS.find(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.includes(q)
    );
    if (match) setSection(match.id);
  }, [searchQuery]);

  const userInitial = (user?.name || "N").charAt(0).toUpperCase();
  const userEmail = user?.email || "navya@fireflies.ai";

  return (
    <div className="min-h-screen bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Promo Strip */}
      {showPromo && (
        <div className="relative z-30 bg-gradient-to-r from-[#17122B] via-[#271854] to-[#17122B] border-b border-white/10 px-4 py-1.5 text-center text-xs text-slate-200 flex items-center justify-center gap-2 flex-wrap">
          <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
          <span className="font-bold tracking-wider text-white">BLACK FRIDAY</span>
          <span className="text-slate-400">|</span>
          <span>Your all-in-one AI teammate</span>
          <span className="rounded bg-[#6D4AFF] px-2 py-0.5 text-[10px] font-bold text-white">
            FLAT 30% OFF
          </span>
          <Link
            href="/upgrade"
            className="inline-flex items-center gap-1 text-[#C4B5FD] hover:underline font-medium"
          >
            Subscribe Now <ArrowRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => setShowPromo(false)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            aria-label="Dismiss promo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Left Dedicated Settings Sidebar matching Images 4-13 */}
        <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-white/10 bg-white dark:bg-[#13141B] flex flex-col justify-between p-3.5">
          <div className="space-y-4 overflow-y-auto">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            {/* User Badge & Plan */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: user?.avatar_color || "#F43F5E" }}
                >
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-900 dark:text-white truncate">{userEmail}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Free Plan</div>
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            </div>

            {/* Personal | Team Switcher */}
            <div className="grid grid-cols-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#0E0F14] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope("personal")}
                className={`rounded-md py-1.5 font-medium transition-colors ${
                  scope === "personal" ? "bg-white dark:bg-[#242632] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Personal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (scope !== "team") {
                    setScope("team");
                    setTeamAlertOpen(true);
                  }
                }}
                className={`rounded-md py-1.5 font-medium transition-colors ${
                  scope === "team" ? "bg-white dark:bg-[#242632] text-slate-900 dark:text-white shadow-xs" : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Team
              </button>
            </div>

            {/* Settings Nav List */}
            {scope === "personal" ? (
              <nav className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSection(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[#6D4AFF]/12 text-[#6D4AFF] dark:bg-[#232531] dark:text-white"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-200"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            ) : (
              <nav className="space-y-0.5">
                {TEAM_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    section !== "account" &&
                    section !== "security" &&
                    teamSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection("appearance");
                        setTeamSection(item.id);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[#6D4AFF]/12 text-[#6D4AFF] dark:bg-[#232531] dark:text-white"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-200"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Bottom Sidebar Cards */}
          <div className="space-y-1.5 pt-3 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(`${window.location.origin}/register?ref=navya5`)
                  .catch(() => {});
                showToast("Referral link copied! Refer and earn $5 each.");
              }}
              className="flex w-full items-center gap-2 rounded-lg bg-[#6D4AFF]/10 hover:bg-[#6D4AFF]/20 dark:bg-[#231B4B] dark:hover:bg-[#2E2363] px-2.5 py-2 text-xs font-medium text-[#6D4AFF] dark:text-[#C4B5FD] transition-colors"
            >
              <Gift className="h-3.5 w-3.5" />
              Refer and earn $5 each
            </button>

            <button
              type="button"
              onClick={() => setSection("account")}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                section === "account"
                  ? "bg-[#6D4AFF]/12 text-[#6D4AFF] dark:bg-[#232531] dark:text-white"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Account
            </button>

            <button
              type="button"
              onClick={() => setSection("security")}
              className={`flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-2 text-xs transition-colors ${
                section === "security"
                  ? "bg-[#6D4AFF]/12 text-[#6D4AFF] dark:bg-[#232531] dark:text-white"
                  : "bg-slate-50 dark:bg-[#171822] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20"
              }`}
            >
              <span className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-slate-400" />
                Security overview
              </span>
              <span className="rounded bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                2/3
              </span>
            </button>
          </div>
        </aside>

        {/* Main Settings Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Search Settings & Feedback Header */}
          <div className="h-14 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] px-6 flex items-center justify-between gap-4">
            <div className="w-20 hidden sm:block" />
            <div className="relative w-full max-w-xs">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171822] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => showToast("Feedback submitted to workspace team.", "info")}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Feedback
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 sm:px-12 py-6">
            <div className="max-w-2xl mx-auto space-y-6 pb-16">
              {/* Dismissible Email Assistant Banner */}
              {showEmailBanner && section !== "assistants" && (
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-gradient-to-r from-rose-50 to-indigo-50 dark:from-[#1E1721] dark:to-[#1B1726] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-rose-500 dark:text-rose-400">M</span>
                    <span className="text-slate-700 dark:text-slate-200">
                      <strong className="text-slate-900 dark:text-white">Email Assistant</strong> — Auto-drafts replies and follow-ups, and labels your inbox.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSection("assistants");
                        setAssistantTab("email");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/15 border border-slate-200 dark:border-transparent px-2.5 py-1 text-[11px] font-medium text-slate-900 dark:text-white"
                    >
                      Try Now <ArrowRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEmailBanner(false)}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      aria-label="Dismiss"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Render Team panels when scope === "team" (unless Account / Security is selected) */}
              {scope === "team" && section !== "account" && section !== "security" ? (
                <TeamSettingsPanels
                  section={teamSection}
                  userName={user?.name || "NAVYA"}
                  userEmail={userEmail}
                  avatarColor={user?.avatar_color || "#F43F5E"}
                  onOpenInvite={() => setInviteOpen(true)}
                />
              ) : (
                <>
                  {/* 1. Language & Appearance (Image 4) */}
                  {section === "appearance" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h1 className="text-sm font-semibold text-slate-900 dark:text-white">Language &amp; Appearance</h1>
                    <button
                      type="button"
                      onClick={() => showToast("Thanks for sharing feedback!", "info")}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline"
                    >
                      <MessageSquare className="h-3 w-3" /> Share Feedback
                    </button>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                        <Moon className="h-3.5 w-3.5 text-slate-400" />
                        Theme
                        <span className="rounded bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 dark:text-slate-300">
                          BETA
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Choose how the application looks. Select System to automatically match your device settings.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-3 max-w-sm">
                      {[
                        { id: "light" as const, label: "Light", icon: Sun },
                        { id: "dark" as const, label: "Dark", icon: Moon },
                        { id: "system" as const, label: "System", icon: Monitor },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setThemePreference(opt.id);
                              showToast(`Theme set to ${opt.label}`);
                            }}
                            className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-5 text-xs font-medium transition-colors ${
                              active
                                ? "border-[#6D4AFF] bg-[#6D4AFF]/10 dark:bg-[#211E3A] text-[#6D4AFF] dark:text-white"
                                : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                        Display language
                        <span className="rounded bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 dark:text-slate-300">
                          BETA
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Select the language to display in the app. Your meeting content is never translated.
                      </p>
                    </div>
                    <select
                      value={displayLang}
                      onChange={(e) => {
                        setDisplayLang(e.target.value);
                        showToast(`Display language updated to ${e.target.value}`);
                      }}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
                    >
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                      <option value="Japanese">Japanese</option>
                    </select>
                  </div>
                </div>
              )}

              {/* 2. Recording & Privacy (Image 5) */}
              {section === "recording" && (
                <div className="space-y-4">
                  <h1 className="text-sm font-semibold text-slate-900 dark:text-white">Recording</h1>
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-6">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">Auto-record meetings</div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Fireflies notetaker will join and record your calendar events.
                          </p>
                        </div>
                        <Toggle
                          checked={autoRecord}
                          onChange={setAutoRecord}
                          label="Auto-record meetings"
                        />
                      </div>
                      <select
                        value={autoRecordRule}
                        onChange={(e) => setAutoRecordRule(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
                      >
                        <option>Record all calendar events with a meeting link</option>
                        <option>Record external client meetings only</option>
                        <option>Only join when manually invited</option>
                      </select>
                    </div>

                    <div className="flex items-start justify-between gap-4 pt-2 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                          Capture meeting video
                          <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Capture your meeting screen and shared content as video.
                        </p>
                      </div>
                      <Toggle
                        checked={captureVideo}
                        onChange={setCaptureVideo}
                        label="Capture meeting video"
                      />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">Meeting language</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">For transcripts and summaries.</p>
                      <select
                        value={meetingLang}
                        onChange={(e) => setMeetingLang(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
                      >
                        <option>English (Global)</option>
                        <option>English (US)</option>
                        <option>English (UK)</option>
                        <option>Spanish</option>
                        <option>German</option>
                      </select>
                    </div>

                    <div className="flex items-start justify-between gap-4 pt-2 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                          Auto-delete meetings
                          <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Automatically delete older recordings according to retention policy.
                        </p>
                      </div>
                      <Toggle
                        checked={autoDelete}
                        onChange={setAutoDelete}
                        label="Auto-delete meetings"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Compliance Notification (Image 7) */}
              {section === "compliance" && (
                <div className="space-y-4">
                  <h1 className="text-sm font-semibold text-slate-900 dark:text-white">Compliance Notification</h1>
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                          Notify participants via email
                          <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Notify all participants 1 hour before a meeting that Fireflies will record it.
                        </p>
                      </div>
                      <Toggle
                        checked={notifyEmail}
                        onChange={setNotifyEmail}
                        label="Notify participants via email"
                      />
                    </div>

                    <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-white/5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                            Meeting chat notification
                            <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Send a message in the meeting chat to let attendees know the meeting is being recorded.
                          </p>
                        </div>
                        <Toggle
                          checked={chatNotification}
                          onChange={setChatNotification}
                          label="Meeting chat notification"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                        {editingChatMsg ? (
                          <input
                            type="text"
                            value={chatMsgText}
                            onChange={(e) => setChatMsgText(e.target.value)}
                            className="flex-1 bg-transparent text-slate-900 dark:text-white focus:outline-none"
                          />
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300 truncate">{chatMsgText}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (editingChatMsg) showToast("Compliance message saved");
                            setEditingChatMsg((v) => !v);
                          }}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#232531] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 shrink-0"
                        >
                          {editingChatMsg ? "Save" : "Edit"}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-4 pt-4 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">Meeting end notification</div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Get a chat notification when your meeting approaches the recording time limit.
                        </p>
                      </div>
                      <Toggle
                        checked={endNotification}
                        onChange={setEndNotification}
                        label="Meeting end notification"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 4. Assistants (Images 6 & 8) */}
              {section === "assistants" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setAssistantTab("email")}
                      className={`text-left rounded-xl border p-3.5 flex items-start gap-3 transition-colors ${
                        assistantTab === "email"
                          ? "border-[#6D4AFF] bg-[#6D4AFF]/5 dark:bg-[#191A26]"
                          : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] hover:border-slate-300 dark:hover:border-white/20"
                      }`}
                    >
                      <span className="font-bold text-rose-500 dark:text-rose-400 text-sm mt-0.5">M</span>
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">Email Assistant</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Auto draft, organize, and follow up
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAssistantTab("slack")}
                      className={`text-left rounded-xl border p-3.5 flex items-start gap-3 transition-colors ${
                        assistantTab === "slack"
                          ? "border-[#6D4AFF] bg-[#6D4AFF]/5 dark:bg-[#191A26]"
                          : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] hover:border-slate-300 dark:hover:border-white/20"
                      }`}
                    >
                      <span className="font-bold text-pink-500 dark:text-pink-400 text-sm mt-0.5">#</span>
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">Slack Assistant</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Catch up and get answers in Slack
                        </div>
                      </div>
                    </button>
                  </div>

                  {assistantTab === "email" ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-8 flex flex-col items-center text-center space-y-5">
                      <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-4 text-left space-y-2.5">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">Janice</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Hey, what is right time to schedule a call?
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13141B] p-3 text-xs space-y-1">
                          <span className="inline-block rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                            Hi Janice,
                          </span>
                          <div className="text-indigo-600 dark:text-indigo-300">Let’s connect tomorrow at 5...</div>
                        </div>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Follow-up</div>
                      <div className="space-y-1.5 max-w-md">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          Your inbox, sorted before your first coffee.
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Email Assistant triages your emails, drafts replies, and suggests follow-ups. You review and send.
                        </p>
                      </div>
                      <Link
                        href="/integrations"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Connect Inbox <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-8 flex flex-col items-center text-center space-y-5">
                      <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-4 text-left space-y-3 text-xs">
                        <div className="font-bold text-pink-500 dark:text-pink-400">#</div>
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">Sam</div>
                          <div className="text-slate-600 dark:text-slate-300">
                            <span className="text-sky-600 dark:text-sky-400">@Fireflies</span> summarize the conversation
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-transparent bg-white dark:bg-[#13141B] p-3 space-y-1">
                          <div className="font-semibold text-slate-900 dark:text-white">Fireflies</div>
                          <div className="text-slate-600 dark:text-slate-300">Summary of the thread</div>
                          <div className="text-slate-500 dark:text-slate-400">• Sam confirmed the Q3 timeline</div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14] px-3 py-2 flex items-center justify-between">
                          <span className="text-slate-600 dark:text-slate-300">
                            <span className="text-sky-600 dark:text-sky-400">@Fireflies</span> Recap this thread
                          </span>
                          <Send className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                        </div>
                      </div>
                      <Link
                        href="/integrations"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Connect Slack <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* 5. AI Settings (Images 9 & 10) */}
              {section === "ai" && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">AI Skills</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                        <Sparkles className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                        Who can access your AI Skills
                        <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Choose who can customize and use AI Skills created by you.
                      </p>
                      <select
                        value={skillsAccess}
                        onChange={(e) => setSkillsAccess(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
                      >
                        <option>Only me</option>
                        <option>Team members</option>
                        <option>Anyone in workspace</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Topic Tracker</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                        Topic tracker
                        <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Add keywords to search and highlight relevant parts of meetings quickly.
                      </p>
                      {topics.length === 0 ? (
                        <div className="text-xs text-slate-600 dark:text-slate-300 font-medium pt-1">
                          You haven’t created any Topics yet
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {topics.map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/20 px-2.5 py-1 text-xs text-[#6D4AFF] dark:text-[#C4B5FD]"
                            >
                              #{t}
                              <button
                                type="button"
                                onClick={() => setTopics((prev) => prev.filter((x) => x !== t))}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      {addingTopic ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={topicDraft}
                            onChange={(e) => setTopicDraft(e.target.value)}
                            placeholder="e.g. Pricing Objections"
                            className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (topicDraft.trim()) {
                                setTopics((prev) => [...prev, topicDraft.trim()]);
                                setTopicDraft("");
                                setAddingTopic(false);
                              }
                            }}
                            className="rounded-lg bg-[#6D4AFF] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAddingTopic(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1C1D27] hover:border-[#6D4AFF] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                        >
                          <Plus className="h-3.5 w-3.5" /> Create a Topic
                        </button>
                      )}
                      <p className="text-[11px] text-slate-500">
                        Note: Topic Tracker is available on Pro plans and above
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Customization</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                        Custom vocabulary
                        <Crown className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Add commonly used names and phrases so Fireflies can improve meeting transcript accuracy.
                      </p>
                      {phrases.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {phrases.map((p) => (
                            <span
                              key={p}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/10 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200"
                            >
                              {p}
                              <button
                                type="button"
                                onClick={() => setPhrases((prev) => prev.filter((x) => x !== p))}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      {addingPhrase ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={phraseDraft}
                            onChange={(e) => setPhraseDraft(e.target.value)}
                            placeholder="e.g. AskFred, MEDDIC"
                            className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (phraseDraft.trim()) {
                                setPhrases((prev) => [...prev, phraseDraft.trim()]);
                                setPhraseDraft("");
                                setAddingPhrase(false);
                              }
                            }}
                            className="rounded-lg bg-[#6D4AFF] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Add
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAddingPhrase(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1C1D27] hover:border-[#6D4AFF] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                        >
                          <Plus className="h-3.5 w-3.5" /> Phrases
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Meeting Summaries</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        Set a default summary template for your meetings
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        New meetings you record will use this template for their summary.
                      </p>
                      <select
                        value={summaryTemplate}
                        onChange={(e) => {
                          setSummaryTemplate(e.target.value);
                          showToast(`Summary template set to ${e.target.value}`);
                        }}
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-200 focus:border-[#6D4AFF] focus:outline-none"
                      >
                        <option>General Summary</option>
                        <option>Sales MEDDIC</option>
                        <option>Engineering Standup</option>
                        <option>Executive Brief</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. Live Assist (Image 11) */}
              {section === "live_assist" && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Real-Time Pane Notification
                    </h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            Access Real-time pane via meeting chat
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Real-time pane link will be shared to participants via meeting chat.
                          </p>
                        </div>
                        <Toggle checked={rtViaChat} onChange={setRtViaChat} label="Real-time chat" />
                      </div>

                      <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-white/5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              Access Real-time pane via email
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              Real-time pane link will be shared via email.
                            </p>
                          </div>
                          <Toggle
                            checked={rtViaEmail}
                            onChange={setRtViaEmail}
                            label="Real-time email"
                          />
                        </div>
                        <select
                          value={rtEmailScope}
                          onChange={(e) => setRtEmailScope(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2 text-xs text-slate-900 dark:text-slate-200"
                        >
                          <option>Only me</option>
                          <option>All participants</option>
                        </select>
                      </div>

                      <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/5">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            Send key takeaways on meeting chat
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Action items will be sent in the meeting chat 5 mins before the call ends.
                          </p>
                        </div>
                        <Toggle
                          checked={sendTakeaways}
                          onChange={setSendTakeaways}
                          label="Send key takeaways"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Talk to Fireflies</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">Chat with Fireflies</div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Type /ff in the meeting chat to ask Fireflies questions about the ongoing discussion or search the web.
                          </p>
                        </div>
                        <Toggle
                          checked={chatWithFf}
                          onChange={setChatWithFf}
                          label="Chat with Fireflies"
                        />
                      </div>

                      <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/5">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">Voice Trigger</div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Say “Hey Fireflies” during a live meeting to ask questions about the discussion.
                          </p>
                        </div>
                        <Toggle
                          checked={voiceTrigger}
                          onChange={setVoiceTrigger}
                          label="Voice Trigger"
                        />
                      </div>

                      <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100 dark:border-white/5">
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">Respond via voice</div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Fireflies will respond to voice commands with audio instead of text in the meeting.
                          </p>
                        </div>
                        <Toggle
                          checked={respondVoice}
                          onChange={setRespondVoice}
                          label="Respond via voice"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. Knowledge Base (Image 12) */}
              {section === "knowledge" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h1 className="text-sm font-semibold text-slate-900 dark:text-white">Knowledge Base</h1>
                    <button
                      type="button"
                      onClick={() => setCreatingKb((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D4AFF]/15 hover:bg-[#6D4AFF]/25 dark:bg-[#27224B] dark:hover:bg-[#342C66] px-3.5 py-1.5 text-xs font-semibold text-[#6D4AFF] dark:text-[#C4B5FD]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Create
                    </button>
                  </div>

                  <div className="rounded-xl border border-sky-200 dark:border-sky-500/25 bg-sky-50 dark:bg-[#0F2433] px-4 py-3 text-xs text-sky-900 dark:text-sky-200">
                    Add your company knowledge to get personalized recommendations in realtime.
                  </div>

                  {creatingKb && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!kbName.trim()) return;
                        setKbFolders((prev) => [...prev, { name: kbName.trim(), sources: 0 }]);
                        setKbName("");
                        setCreatingKb(false);
                        showToast("Knowledge Base created!");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={kbName}
                        onChange={(e) => setKbName(e.target.value)}
                        placeholder="Knowledge base name (e.g. Engineering Docs)"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-[#6D4AFF] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Add
                      </button>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {kbFolders.map((folder, idx) => (
                      <div
                        key={`${folder.name}-${idx}`}
                        className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                            <BookOpen className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">{folder.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {folder.sources} sources
                            </div>
                          </div>
                        </div>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setKbFolders((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. MCP & API (Image 13) */}
              {section === "mcp" && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">MCP</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-bold text-slate-900 dark:text-white">
                          AI
                        </span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/20 text-xs font-bold text-orange-500 dark:text-orange-400">
                          ✳
                        </span>
                        <Link
                          href="/integrations"
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        Connect your meeting with apps
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value="https://api.fireflies.ai/mcp"
                          readOnly
                          className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2 text-xs font-mono text-slate-800 dark:text-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              ?.writeText("https://api.fireflies.ai/mcp")
                              .catch(() => {});
                            setCopiedMcp(true);
                            showToast("MCP endpoint copied!");
                            window.setTimeout(() => setCopiedMcp(false), 1800);
                          }}
                          className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                          aria-label="Copy MCP URL"
                        >
                          {copiedMcp ? (
                            <Check className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <ol className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                        <li className="flex items-center gap-2">
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            1
                          </span>
                          Copy the URL above and paste it into your app.
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            2
                          </span>
                          Authenticate via browser OAuth.
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            3
                          </span>
                          Pull transcripts, summaries, and action items anywhere.
                        </li>
                      </ol>

                      <Link
                        href="/integrations"
                        className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      >
                        Learn more <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Developer Settings</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">&lt;&gt; API Key</div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Easily integrate Fireflies with your Dialer, Calling, or other conference software. Your plan: 30 requests per minute and 500 per day.
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type={revealKey ? "text" : "password"}
                            value={apiKey}
                            readOnly
                            className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] px-3.5 py-2 text-xs font-mono text-slate-800 dark:text-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() => setRevealKey((v) => !v)}
                            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                            aria-label="Reveal API key"
                          >
                            {revealKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = `ff_live_${Math.random().toString(16).slice(2, 14)}${Math.random().toString(16).slice(2, 14)}`;
                              setApiKey(next);
                              showToast("API key rotated!");
                            }}
                            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                            aria-label="Regenerate API key"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(apiKey).catch(() => {});
                              setCopiedKey(true);
                              showToast("API key copied!");
                              window.setTimeout(() => setCopiedKey(false), 1800);
                            }}
                            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#191A23] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                            aria-label="Copy API key"
                          >
                            {copiedKey ? (
                              <Check className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-white/5 space-y-1">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">Webhook</div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Configure webhooks in the{" "}
                          <Link href="/integrations" className="text-[#6D4AFF] dark:text-white underline">
                            Integrations page
                          </Link>{" "}
                          for more events and better reliability.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 9. Cookies (Image 1) */}
              {section === "cookies" && (
                <div className="space-y-4">
                  <h1 className="text-sm font-semibold text-slate-900 dark:text-white">Cookies</h1>
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5 text-xs">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                          <Shield className="h-3.5 w-3.5 text-slate-400" />
                          Functionality and Security
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Authentication, security features, and core application functionality.
                        </div>
                      </div>
                      <Toggle
                        checked={functionalityCookies}
                        onChange={() => showToast("Functionality and Security cookies are required.", "info")}
                        label="Functionality and Security"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4 pt-4 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">Analytics Cookies</div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Tells us which features you use so we can fix issues and improve the product over time.
                        </div>
                      </div>
                      <Toggle
                        checked={analyticsCookies}
                        onChange={setAnalyticsCookies}
                        label="Analytics Cookies"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4 pt-4 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">Advertising Cookies</div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Lets us show you relevant Fireflies ads on other platforms. Turn off to see generic ads instead.
                        </div>
                      </div>
                      <Toggle
                        checked={advertisingCookies}
                        onChange={setAdvertisingCookies}
                        label="Advertising Cookies"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4 pt-4 border-t border-slate-100 dark:border-white/5">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">Personalization Cookies</div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Remembers your settings and tailors suggestions based on how you use Fireflies.
                        </div>
                      </div>
                      <Toggle
                        checked={personalizationCookies}
                        onChange={setPersonalizationCookies}
                        label="Personalization Cookies"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 10. Account (Images 2 & 13) */}
              {section === "account" && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1B1C25] text-slate-600 dark:text-slate-300">
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                          <span>{teamName}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = window.prompt("Rename team", teamName);
                              if (next?.trim()) setTeamName(next.trim());
                            }}
                            className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                            title="Rename team"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                            FREE
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">1 member</div>
                      </div>
                    </div>
                    <Link
                      href="/upgrade"
                      className="rounded-lg bg-[#6D4AFF]/15 hover:bg-[#6D4AFF]/25 dark:bg-[#27224B] dark:hover:bg-[#342C66] px-3.5 py-1.5 text-xs font-semibold text-[#6D4AFF] dark:text-[#C4B5FD]"
                    >
                      Upgrade
                    </Link>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Account Migration</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                        <Repeat className="h-3.5 w-3.5 text-slate-400" />
                        Transfer your data
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Transfer your data from another Fireflies account to this one.
                      </p>
                      <button
                        type="button"
                        onClick={() => showToast("Account data transfer request initialized.", "info")}
                        className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1C1D27] hover:border-slate-300 dark:hover:border-white/25 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        Transfer Now
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Accounts</h2>
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-5">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                          <UserMinus className="h-3.5 w-3.5 text-slate-400" />
                          Leave team
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          You’re the team admin. After leaving the team, you’ll be downgraded to the free plan.
                        </p>
                        <button
                          type="button"
                          onClick={() => showToast("Transfer team ownership before leaving.", "info")}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1C1D27] px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                        >
                          Leave Team
                        </button>
                      </div>

                      <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-white/5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                          <XCircle className="h-3.5 w-3.5 text-slate-400" />
                          Delete Account
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Permanently delete all your data, including meetings, summaries, extensions, and analytics.
                        </p>
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              showToast("Demo account deletion is disabled to keep seeded data intact.", "info")
                            }
                            className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1C1D27] hover:border-rose-500/40 hover:text-rose-500 dark:hover:text-rose-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                          >
                            Delete My Account
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              logout();
                              router.push("/login");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3.5 py-1.5 text-xs font-medium text-rose-500 dark:text-rose-400 hover:bg-rose-500/10"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Sign Out
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 11. Security overview */}
              {section === "security" && (
                <div className="space-y-4">
                  <h1 className="text-sm font-semibold text-slate-900 dark:text-white">Security Overview (2/3)</h1>
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151D] p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-white/5">
                      <span className="text-slate-700 dark:text-slate-200">Password authentication enabled</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Enabled ✓</span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-white/5">
                      <span className="text-slate-700 dark:text-slate-200">SQLite Foreign Key &amp; TLS transport protection</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Active ✓</span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-slate-700 dark:text-slate-200">Single Sign-On (SAML SSO)</span>
                      <Link href="/upgrade" className="text-[#6D4AFF] dark:text-[#A78BFA] hover:underline">
                        Upgrade to Business
                      </Link>
                    </div>
                  </div>
                </div>
              )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Team Switch Alert Pop-up matching Image 4 */}
      {teamAlertOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
          onClick={() => setTeamAlertOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#1B1C22] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                FYI: You’re editing Teams settings
              </h2>
              <button
                type="button"
                onClick={() => setTeamAlertOpen(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-gradient-to-b from-indigo-50 to-purple-50 dark:from-[#171236] dark:to-[#110F24] border border-[#6D4AFF]/25 p-5 flex flex-col items-center gap-3">
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1B1C26] p-0.5 text-[11px]">
                <span className="px-3 py-1 text-slate-500 dark:text-slate-400">My Account</span>
                <span className="rounded-md bg-[#6D4AFF] dark:bg-[#2A2D3D] px-3 py-1 font-medium text-white">
                  Teams
                </span>
              </div>
              <Users className="h-8 w-8 text-[#6D4AFF] dark:text-[#C4B5FD]" />
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Anything you change here applies to everyone on your team. To manage your personal settings, switch to My Account.
            </p>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTeamAlertOpen(false)}
                className="rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      <InviteTeamModal open={inviteOpen} onClose={() => setInviteOpen(false)} />

      {/* Bottom-Right Help Button matching Images 4-13 */}
      <Link
        href="/"
        title="Back to Home"
        className="fixed bottom-4 right-5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-transparent bg-white text-slate-900 shadow-lg hover:bg-slate-100"
      >
        <HelpCircle className="h-4 w-4" />
      </Link>
    </div>
  );
}
