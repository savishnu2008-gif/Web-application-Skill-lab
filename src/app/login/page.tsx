"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  GraduationCap,
  ShieldCheck,
  Users,
  KeyRound,
  ArrowRight,
  Lock,
  Mail,
  QrCode,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import type { UserRole } from "@/lib/types";

interface DemoAccount {
  role: UserRole;
  title: string;
  name: string;
  email: string;
  detail: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "STUDENT",
    title: "Student Portal",
    name: "Aarav Verma",
    email: "student@campus.edu",
    detail: "Block A • Room A-101 • Smart ID & Outpass",
    accent: "border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/50",
    icon: GraduationCap,
  },
  {
    role: "WARDEN",
    title: "Warden & Admin",
    name: "Dr. Rajesh Sharma",
    email: "warden@campus.edu",
    detail: "Rooms, Approvals, Roll-Call & Maintenance",
    accent: "border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/50",
    icon: Building2,
  },
  {
    role: "PARENT",
    title: "Parent Portal",
    name: "Suresh Verma",
    email: "parent@campus.edu",
    detail: "Ward Leave Approvals, Logs & Fee Receipts",
    accent: "border-amber-200 hover:border-amber-400 hover:bg-amber-50/50",
    icon: Users,
  },
  {
    role: "SECURITY",
    title: "Gate Security",
    name: "Vikram Singh",
    email: "security@campus.edu",
    detail: "QR Pass Verification & Check-In/Out Logger",
    accent: "border-rose-200 hover:border-rose-400 hover:bg-rose-50/50",
    icon: ShieldCheck,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("student@campus.edu");
  const [password, setPassword] = useState("demo123");
  const [loadingRole, setLoadingRole] = useState<UserRole | "FORM" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFormLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoadingRole("FORM");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoadingRole(null);
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoadingRole(null);
    }
  }

  async function handleDemoLogin(role: UserRole) {
    setError(null);
    setLoadingRole(role);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Demo sign in failed");
        setLoadingRole(null);
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoadingRole(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand / Overview Panel */}
      <div className="lg:w-[46%] bg-slate-900 text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(79,70,229,0.28),_transparent_55%)] pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">SpaceBasic</span>
              <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                Campus OS
              </span>
            </div>
          </div>

          <div className="mt-10 lg:mt-14 max-w-md">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 bg-indigo-950/80 border border-indigo-800/80 px-3 py-1 rounded-full mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              Unified Hostel & Campus Experience
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
              Smart residential campus living, connected end-to-end.
            </h1>
            <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
              Manage digital Smart IDs, parent-to-warden leave workflows, QR gate passes,
              mess sustainability, room allocations, and hostel fees in one unified platform.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
            {[
              { icon: QrCode, text: "Scannable QR Smart ID & Gate Passes" },
              { icon: CheckCircle2, text: "Two-tier Parent & Warden Approvals" },
              { icon: Building2, text: "Live Block, Room & Bed Inventory" },
              { icon: ShieldCheck, text: "Real-time Gate Check-Out / Check-In" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-start gap-2.5 bg-white/5 border border-white/10 rounded-xl p-3"
              >
                <item.icon className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                <span className="text-xs text-slate-200 leading-snug">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>2 Hostel Blocks • 12 Rooms • 16 Resident Profiles</span>
          <span>Demo Password: <code className="text-slate-200 font-mono">demo123</code></span>
        </div>
      </div>

      {/* Right Auth + Quick Demo Switcher Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-xl space-y-6">
          {/* Quick Role Login */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-indigo-600" />
                  One-Click Demo Role Switcher
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Instantly sign in as any persona with pre-seeded live data
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const isLoading = loadingRole === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loadingRole !== null}
                    onClick={() => handleDemoLogin(acc.role)}
                    className={`group text-left p-3.5 rounded-xl border bg-white transition-all cursor-pointer disabled:opacity-60 ${acc.accent}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-slate-100 group-hover:bg-white flex items-center justify-center border border-slate-200">
                          <Icon className="h-4 w-4 text-slate-700" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {acc.title}
                          </div>
                          <div className="text-xs font-medium text-slate-600">
                            {acc.name}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500 truncate">
                      {isLoading ? "Signing in..." : acc.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standard Email & Password Form */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Sign in with Campus Credentials
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Use any seeded email (e.g. <span className="font-mono">student@campus.edu</span>) and password <span className="font-mono">demo123</span>
            </p>

            {error && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleFormLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Campus Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@campus.edu"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingRole !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loadingRole === "FORM" ? "Signing in..." : "Sign In to Portal"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
