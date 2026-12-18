import React from "react";

const STATUS_STYLES: Record<string, string> = {
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PRESENT: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ON_CAMPUS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CHECK_IN: "bg-emerald-50 text-emerald-700 border-emerald-200",

  PENDING_PARENT: "bg-amber-50 text-amber-700 border-amber-200",
  PENDING_WARDEN: "bg-sky-50 text-sky-700 border-sky-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  IN_PROGRESS: "bg-sky-50 text-sky-700 border-sky-200",
  OUT_ON_LEAVE: "bg-amber-50 text-amber-700 border-amber-200",
  ON_LEAVE: "bg-amber-50 text-amber-700 border-amber-200",
  CHECK_OUT: "bg-amber-50 text-amber-700 border-amber-200",
  MEDIUM: "bg-amber-50 text-amber-700 border-amber-200",
  MAINTENANCE: "bg-amber-50 text-amber-700 border-amber-200",

  OPEN: "bg-indigo-50 text-indigo-700 border-indigo-200",
  COMPLETED: "bg-slate-100 text-slate-700 border-slate-200",
  LOW: "bg-slate-100 text-slate-700 border-slate-200",

  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  OVERDUE: "bg-rose-50 text-rose-700 border-rose-200",
  ABSENT: "bg-rose-50 text-rose-700 border-rose-200",
  HIGH: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING_PARENT: "Pending Parent",
  PENDING_WARDEN: "Pending Warden",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  COMPLETED: "Completed",
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  PAID: "Paid",
  PENDING: "Pending",
  OVERDUE: "Overdue",
  ON_CAMPUS: "On Campus",
  OUT_ON_LEAVE: "Out on Leave",
  PRESENT: "Present",
  ABSENT: "Absent",
  ON_LEAVE: "On Leave",
  CHECK_OUT: "Checked Out",
  CHECK_IN: "Checked In",
  DAY_OUT: "Day Out",
  HOME_LEAVE: "Home Leave",
  EMERGENCY: "Emergency",
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const style =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  const text = label || STATUS_LABELS[status] || status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style}`}
    >
      {text}
    </span>
  );
}
