"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Mail, Lock, User, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await register(name, email, password);
      showToast(`Welcome to Fireflies, ${user.name}!`);
      router.push("/");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Registration failed", "error");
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
          <h1 className="text-2xl font-bold text-white pt-2">Create your free account</h1>
          <p className="text-sm text-slate-400">
            Get 3 free AI meeting credits &amp; instant AskFred workspace access
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#13141E] p-6 sm:p-7 shadow-2xl space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="NAVYA"
                  required
                  className="w-full rounded-xl border border-white/12 bg-[#0D0E15] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
                />
              </div>
            </div>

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
                  placeholder="you@company.com"
                  required
                  className="w-full rounded-xl border border-white/12 bg-[#0D0E15] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#6D4AFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password (min 6 characters)
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  minLength={6}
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
              {submitting ? "Creating account..." : "Create Free Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="text-[#A78BFA] hover:underline font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
