"use client";

import React from "react";
import { useAuth } from "@/components/ui/AuthContext";
import { LandingPage } from "@/components/landing/LandingPage";
import { HomeBotWorkspace } from "@/components/home/HomeBotWorkspace";

export default function RootEntryPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] dark:bg-[#0B0C12] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#6D4AFF] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <HomeBotWorkspace />;
}
