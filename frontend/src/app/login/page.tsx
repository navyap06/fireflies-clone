"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Mail, Lock, ArrowRight, KeyRound } from "lucide-react";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}!`);
      router.push("/");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Invalid credentials", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = async () => {
    setEmail("navya@fireflies.ai");
    setPassword("Fireflies@2026");
    setSubmitting(true);
    try {
      const user = await login("navya@fireflies.ai", "Fireflies@2026");
      showToast(`Signed in as ${user.name}`);
      router.push("/");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Demo login failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C12] text-slate-100 flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-[#6D4AFF]/20 blur-[120px]" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D4AFF] to-[#EC4899] text-white shadow-lg shadow-[#6D4AFF]/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              fireflies<span className="text-[#A78BFA]">.ai</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white pt-2">Sign in to your workspace</h1>
          <p className="text-sm text-slate-400">
            Access your meetings, AI summaries, and AskFred teammate
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#13141E] p-6 sm:p-7 shadow-2xl space-y-5">
          {/* Quick Demo Credentials Box */}
          <div className="rounded-xl border border-[#6D4AFF]/35 bg-[#6D4AFF]/10 p-3.5 flex items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-semibold text-[#C4B5FD] flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" /> Demo Account
              </div>
              <div className="mt-0.5 text-slate-300 font-mono text-[11px]">
                navya@fireflies.ai / Fireflies@2026
              </div>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              disabled={submitting}
              className="rounded-lg bg-[#6D4AFF] hover:bg-[#5B38EB] px-3 py-1.5 text-xs font-semibold text-white shrink-0 transition-colors"
            >
              One-Click Login
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="w-full rounded-xl border border-white/12 bg-[#0D0E15] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full rounded-xl border border-white/12 bg-[#0D0E15] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-60 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6D4AFF]/25 transition-colors"
            >
              {submitting ? "Signing in..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 text-[11px] uppercase tracking-wider text-slate-500">or</span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={fillDemo}
              className="rounded-xl border border-white/12 bg-[#181A27] hover:bg-[#1E2132] py-2.5 text-xs font-medium text-slate-200 transition-colors"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={fillDemo}
              className="rounded-xl border border-white/12 bg-[#181A27] hover:bg-[#1E2132] py-2.5 text-xs font-medium text-slate-200 transition-colors"
            >
              Continue with Microsoft
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Don’t have an account?{" "}
          <Link href="/register" className="text-[#A78BFA] hover:underline font-semibold">
            Create free account
          </Link>
        </p>
      </div>
    </div>
  );
}
