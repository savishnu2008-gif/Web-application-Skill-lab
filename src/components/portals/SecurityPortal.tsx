"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  QrCode,
  History,
  LogOut as ExitIcon,
  LogIn as EntryIcon,
  Search,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { SessionUser } from "@/lib/types";

interface SecurityDashboard {
  recentLogs: Array<{
    id: string;
    action: string;
    passCodeUsed: string;
    remarks: string | null;
    timestamp: string;
    verifiedBy: { name: string };
    student: {
      rollNumber: string;
      user: { name: string };
      bed: { room: { roomNumber: string; block: { code: string } } } | null;
    };
    leaveRequest: {
      gatePassCode: string | null;
      leaveType: string;
      destination: string;
    } | null;
  }>;
  activePasses: Array<{
    id: string;
    gatePassCode: string | null;
    leaveType: string;
    destination: string;
    departureAt: string;
    returnAt: string;
    student: {
      id: string;
      rollNumber: string;
      smartIdCode: string;
      campusStatus: string;
      user: { name: string };
      bed: { room: { roomNumber: string; block: { code: string } } } | null;
    };
  }>;
  outStudents: Array<{
    id: string;
    rollNumber: string;
    smartIdCode: string;
    user: { name: string; phone: string | null };
    bed: { room: { roomNumber: string; block: { code: string } } } | null;
    leaveRequests: Array<{ gatePassCode: string | null; destination: string; returnAt: string }>;
  }>;
}

interface VerificationResult {
  matchedBy: "GATE_PASS" | "SMART_ID";
  verified: boolean;
  student: {
    id: string;
    rollNumber: string;
    smartIdCode: string;
    department: string;
    campusStatus: string;
    user: { name: string; phone: string | null };
    bed: { room: { roomNumber: string; block: { name: string; code: string } } } | null;
  };
  activeLeave: {
    id: string;
    leaveType: string;
    destination: string;
    reason: string;
    departureAt: string;
    returnAt: string;
    status: string;
    gatePassCode: string | null;
  } | null;
}

export function SecurityPortal({ user }: { user: SessionUser }) {
  const [activeTab, setActiveTab] = useState("verify");
  const [dashboard, setDashboard] = useState<SecurityDashboard | null>(null);
  const [codeInput, setCodeInput] = useState("GP-2026-8841");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [remarks, setRemarks] = useState("");
  const [logging, setLogging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadDashboard = useCallback(async () => {
    const res = await fetch("/api/security/dashboard", { cache: "no-store" });
    if (res.ok) {
      setDashboard(await res.json());
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/security/dashboard", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setDashboard(json);
      });
    return () => {
      active = false;
    };
  }, []);

  async function runVerify(codeToVerify: string) {
    setVerifyError(null);
    setVerifying(true);
    try {
      const res = await fetch(
        `/api/security/verify?code=${encodeURIComponent(codeToVerify)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) {
        setResult(null);
        setVerifyError(json.error || "Code not found");
      } else {
        setResult(json);
      }
    } finally {
      setVerifying(false);
    }
  }

  async function handleLogMovement(action: "CHECK_OUT" | "CHECK_IN") {
    if (!result) return;
    setLogging(true);
    try {
      const passCodeUsed =
        result.activeLeave?.gatePassCode || result.student.smartIdCode;
      const res = await fetch("/api/security/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: result.student.id,
          leaveRequestId: result.activeLeave?.id || null,
          action,
          passCodeUsed,
          remarks,
        }),
      });
      if (res.ok) {
        setRemarks("");
        showToast(
          action === "CHECK_OUT"
            ? `Checked OUT ${result.student.user.name} at ${new Date().toLocaleTimeString()}`
            : `Checked IN ${result.student.user.name} at ${new Date().toLocaleTimeString()}`
        );
        await loadDashboard();
        await runVerify(codeInput);
      } else {
        const json = await res.json();
        showToast(json.error || "Failed to log movement");
      }
    } finally {
      setLogging(false);
    }
  }

  const navItems: NavItem[] = [
    { id: "verify", label: "Gate Verification", icon: QrCode },
    {
      id: "out",
      label: "Currently Out",
      icon: Users,
      badge: dashboard?.outStudents.length || undefined,
    },
    { id: "logs", label: "Gate Logs", icon: History },
  ];

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      subtitle="Main Gate Checkpoint • Live Pass Scanner & Movement Logger"
    >
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: GATE PASS VERIFICATION */}
      {activeTab === "verify" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Search / Scan Input Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-indigo-600" />
                  Verify Gate Pass or Smart ID
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter or scan a Gate Pass (<code className="font-mono">GP-2026-8841</code>),
                  Smart ID (<code className="font-mono">SBID-2026-001</code>), or Roll Number
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runVerify(codeInput);
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Enter GP-2026-XXXX or SBID-2026-XXX..."
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifying}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {verifying ? "Verifying..." : "Verify Code"}
                </button>
              </form>

              {/* Quick Test Chips for Active Passes */}
              {dashboard && dashboard.activePasses.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-[11px] font-medium text-slate-500 mb-2">
                    Active Approved Passes (tap to verify):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {dashboard.activePasses.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          const code = p.gatePassCode || p.student.smartIdCode;
                          setCodeInput(code);
                          runVerify(code);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-mono font-semibold cursor-pointer"
                      >
                        {p.gatePassCode} ({p.student.user.name.split(" ")[0]})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {verifyError && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 text-xs font-medium text-rose-800">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
                <span>{verifyError}</span>
              </div>
            )}

            {/* Verification Result + Check-Out / Check-In Logger */}
            {result && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div
                  className={`px-5 py-4 flex items-center justify-between ${
                    result.verified
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-500 text-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {result.verified ? (
                      <ShieldCheck className="h-5 w-5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5" />
                    )}
                    <div>
                      <div className="text-sm font-bold">
                        {result.verified
                          ? "ACTIVE APPROVED GATE PASS"
                          : "NO ACTIVE APPROVED LEAVE PASS"}
                      </div>
                      <div className="text-xs opacity-90">
                        Matched via {result.matchedBy.replace("_", " ")}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={result.student.campusStatus} />
                </div>

                <div className="p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {result.student.user.name}
                      </h3>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {result.student.rollNumber} • {result.student.smartIdCode} •{" "}
                        {result.student.bed
                          ? `${result.student.bed.room.block.name} (${result.student.bed.room.roomNumber})`
                          : "No Room"}
                      </div>
                    </div>
                    {result.student.user.phone && (
                      <span className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
                        {result.student.user.phone}
                      </span>
                    )}
                  </div>

                  {result.activeLeave && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400">Pass Code</span>
                        <div className="font-mono font-bold text-slate-900 mt-0.5">
                          {result.activeLeave.gatePassCode || "Pending"}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">Leave Status</span>
                        <div className="mt-0.5">
                          <StatusBadge status={result.activeLeave.status} />
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">Destination</span>
                        <div className="font-semibold text-slate-800 mt-0.5">
                          {result.activeLeave.destination}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">Return Deadline</span>
                        <div className="font-semibold text-slate-800 mt-0.5">
                          {new Date(result.activeLeave.returnAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Logger Controls */}
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Optional gate remarks (e.g. Gate 1 exit, cab number)..."
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={logging || !result.verified}
                        onClick={() => handleLogMovement("CHECK_OUT")}
                        className="py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ExitIcon className="h-4 w-4" />
                        Log Check-Out (Leaving Campus)
                      </button>
                      <button
                        type="button"
                        disabled={logging}
                        onClick={() => handleLogMovement("CHECK_IN")}
                        className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <EntryIcon className="h-4 w-4" />
                        Log Check-In (Returning to Campus)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Recent Gate Feed */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs h-fit">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Latest Gate Activity
            </h2>
            <div className="space-y-3">
              {dashboard?.recentLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {log.student.user.name}
                    </span>
                    <StatusBadge status={log.action} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {log.passCodeUsed} • {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CURRENTLY OUT STUDENTS */}
      {activeTab === "out" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Students Currently Outside Campus ({dashboard?.outStudents.length || 0})
            </h2>
          </div>
          {!dashboard || dashboard.outStudents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              All residents are currently on campus.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dashboard.outStudents.map((s) => {
                const activeLeave = s.leaveRequests[0];
                return (
                  <div
                    key={s.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {s.user.name} ({s.rollNumber})
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {s.bed
                          ? `${s.bed.room.block.code} • ${s.bed.room.roomNumber}`
                          : "No Room"}
                        {activeLeave
                          ? ` • ${activeLeave.destination} (${activeLeave.gatePassCode})`
                          : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const code = activeLeave?.gatePassCode || s.smartIdCode;
                        setCodeInput(code);
                        setActiveTab("verify");
                        runVerify(code);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Verify & Check In
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GATE LOGS */}
      {activeTab === "logs" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Officer & Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dashboard?.recentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {log.student.user.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {log.student.rollNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={log.action} />
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {log.passCodeUsed}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {log.verifiedBy.name}
                      {log.remarks ? ` — ${log.remarks}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
