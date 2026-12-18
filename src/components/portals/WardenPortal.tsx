"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  BedDouble,
  CalendarCheck2,
  ClipboardCheck,
  Wrench,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Bell,
  Plus,
  UserPlus,
  Search,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatCurrencyINR,
  getTodayDateString,
  type SessionUser,
} from "@/lib/types";

interface WardenData {
  kpis: {
    occupancyRate: number;
    occupiedBeds: number;
    totalBeds: number;
    studentsOnLeave: number;
    openComplaints: number;
    pendingFeeDefaulters: number;
  };
  blocks: Array<{
    id: string;
    name: string;
    code: string;
    gender: string;
    totalFloors: number;
    wardenName: string;
    rooms: Array<{
      id: string;
      roomNumber: string;
      floor: number;
      capacity: number;
      roomType: string;
      status: string;
      beds: Array<{
        id: string;
        bedNumber: string;
        isOccupied: boolean;
        student: {
          id: string;
          rollNumber: string;
          user: { name: string };
        } | null;
      }>;
    }>;
  }>;
  students: Array<{
    id: string;
    rollNumber: string;
    department: string;
    year: number;
    campusStatus: string;
    bedId: string | null;
    user: { name: string; email: string; phone: string | null };
    bed: {
      id: string;
      bedNumber: string;
      room: { id: string; roomNumber: string; floor: number; block: { id: string; name: string; code: string } };
    } | null;
  }>;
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
    student: {
      id: string;
      rollNumber: string;
      user: { name: string };
      bed: {
        bedNumber: string;
        room: { roomNumber: string; block: { code: string } };
      } | null;
    };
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
    student: {
      rollNumber: string;
      user: { name: string };
      bed: {
        room: { roomNumber: string; block: { code: string } };
      } | null;
    };
  }>;
  feeRecords: Array<{
    id: string;
    title: string;
    semester: string;
    amount: number;
    dueDate: string;
    status: string;
    paidAt: string | null;
    receiptNumber: string | null;
    reminderSentAt: string | null;
    student: {
      id: string;
      rollNumber: string;
      user: { name: string; email: string };
      bed: {
        room: { roomNumber: string; block: { code: string } };
      } | null;
    };
  }>;
  attendanceDate: string;
  attendanceForDate: Array<{ studentId: string; status: string }>;
}

export function WardenPortal({ user }: { user: SessionUser }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState<WardenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Room & Bed management
  const [selectedBlockId, setSelectedBlockId] = useState<string>("ALL");
  const [assignModalBed, setAssignModalBed] = useState<{
    bedId: string;
    label: string;
    currentStudentId: string | null;
  } | null>(null);
  const [assignStudentId, setAssignStudentId] = useState<string>("");
  const [addRoomOpen, setAddRoomOpen] = useState(false);
  const [newRoomBlockId, setNewRoomBlockId] = useState("");
  const [newRoomNumber, setNewRoomNumber] = useState("");
  const [newRoomFloor, setNewRoomFloor] = useState(1);
  const [newRoomCap, setNewRoomCap] = useState(2);

  // Leaves
  const [leaveRemarks, setLeaveRemarks] = useState<Record<string, string>>({});

  // Attendance
  const [attendanceDate, setAttendanceDate] = useState(getTodayDateString());
  const [attBlockFilter, setAttBlockFilter] = useState("ALL");
  const [attFloorFilter, setAttFloorFilter] = useState("ALL");

  // Maintenance
  const [compCatFilter, setCompCatFilter] = useState("ALL");
  const [compStatusFilter, setCompStatusFilter] = useState("ALL");
  const [staffInputs, setStaffInputs] = useState<Record<string, string>>({});
  const [notesInputs, setNotesInputs] = useState<Record<string, string>>({});

  // Fees
  const [feeFilter, setFeeFilter] = useState("ALL");
  const [feeSearch, setFeeSearch] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async (dateOverride?: string) => {
    const d = dateOverride || attendanceDate;
    const res = await fetch(`/api/warden/dashboard?date=${encodeURIComponent(d)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json: WardenData = await res.json();
      setData(json);
      if (json.blocks.length > 0 && !newRoomBlockId) {
        setNewRoomBlockId(json.blocks[0].id);
      }
    }
    setLoading(false);
  }, [attendanceDate, newRoomBlockId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/warden/dashboard?date=${encodeURIComponent(attendanceDate)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: WardenData | null) => {
        if (active && json) {
          setData(json);
          if (json.blocks.length > 0) {
            setNewRoomBlockId((prev) => prev || json.blocks[0].id);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attendanceDate]);

  async function handleAssignBed(e: React.FormEvent) {
    e.preventDefault();
    if (!assignModalBed) return;

    if (!assignStudentId && assignModalBed.currentStudentId) {
      // Unassign current student
      const res = await fetch("/api/warden/rooms/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: assignModalBed.currentStudentId,
          bedId: null,
        }),
      });
      if (res.ok) {
        showToast(`Vacated ${assignModalBed.label}`);
        setAssignModalBed(null);
        await loadData();
      }
      return;
    }

    if (!assignStudentId) return;

    const res = await fetch("/api/warden/rooms/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: assignStudentId,
        bedId: assignModalBed.bedId,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(`Assigned student to ${assignModalBed.label}`);
      setAssignModalBed(null);
      await loadData();
    } else {
      showToast(json.error || "Failed to assign bed");
    }
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/warden/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blockId: newRoomBlockId,
        roomNumber: newRoomNumber,
        floor: newRoomFloor,
        capacity: newRoomCap,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setNewRoomNumber("");
      setAddRoomOpen(false);
      showToast(`Room ${json.room.roomNumber} created with ${newRoomCap} beds.`);
      await loadData();
    } else {
      showToast(json.error || "Could not create room");
    }
  }

  async function handleLeaveDecision(id: string, action: "APPROVE" | "REJECT") {
    const res = await fetch(`/api/warden/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, remarks: leaveRemarks[id] || "" }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(
        action === "APPROVE"
          ? `Approved! Gate pass ${json.leave.gatePassCode} generated.`
          : "Leave request rejected."
      );
      await loadData();
    } else {
      showToast(json.error || "Action failed");
    }
  }

  async function handleMarkAttendance(studentId: string, status: string) {
    const res = await fetch("/api/warden/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: attendanceDate, studentId, status }),
    });
    if (res.ok) {
      await loadData(attendanceDate);
    }
  }

  async function handleMarkAllPresent(studentIds: string[]) {
    if (studentIds.length === 0) return;
    const res = await fetch("/api/warden/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: attendanceDate,
        entries: studentIds.map((studentId) => ({ studentId, status: "PRESENT" })),
      }),
    });
    if (res.ok) {
      showToast(`Marked ${studentIds.length} students Present for ${attendanceDate}.`);
      await loadData(attendanceDate);
    }
  }

  async function handleUpdateComplaint(
    id: string,
    status: string,
    currentStaff: string | null,
    currentNotes: string | null
  ) {
    const assignedStaff =
      staffInputs[id] !== undefined ? staffInputs[id] : currentStaff || "";
    const wardenNotes =
      notesInputs[id] !== undefined ? notesInputs[id] : currentNotes || "";
    const res = await fetch(`/api/warden/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, assignedStaff, wardenNotes }),
    });
    if (res.ok) {
      showToast("Maintenance ticket updated.");
      await loadData();
    }
  }

  async function handleSendFeeReminder(feeId: string, studentName: string) {
    const res = await fetch(`/api/warden/fees/${feeId}/remind`, {
      method: "POST",
    });
    if (res.ok) {
      showToast(`Payment reminder sent to ${studentName} and parent.`);
      await loadData();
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

  const pendingWardenLeaves = data.leaveRequests.filter(
    (l) => l.status === "PENDING_WARDEN"
  );

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "rooms", label: "Rooms & Beds", icon: BedDouble },
    {
      id: "leaves",
      label: "Leave Approvals",
      icon: CalendarCheck2,
      badge: pendingWardenLeaves.length || undefined,
    },
    { id: "attendance", label: "Attendance", icon: ClipboardCheck },
    {
      id: "maintenance",
      label: "Maintenance",
      icon: Wrench,
      badge: data.kpis.openComplaints || undefined,
    },
    {
      id: "fees",
      label: "Fee Tracker",
      icon: IndianRupee,
      badge: data.kpis.pendingFeeDefaulters || undefined,
    },
  ];

  const attendanceMap = new Map(
    data.attendanceForDate.map((a) => [a.studentId, a.status])
  );

  const filteredAttStudents = data.students.filter((s) => {
    if (attBlockFilter !== "ALL" && s.bed?.room.block.id !== attBlockFilter) {
      return false;
    }
    if (
      attFloorFilter !== "ALL" &&
      String(s.bed?.room.floor || "") !== attFloorFilter
    ) {
      return false;
    }
    return true;
  });

  const filteredComplaints = data.complaints.filter((c) => {
    if (compCatFilter !== "ALL" && c.category !== compCatFilter) return false;
    if (compStatusFilter !== "ALL" && c.status !== compStatusFilter) return false;
    return true;
  });

  const filteredFees = data.feeRecords.filter((f) => {
    if (feeFilter !== "ALL" && f.status !== feeFilter) return false;
    if (feeSearch.trim()) {
      const q = feeSearch.trim().toLowerCase();
      return (
        f.student.user.name.toLowerCase().includes(q) ||
        f.student.rollNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      subtitle={`${data.blocks.length} Hostel Blocks • ${data.students.length} Active Residents`}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">Occupancy Rate</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900">
                  {data.kpis.occupancyRate}%
                </span>
                <span className="text-xs text-slate-500">
                  ({data.kpis.occupiedBeds}/{data.kpis.totalBeds} beds)
                </span>
              </div>
              <div className="mt-2.5 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${data.kpis.occupancyRate}%` }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">
                Students Currently on Leave
              </div>
              <div className="mt-2 text-2xl font-bold text-amber-600">
                {data.kpis.studentsOnLeave}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {pendingWardenLeaves.length} awaiting warden approval
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">
                Open Maintenance Tickets
              </div>
              <div className="mt-2 text-2xl font-bold text-indigo-600">
                {data.kpis.openComplaints}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Across electrical, plumbing & Wi-Fi
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-medium text-slate-500">
                Pending Fee Defaulters
              </div>
              <div className="mt-2 text-2xl font-bold text-rose-600">
                {data.kpis.pendingFeeDefaulters}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Students with unpaid semester invoices
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Warden Approvals Preview */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Leave Requests Ready for Warden Action
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("leaves")}
                  className="text-xs font-medium text-indigo-600 cursor-pointer"
                >
                  View Queue
                </button>
              </div>
              {pendingWardenLeaves.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No requests currently awaiting warden approval.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingWardenLeaves.slice(0, 4).map((l) => (
                    <div
                      key={l.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          {l.student.user.name} ({l.student.rollNumber})
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {l.destination} • {l.reason}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("leaves")}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Block Occupancy Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Block Occupancy Summary
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("rooms")}
                  className="text-xs font-medium text-indigo-600 cursor-pointer"
                >
                  Manage Rooms
                </button>
              </div>
              <div className="space-y-4">
                {data.blocks.map((block) => {
                  const total = block.rooms.reduce((s, r) => s + r.beds.length, 0);
                  const occ = block.rooms.reduce(
                    (s, r) => s + r.beds.filter((b) => b.isOccupied).length,
                    0
                  );
                  const pct = total > 0 ? Math.round((occ / total) * 100) : 0;
                  return (
                    <div
                      key={block.id}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {block.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {block.gender} Hostel • {block.rooms.length} Rooms • Warden:{" "}
                            {block.wardenName}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-slate-900">
                            {occ}/{total} beds
                          </div>
                          <div className="text-xs text-emerald-700 font-medium">
                            {pct}% full
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HOSTEL & ROOM MANAGEMENT */}
      {activeTab === "rooms" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedBlockId("ALL")}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  selectedBlockId === "ALL"
                    ? "bg-indigo-600 text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                All Blocks
              </button>
              {data.blocks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBlockId(b.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    selectedBlockId === b.id
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-700"
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAddRoomOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Room
            </button>
          </div>

          {data.blocks
            .filter((b) => selectedBlockId === "ALL" || b.id === selectedBlockId)
            .map((block) => (
              <div key={block.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    {block.name} ({block.code})
                  </h2>
                  <span className="text-xs text-slate-500">
                    {block.gender} • {block.totalFloors} Floors
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {block.rooms.map((room) => {
                    const occ = room.beds.filter((b) => b.isOccupied).length;
                    return (
                      <div
                        key={room.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold text-slate-900">
                              Room {room.roomNumber}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Floor {room.floor} • {room.roomType} ({occ}/
                              {room.capacity} occupied)
                            </div>
                          </div>
                          <StatusBadge status={room.status} />
                        </div>

                        <div className="space-y-2">
                          {room.beds.map((bed) => (
                            <button
                              key={bed.id}
                              type="button"
                              onClick={() => {
                                setAssignModalBed({
                                  bedId: bed.id,
                                  label: `${room.roomNumber} • Bed ${bed.bedNumber}`,
                                  currentStudentId: bed.student?.id || null,
                                });
                                setAssignStudentId(bed.student?.id || "");
                              }}
                              className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                bed.isOccupied
                                  ? "border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50"
                                  : "border-dashed border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50"
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="font-mono font-bold text-slate-700 mr-2">
                                  {bed.bedNumber}
                                </span>
                                {bed.student ? (
                                  <span className="font-medium text-slate-900 truncate">
                                    {bed.student.user.name} ({bed.student.rollNumber})
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-medium">
                                    Vacant — Click to Assign
                                  </span>
                                )}
                              </div>
                              <UserPlus className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 3: LEAVE APPROVALS */}
      {activeTab === "leaves" && (
        <div className="space-y-4">
          {data.leaveRequests.map((leave) => (
            <div
              key={leave.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">
                      {leave.student.user.name}
                    </span>
                    <span className="text-xs font-mono text-slate-500">
                      {leave.student.rollNumber}
                    </span>
                    {leave.student.bed && (
                      <span className="text-xs text-slate-500">
                        • {leave.student.bed.room.block.code}{" "}
                        {leave.student.bed.room.roomNumber}
                      </span>
                    )}
                    <StatusBadge status={leave.leaveType} />
                    <StatusBadge status={leave.status} />
                  </div>
                  <div className="text-xs font-semibold text-slate-800 mt-2">
                    Destination: {leave.destination}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{leave.reason}</div>
                </div>

                <div className="text-xs text-slate-500 sm:text-right">
                  <div>Out: {new Date(leave.departureAt).toLocaleString()}</div>
                  <div>In: {new Date(leave.returnAt).toLocaleString()}</div>
                  {leave.gatePassCode && (
                    <div className="mt-1 font-mono font-bold text-emerald-700">
                      Pass: {leave.gatePassCode}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">Parent Status:</span>
                  <StatusBadge status={leave.parentStatus} />
                  {leave.parentRemarks && (
                    <span className="text-slate-600 italic">
                      &ldquo;{leave.parentRemarks}&rdquo;
                    </span>
                  )}
                </div>

                {leave.status === "PENDING_WARDEN" ? (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <input
                      type="text"
                      placeholder="Optional warden remarks..."
                      value={leaveRemarks[leave.id] || ""}
                      onChange={(e) =>
                        setLeaveRemarks((prev) => ({
                          ...prev,
                          [leave.id]: e.target.value,
                        }))
                      }
                      className="flex-1 sm:w-52 px-3 py-1.5 text-xs rounded-xl border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleLeaveDecision(leave.id, "APPROVE")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLeaveDecision(leave.id, "REJECT")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                ) : leave.status === "PENDING_PARENT" ? (
                  <span className="text-xs font-medium text-amber-700">
                    Waiting for Parent approval first
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: ATTENDANCE MANAGEMENT */}
      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Roll-Call Date
                </label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => {
                    setAttendanceDate(e.target.value);
                    loadData(e.target.value);
                  }}
                  className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Block
                </label>
                <select
                  value={attBlockFilter}
                  onChange={(e) => setAttBlockFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="ALL">All Blocks</option>
                  {data.blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Floor
                </label>
                <select
                  value={attFloorFilter}
                  onChange={(e) => setAttFloorFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="ALL">All Floors</option>
                  <option value="1">Floor 1</option>
                  <option value="2">Floor 2</option>
                  <option value="3">Floor 3</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleMarkAllPresent(filteredAttStudents.map((s) => s.id))
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              Mark Filtered Present
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Room</th>
                    <th className="px-4 py-3 font-semibold">Campus Status</th>
                    <th className="px-4 py-3 font-semibold">
                      Attendance ({attendanceDate})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttStudents.map((s) => {
                    const current = attendanceMap.get(s.id) || "UNMARKED";
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {s.user.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {s.rollNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {s.bed
                            ? `${s.bed.room.block.code} • ${s.bed.room.roomNumber}`
                            : "Unassigned"}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={s.campusStatus} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {(["PRESENT", "ABSENT", "ON_LEAVE"] as const).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleMarkAttendance(s.id, st)}
                                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                                    current === st
                                      ? st === "PRESENT"
                                        ? "bg-emerald-600 text-white"
                                        : st === "ABSENT"
                                          ? "bg-rose-600 text-white"
                                          : "bg-amber-500 text-white"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  {st === "ON_LEAVE"
                                    ? "On Leave"
                                    : st === "PRESENT"
                                      ? "Present"
                                      : "Absent"}
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MAINTENANCE QUEUE */}
      {activeTab === "maintenance" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
            <select
              value={compCatFilter}
              onChange={(e) => setCompCatFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">All Categories</option>
              <option value="ELECTRICAL">Electrical</option>
              <option value="PLUMBING">Plumbing</option>
              <option value="WIFI">Wi-Fi</option>
              <option value="HOUSEKEEPING">Housekeeping</option>
              <option value="OTHER">Other</option>
            </select>
            <select
              value={compStatusFilter}
              onChange={(e) => setCompStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredComplaints.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {c.ticketCode}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-700">
                        {c.category}
                      </span>
                      <StatusBadge status={c.priority} />
                      <span className="text-xs text-slate-500">
                        {c.student.user.name} (
                        {c.student.bed
                          ? c.student.bed.room.roomNumber
                          : c.student.rollNumber}
                        )
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1.5">
                      {c.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{c.description}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Assign staff (e.g. Ramesh - Electrician)"
                    value={
                      staffInputs[c.id] !== undefined
                        ? staffInputs[c.id]
                        : c.assignedStaff || ""
                    }
                    onChange={(e) =>
                      setStaffInputs((prev) => ({
                        ...prev,
                        [c.id]: e.target.value,
                      }))
                    }
                    className="px-3 py-1.5 text-xs rounded-xl border border-slate-200"
                  />
                  <input
                    type="text"
                    placeholder="Warden notes..."
                    value={
                      notesInputs[c.id] !== undefined
                        ? notesInputs[c.id]
                        : c.wardenNotes || ""
                    }
                    onChange={(e) =>
                      setNotesInputs((prev) => ({
                        ...prev,
                        [c.id]: e.target.value,
                      }))
                    }
                    className="px-3 py-1.5 text-xs rounded-xl border border-slate-200"
                  />
                  <div className="flex items-center gap-1.5">
                    {(["OPEN", "IN_PROGRESS", "RESOLVED"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          handleUpdateComplaint(
                            c.id,
                            st,
                            c.assignedStaff,
                            c.wardenNotes
                          )
                        }
                        className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-semibold cursor-pointer ${
                          c.status === st
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {st === "IN_PROGRESS"
                          ? "In Progress"
                          : st === "OPEN"
                            ? "Open"
                            : "Resolve"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: FEE TRACKER */}
      {activeTab === "fees" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["ALL", "PAID", "PENDING", "OVERDUE"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFeeFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    feeFilter === st
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search student or roll..."
                value={feeSearch}
                onChange={(e) => setFeeSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Invoice</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFees.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {f.student.user.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {f.student.rollNumber} •{" "}
                          {f.student.bed?.room.roomNumber || "No Room"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">{f.title}</div>
                        <div className="text-[11px] text-slate-500">
                          Due: {new Date(f.dueDate).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {formatCurrencyINR(f.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={f.status} />
                      </td>
                      <td className="px-4 py-3">
                        {f.status === "PAID" ? (
                          <span className="font-mono text-[11px] text-slate-500">
                            {f.receiptNumber}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleSendFeeReminder(f.id, f.student.user.name)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 font-semibold cursor-pointer"
                          >
                            <Bell className="h-3 w-3" />
                            {f.reminderSentAt ? "Remind Again" : "Send Reminder"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Assign/Reassign Bed Modal */}
      {assignModalBed && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignBed}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Assign / Reassign Bed
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{assignModalBed.label}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Student (or leave blank to vacate bed)
              </label>
              <select
                value={assignStudentId}
                onChange={(e) => setAssignStudentId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                <option value="">-- Vacate Bed --</option>
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.user.name} ({s.rollNumber}) —{" "}
                    {s.bed ? `${s.bed.room.roomNumber} ${s.bed.bedNumber}` : "Unassigned"}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalBed(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Bed Assignment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Room Modal */}
      {addRoomOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateRoom}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Add New Hostel Room</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Hostel Block
              </label>
              <select
                value={newRoomBlockId}
                onChange={(e) => setNewRoomBlockId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                {data.blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Room No
                </label>
                <input
                  type="text"
                  required
                  value={newRoomNumber}
                  onChange={(e) => setNewRoomNumber(e.target.value)}
                  placeholder="A-303"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Floor
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={newRoomFloor}
                  onChange={(e) => setNewRoomFloor(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Beds
                </label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={newRoomCap}
                  onChange={(e) => setNewRoomCap(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddRoomOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Create Room
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
