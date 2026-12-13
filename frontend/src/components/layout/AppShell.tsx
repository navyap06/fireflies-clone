"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, X, Sparkles } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { RightAskFredPanel } from "@/components/layout/RightAskFredPanel";
import { CreateMeetingModal } from "@/components/meetings/CreateMeetingModal";
import { JoinLiveModal } from "@/components/meetings/JoinLiveModal";
import { InviteTeamModal } from "@/components/modals/InviteTeamModal";
import { DesktopAppModal } from "@/components/modals/DesktopAppModal";
import { ScheduleMeetingModal } from "@/components/modals/ScheduleMeetingModal";
import { StartRecordingModal } from "@/components/modals/StartRecordingModal";
import { useAuth } from "@/components/ui/AuthContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinLiveOpen, setJoinLiveOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [startRecOpen, setStartRecOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [desktopAppOpen, setDesktopAppOpen] = useState(false);
  const [showPromo, setShowPromo] = useState(true);

  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isPublicLanding = pathname === "/" && !loading && !user;
  const isSettingsPage = pathname.startsWith("/settings");

  if (isAuthPage || isPublicLanding || isSettingsPage) {
    return <>{children}</>;
  }

  // Right-side Ask Fred panel appears on Meetings & Meeting Detail pages (just like Screenshots 1-4)
  const showRightBot = pathname.startsWith("/meetings");
  const fullBleedRoute =
    pathname === "/" ||
    pathname === "/meetings" ||
    pathname.startsWith("/skills") ||
    pathname.startsWith("/analytics") ||
    pathname.startsWith("/voice-agents") ||
    pathname.startsWith("/upgrade") ||
    pathname.startsWith("/integrations") ||
    pathname.startsWith("/upload") ||
    pathname.startsWith("/tasks");

  return (
    <div className="min-h-screen bg-[#F6F7FB] dark:bg-[#0E0F14] text-slate-900 dark:text-slate-100 flex flex-col">
      {showPromo && pathname !== "/upgrade" && (
        <div className="relative z-30 lg:pl-14 bg-gradient-to-r from-[#17122B] via-[#271854] to-[#17122B] border-b border-white/10 px-4 py-1.5 text-center text-xs text-slate-200 flex items-center justify-center gap-2 flex-wrap">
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

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenInvite={() => setInviteOpen(true)}
        onOpenDesktopApp={() => setDesktopAppOpen(true)}
      />

      <div className="lg:pl-14 flex flex-col flex-1 min-w-0">
        <Suspense fallback={<div className="h-14 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E0F14]" />}>
          <TopBar
            onOpenSidebar={() => setSidebarOpen(true)}
            onOpenJoinLive={() => setJoinLiveOpen(true)}
            onOpenSchedule={() => setScheduleOpen(true)}
            onOpenStartRecording={() => setStartRecOpen(true)}
          />
        </Suspense>

        <div className="flex flex-1 min-w-0">
          <main className={`flex-1 min-w-0 ${fullBleedRoute ? "" : "p-4 sm:p-6"}`}>
            {children}
          </main>

          {showRightBot && (
            <Suspense fallback={null}>
              <RightAskFredPanel />
            </Suspense>
          )}
        </div>
      </div>

      <CreateMeetingModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(meeting) => {
          router.push(`/meetings/${meeting.id}`);
        }}
      />

      <JoinLiveModal open={joinLiveOpen} onClose={() => setJoinLiveOpen(false)} />

      <ScheduleMeetingModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />

      <StartRecordingModal open={startRecOpen} onClose={() => setStartRecOpen(false)} />

      <InviteTeamModal open={inviteOpen} onClose={() => setInviteOpen(false)} />

      <DesktopAppModal open={desktopAppOpen} onClose={() => setDesktopAppOpen(false)} />
    </div>
  );
}
