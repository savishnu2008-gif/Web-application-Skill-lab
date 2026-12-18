"use client";

import React, { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  LayoutDashboard,
  IdCard,
  CalendarClock,
  Wrench,
  UtensilsCrossed,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  QrCode,
  Printer,
  Star,
  Plus,
  Leaf,
  Copy,
  Receipt,
  ArrowRight,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatCurrencyINR, type SessionUser } from "@/lib/types";

interface StudentDashboardData {
  student: {
    id: string;
    rollNumber: string;
    smartIdCode: string;
    department: string;
    year: number;
    campusStatus: string;
    emergencyContact: string;
    user: { id: string; name: string; email: string; phone: string | null };
    bed: {
      id: string;
      bedNumber: string;
      room: {
        roomNumber: string;
        floor: number;
        roomType: string;
        block: { name: string; code: string; wardenName: string };
      };
    } | null;
    parent: { name: string; phone: string | null; email: string } | null;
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
      wardenRemarks: string | null;
      status: string;
      gatePassCode: string | null;
      createdAt: string;
    }>;
    complaints: Array<{
      id: string;
      ticketCode: string;
      category: string;
      title: string;
      description: string;
      priority: string;
      status: string;
      assignedStaff: string | null;
      wardenNotes: string | null;
      createdAt: string;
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
  };
  attendanceStats: { total: number; present: number; percentage: number };
  messMenu: Array<{
    id: string;
    dayOfWeek: string;
    mealType: string;
    items: string;
    timing: string;
    calories: number;
  }>;
  today: string;
  todayOptOuts: Array<{ mealType: string; optedIn: boolean }>;
  todayRatings: Array<{ mealType: string; rating: number; comment: string | null }>;
}

const DAYS_ORDER = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];
const MEALS_ORDER = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];

export function StudentPortal({ user }: { user: SessionUser }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Leave form state
  const [leaveType, setLeaveType] = useState("DAY_OUT");
  const [destination, setDestination] = useState("");
  const [reason, setReason] = useState("");
  const [departureAt, setDepartureAt] = useState(() => {
    const d = new Date(Date.now() + 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [returnAt, setReturnAt] = useState(() => {
    const d = new Date(Date.now() + 8 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);

  // Complaint form state
  const [compCategory, setCompCategory] = useState("ELECTRICAL");
  const [compPriority, setCompPriority] = useState("MEDIUM");
  const [compTitle, setCompTitle] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [submittingComp, setSubmittingComp] = useState(false);

  // Mess state
  const [selectedDay, setSelectedDay] = useState(() => {
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat
    return DAYS_ORDER[jsDay === 0 ? 6 : jsDay - 1];
  });
  const [ratingMeal, setRatingMeal] = useState("LUNCH");
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState("");

  // Fee modals
  const [payModalFeeId, setPayModalFeeId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [paying, setPaying] = useState(false);
  const [receiptFeeId, setReceiptFeeId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    const res = await fetch("/api/student/dashboard", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/student/dashboard", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmitLeave(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingLeave(true);
    try {
      const res = await fetch("/api/student/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaveType, destination, reason, departureAt, returnAt }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not submit leave request");
      } else {
        setDestination("");
        setReason("");
        showToast("Leave submitted! Sent to Parent for first-tier approval.");
        await loadData();
      }
    } finally {
      setSubmittingLeave(false);
    }
  }

  async function handleSubmitComplaint(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingComp(true);
    try {
      const res = await fetch("/api/student/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: compCategory,
          priority: compPriority,
          title: compTitle,
          description: compDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not raise complaint");
      } else {
        setCompTitle("");
        setCompDesc("");
        showToast(`Maintenance ticket ${json.complaint.ticketCode} created.`);
        await loadData();
      }
    } finally {
      setSubmittingComp(false);
    }
  }

  async function handleToggleMeal(mealType: string, nextOptIn: boolean) {
    if (!data) return;
    const res = await fetch("/api/student/mess/opt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: data.today, mealType, optedIn: nextOptIn }),
    });
    if (res.ok) {
      showToast(
        nextOptIn
          ? `Opted IN for today's ${mealType.toLowerCase()}.`
          : `Opted OUT of today's ${mealType.toLowerCase()} — thank you for reducing waste!`
      );
      await loadData();
    }
  }

  async function handleSubmitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const res = await fetch("/api/student/mess/rate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: data.today,
        mealType: ratingMeal,
        rating: ratingScore,
        comment: ratingComment,
      }),
    });
    if (res.ok) {
      setRatingComment("");
      showToast(`Submitted ${ratingScore}★ rating for ${ratingMeal.toLowerCase()}.`);
      await loadData();
    }
  }

  async function handlePayFee() {
    if (!payModalFeeId) return;
    setPaying(true);
    try {
      const res = await fetch(`/api/student/fees/${payModalFeeId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: payMethod }),
      });
      if (res.ok) {
        setPayModalFeeId(null);
        showToast("Payment successful! Official receipt generated.");
        await loadData();
      } else {
        const json = await res.json();
        showToast(json.error || "Payment failed");
      }
    } finally {
      setPaying(false);
    }
  }

  if (loading || !data) {
    return (
      <AppShell
        user={user}
        navItems={[{ id: "overview", label: "Overview", icon: LayoutDashboard }]}
        activeTab="overview"
        onTabChange={setActiveTab}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      </AppShell>
    );
  }

  const { student, attendanceStats, messMenu, todayOptOuts, todayRatings } = data;
  const activePass = student.leaveRequests.find((l) => l.status === "APPROVED");
  const pendingFees = student.feeRecords.filter((f) => f.status !== "PAID");
  const pendingFeeTotal = pendingFees.reduce((s, f) => s + f.amount, 0);
  const openComplaintsCount = student.complaints.filter(
    (c) => c.status !== "RESOLVED"
  ).length;

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "smart-id", label: "Smart ID", icon: IdCard },
    {
      id: "leaves",
      label: "Leave & Outpass",
      icon: CalendarClock,
      badge: activePass ? 1 : undefined,
    },
    {
      id: "complaints",
      label: "Complaints",
      icon: Wrench,
      badge: openComplaintsCount || undefined,
    },
    { id: "mess", label: "Mess & Menu", icon: UtensilsCrossed },
    {
      id: "fees",
      label: "Hostel Fees",
      icon: CreditCard,
      badge: pendingFees.length || undefined,
    },
  ];

  const roomLabel = student.bed
    ? `${student.bed.room.roomNumber} • Bed ${student.bed.bedNumber}`
    : "Unassigned";
  const blockLabel = student.bed ? student.bed.room.block.name : "No block assigned";

  const payFeeTarget = student.feeRecords.find((f) => f.id === payModalFeeId);
  const receiptFeeTarget = student.feeRecords.find((f) => f.id === receiptFeeId);

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      subtitle={`${student.rollNumber} • ${blockLabel} • ${roomLabel}`}
    >
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Room & Bed</div>
              <div className="mt-2 text-xl font-bold text-slate-900">{roomLabel}</div>
              <div className="mt-1 text-xs text-slate-500 truncate">{blockLabel}</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Hostel Attendance</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-xl font-bold text-slate-900">
                  {attendanceStats.percentage}%
                </span>
                <span className="text-xs text-emerald-600 font-medium">
                  {attendanceStats.present}/{attendanceStats.total} days
                </span>
              </div>
              <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full"
                  style={{ width: `${attendanceStats.percentage}%` }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Active Gate Pass</div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-xl font-bold text-slate-900 font-mono">
                  {activePass?.gatePassCode || "None"}
                </span>
                <StatusBadge status={student.campusStatus} />
              </div>
              <div className="mt-1 text-xs text-slate-500 truncate">
                {activePass
                  ? activePass.destination
                  : "Apply for an outpass when stepping out"}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Pending Fee Dues</div>
              <div className="mt-2 text-xl font-bold text-slate-900">
                {formatCurrencyINR(pendingFeeTotal)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {pendingFees.length > 0
                  ? `${pendingFees.length} invoice(s) awaiting payment`
                  : "All hostel dues cleared"}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Quick Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  label: "Digital Smart ID",
                  desc: "Show QR at gate",
                  icon: IdCard,
                  tab: "smart-id",
                  color: "text-indigo-600 bg-indigo-50",
                },
                {
                  label: "Apply Outpass",
                  desc: "Day-out or home leave",
                  icon: CalendarClock,
                  tab: "leaves",
                  color: "text-emerald-600 bg-emerald-50",
                },
                {
                  label: "Raise Complaint",
                  desc: "Wi-Fi, electrical, plumbing",
                  icon: Wrench,
                  tab: "complaints",
                  color: "text-amber-600 bg-amber-50",
                },
                {
                  label: "Mess & Fees",
                  desc: "Meal opt-out & receipts",
                  icon: CreditCard,
                  tab: pendingFees.length > 0 ? "fees" : "mess",
                  color: "text-rose-600 bg-rose-50",
                },
              ].map((act) => (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => setActiveTab(act.tab)}
                  className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50/70 transition-all cursor-pointer group"
                >
                  <div
                    className={`h-9 w-9 rounded-lg ${act.color} flex items-center justify-center mb-2.5`}
                  >
                    <act.icon className="h-4 w-4" />
                  </div>
                  <div className="text-sm font-semibold text-slate-900 flex items-center justify-between">
                    <span>{act.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{act.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Two-column lower section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Gate Pass Preview */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Latest Leave / Outpass Status
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("leaves")}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Manage All
                </button>
              </div>
              {student.leaveRequests.length === 0 ? (
                <p className="text-xs text-slate-500">No leave requests submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {student.leaveRequests.slice(0, 3).map((leave) => (
                    <div
                      key={leave.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {leave.destination}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {leave.reason}
                        </div>
                        {leave.gatePassCode && (
                          <div className="mt-1 text-[11px] font-mono font-semibold text-emerald-700">
                            Pass: {leave.gatePassCode}
                          </div>
                        )}
                      </div>
                      <StatusBadge status={leave.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Gate Logs */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">
                Recent Gate Check-In / Check-Out Logs
              </h2>
              {student.gateLogs.length === 0 ? (
                <p className="text-xs text-slate-500">No recent gate movements logged.</p>
              ) : (
                <div className="space-y-2.5">
                  {student.gateLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={log.action} />
                          <span className="text-xs font-mono text-slate-600">
                            {log.passCodeUsed}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Verified by {log.verifiedBy.name}
                          {log.remarks ? ` • ${log.remarks}` : ""}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 text-right">
                        {new Date(log.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DIGITAL SMART ID */}
      {activeTab === "smart-id" && (
        <div className="max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between no-print">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Digital Campus Smart ID
              </h2>
              <p className="text-xs text-slate-500">
                Scan at hostel entry gates, mess counter, and library checkpoints
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print ID
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Header Band */}
            <div className="bg-gradient-to-r from-indigo-600 to-slate-900 px-6 py-5 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-indigo-200 font-semibold">
                  SpaceBasic Campus OS
                </div>
                <div className="text-base font-bold mt-0.5">RESIDENT SMART ID</div>
              </div>
              <StatusBadge status={student.campusStatus} />
            </div>

            <div className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="h-24 w-24 rounded-2xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center text-2xl font-bold text-indigo-700 shrink-0">
                  {student.user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div className="text-center sm:text-left min-w-0 flex-1">
                  <h3 className="text-xl font-bold text-slate-900">{student.user.name}</h3>
                  <p className="text-xs font-medium text-indigo-600 mt-0.5">
                    {student.department} • Year {student.year}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-mono font-semibold text-slate-800">
                      Roll: {student.rollNumber}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-xs font-mono font-semibold text-indigo-700">
                      ID: {student.smartIdCode}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-xs">
                <div>
                  <div className="text-slate-400 font-medium">Hostel Block</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{blockLabel}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-medium">Room & Bed</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{roomLabel}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-medium">Warden</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {student.bed?.room.block.wardenName || "Hostel Office"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 font-medium">Emergency Contact</div>
                  <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" />
                    {student.emergencyContact}
                  </div>
                </div>
              </div>

              {/* Scannable QR Code */}
              <div className="flex flex-col items-center justify-center p-5 rounded-2xl border border-dashed border-slate-300 bg-white">
                <QRCodeSVG
                  value={JSON.stringify({
                    smartIdCode: student.smartIdCode,
                    rollNumber: student.rollNumber,
                    name: student.user.name,
                  })}
                  size={168}
                  level="M"
                />
                <div className="mt-3 text-xs font-mono font-semibold text-slate-800">
                  {student.smartIdCode}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 text-center">
                  Security can scan or enter this code at Gate Security Verification
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LEAVE & OUTPASS */}
      {activeTab === "leaves" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Application Form */}
          <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-5 h-fit shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-600" />
              Apply for Leave / Outpass
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Workflow: Parent Approval → Warden Approval → QR Gate Pass
            </p>

            <form onSubmit={handleSubmitLeave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Leave Type
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="DAY_OUT">Day Outpass</option>
                  <option value="HOME_LEAVE">Home Leave</option>
                  <option value="EMERGENCY">Emergency Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Destination
                </label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Indiranagar, Bengaluru"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Departure Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={departureAt}
                  onChange={(e) => setDepartureAt(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Expected Return Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={returnAt}
                  onChange={(e) => setReturnAt(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Briefly state purpose of visit..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingLeave}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {submittingLeave ? "Submitting..." : "Submit Outpass Request"}
              </button>
            </form>
          </div>

          {/* Live Status Tracker & QR Gate Passes */}
          <div className="lg:col-span-2 space-y-4">
            {student.leaveRequests.map((leave) => {
              const parentDone = leave.parentStatus === "APPROVED";
              const parentRejected = leave.parentStatus === "REJECTED";
              const wardenDone = leave.wardenStatus === "APPROVED";
              const wardenRejected = leave.wardenStatus === "REJECTED";

              return (
                <div
                  key={leave.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={leave.leaveType} />
                        <StatusBadge status={leave.status} />
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 mt-2 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {leave.destination}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{leave.reason}</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-500">
                      <div>Out: {new Date(leave.departureAt).toLocaleString()}</div>
                      <div>In: {new Date(leave.returnAt).toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Live Approval Stepper */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    {/* Step 1: Parent */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        {parentDone ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : parentRejected ? (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-amber-500" />
                        )}
                        <span>1. Parent</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {leave.parentStatus}
                      </div>
                      {leave.parentRemarks && (
                        <div className="text-[10px] text-slate-600 mt-1 italic">
                          &ldquo;{leave.parentRemarks}&rdquo;
                        </div>
                      )}
                    </div>

                    {/* Step 2: Warden */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        {wardenDone ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : wardenRejected ? (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-sky-500" />
                        )}
                        <span>2. Warden</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {leave.wardenStatus}
                      </div>
                      {leave.wardenRemarks && (
                        <div className="text-[10px] text-slate-600 mt-1 italic">
                          &ldquo;{leave.wardenRemarks}&rdquo;
                        </div>
                      )}
                    </div>

                    {/* Step 3: Gate Pass */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <QrCode
                          className={`h-4 w-4 ${
                            leave.gatePassCode ? "text-emerald-600" : "text-slate-400"
                          }`}
                        />
                        <span>3. Gate Pass</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                        {leave.gatePassCode || "Pending"}
                      </div>
                    </div>
                  </div>

                  {/* Generated QR Gate Pass when Approved */}
                  {leave.status === "APPROVED" && leave.gatePassCode && (
                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-white rounded-xl border border-emerald-200 shrink-0">
                          <QRCodeSVG
                            value={JSON.stringify({
                              gatePassCode: leave.gatePassCode,
                              rollNumber: student.rollNumber,
                            })}
                            size={84}
                          />
                        </div>
                        <div>
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                            <ShieldCheck className="h-4 w-4" />
                            Active Digital Gate Pass
                          </div>
                          <div className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                            {leave.gatePassCode}
                          </div>
                          <p className="text-[11px] text-emerald-700 mt-0.5">
                            Show this QR code to Gate Security during exit & return
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(leave.gatePassCode || "");
                          showToast(`Copied pass code ${leave.gatePassCode}`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-xs font-medium text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: COMPLAINTS & MAINTENANCE */}
      {activeTab === "complaints" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Wrench className="h-4 w-4 text-indigo-600" />
              Raise Maintenance Ticket
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Report electrical, plumbing, Wi-Fi, or room issues directly to hostel staff
            </p>

            <form onSubmit={handleSubmitComplaint} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={compCategory}
                  onChange={(e) => setCompCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="ELECTRICAL">Electrical</option>
                  <option value="PLUMBING">Plumbing</option>
                  <option value="WIFI">Wi-Fi / Network</option>
                  <option value="HOUSEKEEPING">Housekeeping</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  value={compPriority}
                  onChange={(e) => setCompPriority(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Issue Summary
                </label>
                <input
                  type="text"
                  required
                  value={compTitle}
                  onChange={(e) => setCompTitle(e.target.value)}
                  placeholder="e.g. Ceiling fan regulator not working"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description & Room Details
                </label>
                <textarea
                  required
                  rows={3}
                  value={compDesc}
                  onChange={(e) => setCompDesc(e.target.value)}
                  placeholder="Describe the issue and preferred visit time..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingComp}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {submittingComp ? "Submitting..." : "Submit Ticket"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {student.complaints.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {c.ticketCode}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-medium text-slate-700">
                        {c.category}
                      </span>
                      <StatusBadge status={c.priority} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-2">
                      {c.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{c.description}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                {(c.assignedStaff || c.wardenNotes) && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-600">
                    {c.assignedStaff && (
                      <span>
                        Assigned Staff:{" "}
                        <strong className="text-slate-900">{c.assignedStaff}</strong>
                      </span>
                    )}
                    {c.wardenNotes && (
                      <span>
                        Note: <em className="text-slate-700">{c.wardenNotes}</em>
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: MESS & CAFETERIA */}
      {activeTab === "mess" && (
        <div className="space-y-6">
          {/* Today's Opt-in / Opt-out Sustainability Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-emerald-600" />
                  Today&apos;s Meal Opt-In / Opt-Out ({data.today})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toggle off meals you plan to skip to help the kitchen cut food waste
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {MEALS_ORDER.map((mealType) => {
                const pref = todayOptOuts.find((o) => o.mealType === mealType);
                const optedIn = pref ? pref.optedIn : true;
                return (
                  <div
                    key={mealType}
                    className={`p-4 rounded-xl border transition-colors ${
                      optedIn
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">{mealType}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleMeal(mealType, !optedIn)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                          optedIn
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-slate-300 text-slate-800 hover:bg-slate-400"
                        }`}
                      >
                        {optedIn ? "Opted In" : "Opted Out"}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      {optedIn ? "Plate reserved for today" : "Skipped — zero waste"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Weekly Menu */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Weekly Mess Menu
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_ORDER.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        selectedDay === day
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {MEALS_ORDER.map((mealType) => {
                  const entry = messMenu.find(
                    (m) => m.dayOfWeek === selectedDay && m.mealType === mealType
                  );
                  if (!entry) return null;
                  return (
                    <div
                      key={entry.id}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-indigo-700">
                          {entry.mealType}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {entry.timing} • ~{entry.calories} kcal
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 mt-1.5">{entry.items}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Meal Rating */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit shadow-2xs space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" />
                Rate Today&apos;s Meal
              </h2>
              <form onSubmit={handleSubmitRating} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Meal
                  </label>
                  <select
                    value={ratingMeal}
                    onChange={(e) => setRatingMeal(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    {MEALS_ORDER.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Rating ({ratingScore} / 5)
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingScore(star)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= ratingScore
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Feedback (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Taste, hygiene, temperature..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Submit Rating
                </button>
              </form>

              {todayRatings.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Your Ratings Today
                  </div>
                  {todayRatings.map((r) => (
                    <div
                      key={r.mealType}
                      className="text-xs flex items-center justify-between text-slate-600"
                    >
                      <span>{r.mealType}</span>
                      <span className="font-semibold text-amber-600">{r.rating} ★</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FEES & RECEIPTS */}
      {activeTab === "fees" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-medium text-slate-500">Total Paid</div>
              <div className="mt-1 text-2xl font-bold text-emerald-700">
                {formatCurrencyINR(
                  student.feeRecords
                    .filter((f) => f.status === "PAID")
                    .reduce((s, f) => s + f.amount, 0)
                )}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-medium text-slate-500">Outstanding Dues</div>
              <div className="mt-1 text-2xl font-bold text-rose-700">
                {formatCurrencyINR(pendingFeeTotal)}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">
                Hostel & Mess Fee Ledger
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {student.feeRecords.map((fee) => (
                <div
                  key={fee.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900">
                        {fee.title}
                      </span>
                      <StatusBadge status={fee.status} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Semester: {fee.semester} • Due:{" "}
                      {new Date(fee.dueDate).toLocaleDateString()}
                      {fee.receiptNumber ? ` • Receipt: ${fee.receiptNumber}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-base font-bold text-slate-900">
                      {formatCurrencyINR(fee.amount)}
                    </div>
                    {fee.status === "PAID" ? (
                      <button
                        type="button"
                        onClick={() => setReceiptFeeId(fee.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        Receipt
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPayModalFeeId(fee.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white cursor-pointer"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay Now
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Simulated Pay Now Modal */}
      {payFeeTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Complete Hostel Fee Payment
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{payFeeTarget.title}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Payable Amount</span>
              <span className="text-lg font-bold text-slate-900">
                {formatCurrencyINR(payFeeTarget.amount)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Select Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "CARD", "NETBANKING"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      payMethod === m
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayModalFeeId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={handlePayFee}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {paying
                  ? "Processing..."
                  : `Pay ${formatCurrencyINR(payFeeTarget.amount)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Receipt Modal */}
      {receiptFeeTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600">
                  SPACEBASIC CAMPUS
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Official Fee Receipt
                </h3>
              </div>
              <StatusBadge status="PAID" />
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt No</span>
                <span className="font-mono font-semibold text-slate-900">
                  {receiptFeeTarget.receiptNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID</span>
                <span className="font-mono text-slate-800">
                  {receiptFeeTarget.transactionId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Student</span>
                <span className="font-semibold text-slate-900">
                  {student.user.name} ({student.rollNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Hostel & Room</span>
                <span className="text-slate-800">
                  {blockLabel} • {roomLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Description</span>
                <span className="text-slate-800">{receiptFeeTarget.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode</span>
                <span className="text-slate-800">
                  {receiptFeeTarget.paymentMethod || "UPI"}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 text-sm font-bold">
                <span>Amount Paid</span>
                <span className="text-emerald-700">
                  {formatCurrencyINR(receiptFeeTarget.amount)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setReceiptFeeId(null)}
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
