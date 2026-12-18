import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTodayDateString } from "@/lib/types";

export async function GET() {
  const auth = await requireRole(["STUDENT"]);
  if (auth.errorResponse) return auth.errorResponse;

  const student = await prisma.studentProfile.findUnique({
    where: { userId: auth.user.userId },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      bed: {
        include: {
          room: {
            include: { block: true },
          },
        },
      },
      parent: { select: { name: true, phone: true, email: true } },
      leaveRequests: { orderBy: { createdAt: "desc" } },
      complaints: { orderBy: { createdAt: "desc" } },
      attendanceRecords: { orderBy: { date: "desc" }, take: 30 },
      feeRecords: { orderBy: { dueDate: "desc" } },
      gateLogs: {
        orderBy: { timestamp: "desc" },
        take: 10,
        include: { verifiedBy: { select: { name: true } } },
      },
    },
  });

  if (!student) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const today = getTodayDateString();
  const [messMenu, todayOptOuts, todayRatings] = await Promise.all([
    prisma.messMenu.findMany(),
    prisma.messOptOut.findMany({
      where: { studentId: student.id, date: today },
    }),
    prisma.messRating.findMany({
      where: { studentId: student.id, date: today },
    }),
  ]);

  const totalAttendance = student.attendanceRecords.length;
  const presentCount = student.attendanceRecords.filter(
    (r) => r.status === "PRESENT"
  ).length;
  const attendancePct =
    totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 100;

  return NextResponse.json({
    student,
    attendanceStats: {
      total: totalAttendance,
      present: presentCount,
      percentage: attendancePct,
    },
    messMenu,
    today,
    todayOptOuts,
    todayRatings,
  });
}
