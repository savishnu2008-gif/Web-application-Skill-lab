import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireRole(["PARENT"]);
  if (auth.errorResponse) return auth.errorResponse;

  const children = await prisma.studentProfile.findMany({
    where: { parentId: auth.user.userId },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      bed: {
        include: {
          room: { include: { block: true } },
        },
      },
      attendanceRecords: { orderBy: { date: "desc" }, take: 30 },
      leaveRequests: { orderBy: { createdAt: "desc" } },
      feeRecords: { orderBy: { dueDate: "desc" } },
      gateLogs: {
        orderBy: { timestamp: "desc" },
        take: 15,
        include: { verifiedBy: { select: { name: true } } },
      },
    },
    orderBy: { rollNumber: "asc" },
  });

  const enrichedChildren = children.map((child) => {
    const total = child.attendanceRecords.length;
    const present = child.attendanceRecords.filter(
      (r) => r.status === "PRESENT"
    ).length;
    const attendancePct = total > 0 ? Math.round((present / total) * 100) : 100;
    return {
      ...child,
      attendanceStats: {
        total,
        present,
        percentage: attendancePct,
      },
    };
  });

  return NextResponse.json({ children: enrichedChildren });
}
