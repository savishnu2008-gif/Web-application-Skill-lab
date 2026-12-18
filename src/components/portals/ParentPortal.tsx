"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  CalendarCheck2,
  Receipt,
  CheckCircle2,
  XCircle,
  Printer,
  ShieldAlert,
  Clock,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrencyINR, type SessionUser } from "@/lib/types";

interface ParentChild {
  id: string;
  rollNumber: string;
  smartIdCode: string;
  department: string;
  year: number;
  campusStatus: string;
  user: { name: string; email: string; phone: string | null };
  bed: {
    bedNumber: string;
    room: {
      roomNumber: string;
      floor: number;
      block: { name: string; code: string; wardenName: string };
    };
  } | null;
  attendanceStats: { total: number; present: number; percentage: number };
  leaveRequests: Array<{
    id: string;
    leaveType: string;
    reason: string;
    destination: string;
    departureAt: string;
    returnAt: string;
    parentStatus: string;
    parentRemarks: string | null;
    wardenStatus: string;
    status: string;
    gatePassCode: string | null;
  }>;
  feeRecords: Array<{
    id: string;
    title: string;
    semester: string;
    amount: number;
    dueDate: string;
    status: string;
    paidAt: string | null;
    paymentMethod: string | null;
    transactionId: string | null;
    receiptNumber: string | null;
  }>;
  gateLogs: Array<{
    id: string;
    action: string;
    passCodeUsed: string;
    remarks: string | null;
    timestamp: string;
    verifiedBy: { name: string };
  }>;
}

export function ParentPortal({ user }: { user: SessionUser }) {
  const [activeTab, setActiveTab] = useState("summary");
  const [children, setChildren] = useState<ParentChild[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [receiptModalId, setReceiptModalId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    const res = await fetch("/api/parent/dashboard", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setChildren(json.children || []);
      if (json.children?.length > 0 && !selectedChildId) {
        setSelectedChildId(json.children[0].id);
      }
    }
    setLoading(false);
  }, [selectedChildId]);

  useEffect(() => {
    let active = true;
    fetch("/api/parent/dashboard", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) {
          setChildren(json.children || []);
          if (json.children?.length > 0) {
            setSelectedChildId((prev) => prev || json.children[0].id);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleParentDecision(
    leaveId: string,
    action: "APPROVE" | "REJECT"
  ) {
    const res = await fetch(`/api/parent/leaves/${leaveId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, remarks: remarksMap[leaveId] || "" }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(
        action === "APPROVE"
          ? "Approved! Forwarded to Hostel Warden for final Gate Pass."
          : "Leave request rejected."
      );
      await loadData();
    } else {
      showToast(json.error || "Could not process decision");
    }
  }

  const allPendingCount = children.reduce(
    (sum, c) =>
      sum + c.leaveRequests.filter((l) => l.status === "PENDING_PARENT").length,
    0
  );

  const navItems: NavItem[] = [
    { id: "summary", label: "Ward Summary", icon: LayoutDashboard },
    {
      id: "leaves",
      label: "Leave Approvals",
      icon: CalendarCheck2,
      badge: allPendingCount || undefined,
    },
    { id: "fees", label: "Fee Receipts", icon: Receipt },
  ];

  if (loading) {
    return (
      <AppShell
        user={user}
        navItems={navItems}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        <div className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </AppShell>
    );
  }

  const activeChild =
    children.find((c) => c.id === selectedChildId) || children[0];

  if (!activeChild) {
    return (
      <AppShell
        user={user}
        navItems={navItems}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      >
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No linked students found for this parent account.
        </div>
      </AppShell>
    );
  }

  const pendingLeaves = activeChild.leaveRequests.filter(
    (l) => l.status === "PENDING_PARENT"
  );
  const receiptTarget = activeChild.feeRecords.find(
    (f) => f.id === receiptModalId
  );

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      subtitle={`Viewing ward: ${activeChild.user.name} (${activeChild.rollNumber})`}
    >
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Ward Switcher if multiple wards linked */}
      {children.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Linked Wards:
          </span>
          {children.map((c) => {
            const pCount = c.leaveRequests.filter(
              (l) => l.status === "PENDING_PARENT"
            ).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedChildId(c.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  c.id === activeChild.id
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{c.user.name}</span>
                {pCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px]">
                    {pCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: WARD SUMMARY */}
      {activeTab === "summary" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Ward & Program</div>
              <div className="mt-2 text-base font-bold text-slate-900">
                {activeChild.user.name}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {activeChild.department} • Year {activeChild.year}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Hostel Room</div>
              <div className="mt-2 text-base font-bold text-slate-900">
                {activeChild.bed
                  ? `${activeChild.bed.room.roomNumber} • Bed ${activeChild.bed.bedNumber}`
                  : "Unassigned"}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {activeChild.bed?.room.block.name || "Hostel Office"}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Attendance</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900">
                  {activeChild.attendanceStats.percentage}%
                </span>
                <span className="text-xs text-emerald-600 font-medium">
                  {activeChild.attendanceStats.present}/
                  {activeChild.attendanceStats.total} days
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">
                Live Campus Status
              </div>
              <div className="mt-2.5">
                <StatusBadge status={activeChild.campusStatus} />
              </div>
              <div className="text-xs text-slate-500 mt-1.5">
                Warden: {activeChild.bed?.room.block.wardenName || "Hostel Admin"}
              </div>
            </div>
          </div>

          {pendingLeaves.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-amber-900">
                    {pendingLeaves.length} Leave Request(s) Awaiting Your Approval
                  </div>
                  <div className="text-xs text-amber-700">
                    Your approval is required before the Warden can issue a Gate Pass.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("leaves")}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
              >
                Review Requests
              </button>
            </div>
          )}

          {/* Recent Gate Logs */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">
              Recent Campus Check-In / Check-Out Logs
            </h2>
            {activeChild.gateLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No gate logs recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeChild.gateLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <StatusBadge status={log.action} />
                      <span className="font-mono text-slate-600">
                        {log.passCodeUsed}
                      </span>
                      <span className="text-slate-600">
                        Verified by {log.verifiedBy.name}
                      </span>
                    </div>
                    <div className="text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEAVE APPROVAL QUEUE */}
      {activeTab === "leaves" && (
        <div className="space-y-4">
          {activeChild.leaveRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No leave requests submitted by {activeChild.user.name}.
            </div>
          ) : (
            activeChild.leaveRequests.map((leave) => (
              <div
                key={leave.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={leave.leaveType} />
                      <StatusBadge status={leave.status} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-2">
                      {leave.destination}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{leave.reason}</p>
                  </div>
                  <div className="text-xs text-slate-500 sm:text-right">
                    <div>Out: {new Date(leave.departureAt).toLocaleString()}</div>
                    <div>In: {new Date(leave.returnAt).toLocaleString()}</div>
                  </div>
                </div>

                {leave.status === "PENDING_PARENT" ? (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Optional note for student & warden..."
                      value={remarksMap[leave.id] || ""}
                      onChange={(e) =>
                        setRemarksMap((prev) => ({
                          ...prev,
                          [leave.id]: e.target.value,
                        }))
                      }
                      className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-xl border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleParentDecision(leave.id, "APPROVE")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve & Forward to Warden
                    </button>
                    <button
                      type="button"
                      onClick={() => handleParentDecision(leave.id, "REJECT")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      Parent Decision: <strong>{leave.parentStatus}</strong>
                      {leave.parentRemarks ? ` — "${leave.parentRemarks}"` : ""}
                    </span>
                    {leave.gatePassCode && (
                      <span className="font-mono font-semibold text-emerald-700">
                        Gate Pass: {leave.gatePassCode}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: FEE RECEIPTS */}
      {activeTab === "fees" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Fee Status & Official Receipts — {activeChild.user.name}
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {activeChild.feeRecords.map((fee) => (
              <div
                key={fee.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {fee.title}
                    </span>
                    <StatusBadge status={fee.status} />
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Due: {new Date(fee.dueDate).toLocaleDateString()}
                    {fee.receiptNumber ? ` • Receipt: ${fee.receiptNumber}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-slate-900">
                    {formatCurrencyINR(fee.amount)}
                  </span>
                  {fee.status === "PAID" && (
                    <button
                      type="button"
                      onClick={() => setReceiptModalId(fee.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      View Receipt
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600">
                  SPACEBASIC CAMPUS
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Fee Payment Receipt
                </h3>
              </div>
              <StatusBadge status="PAID" />
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt No</span>
                <span className="font-mono font-semibold">
                  {receiptTarget.receiptNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID</span>
                <span className="font-mono">{receiptTarget.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ward</span>
                <span className="font-semibold">
                  {activeChild.user.name} ({activeChild.rollNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice</span>
                <span>{receiptTarget.title}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 text-sm font-bold">
                <span>Paid Amount</span>
                <span className="text-emerald-700">
                  {formatCurrencyINR(receiptTarget.amount)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setReceiptModalId(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
