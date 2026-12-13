"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Video,
  CalendarCheck,
  Sparkles,
  BarChart3,
  Bot,
  Zap,
  UserPlus,
  Download,
  Layers,
  Settings,
  LogOut,
  X,
} from "lucide-react";
import { useAuth } from "@/components/ui/AuthContext";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onOpenInvite: () => void;
  onOpenDesktopApp: () => void;
}

const RAIL_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/meetings", label: "Meetings", icon: Video },
  { href: "/tasks", label: "Tasks & Prep", icon: CalendarCheck },
  { href: "/skills", label: "AI Skills", icon: Sparkles },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/voice-agents", label: "Voice Agents", icon: Bot },
  { href: "/upgrade", label: "Plan & Upgrade", icon: Zap, dot: true },
];

export function Sidebar({ open, onClose, onOpenInvite, onOpenDesktopApp }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const initial = (user?.name || "N").charAt(0).toUpperCase();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Slim Fireflies Icon Rail matching screenshots exactly */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-14 flex-col items-center justify-between bg-white dark:bg-[#111216] text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-white/10 py-3 transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col items-center gap-2 w-full">
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-1"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>

          {/* User Initial Avatar Square with Popover Menu */}
          <div className="relative mb-2">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              title={user ? `${user.name} (${user.email})` : "Account"}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white shadow-sm"
              style={{ backgroundColor: user?.avatar_color || "#F43F5E" }}
            >
              {initial}
            </button>
            {profileOpen && (
              <div className="absolute left-12 top-0 w-52 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#161722] p-3 shadow-2xl z-50 text-xs space-y-2">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{user?.name || "NAVYA"}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {user?.email || "navya@fireflies.ai"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-rose-500 dark:text-rose-400 hover:bg-rose-500/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </div>

          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                title={item.label}
                className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  active
                    ? "bg-[#6D4AFF]/12 text-[#6D4AFF] border border-[#6D4AFF]/25 dark:bg-white/12 dark:text-white dark:border-white/15"
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.dot && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Bottom 4 Icons matching screenshots exactly */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenInvite();
              onClose();
            }}
            title="Create Team"
            className="group relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-200"
          >
            <UserPlus className="h-4 w-4" />
            <span className="pointer-events-none hidden lg:group-hover:block absolute left-12 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#23242D] px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-white shadow-xl">
              Create Team
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenDesktopApp();
              onClose();
            }}
            title="Get desktop app"
            className="group relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-200"
          >
            <Download className="h-4 w-4" />
            <span className="pointer-events-none hidden lg:group-hover:block absolute left-12 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#23242D] px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-white shadow-xl">
              Get desktop app
            </span>
          </button>
          <Link
            href="/integrations"
            onClick={onClose}
            title="Integrations"
            className={`group relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
              isActive("/integrations")
                ? "bg-[#6D4AFF]/12 text-[#6D4AFF] border border-[#6D4AFF]/25 dark:bg-white/12 dark:text-white dark:border-white/15"
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span className="pointer-events-none hidden lg:group-hover:block absolute left-12 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#23242D] px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-white shadow-xl">
              Integrations
            </span>
          </Link>
          <Link
            href="/settings"
            onClick={onClose}
            title="Settings"
            className={`group relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
              isActive("/settings")
                ? "bg-[#6D4AFF]/12 text-[#6D4AFF] border border-[#6D4AFF]/25 dark:bg-white/12 dark:text-white dark:border-white/15"
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-slate-200"
            }`}
          >
            <Settings className="h-4 w-4" />
            <span className="pointer-events-none hidden lg:group-hover:block absolute left-12 whitespace-nowrap rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#23242D] px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-white shadow-xl">
              Settings
            </span>
          </Link>
        </div>
      </aside>
    </>
  );
}
