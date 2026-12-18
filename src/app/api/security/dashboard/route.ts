import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await requireRole(["SECURITY"]);
  if (auth.errorResponse) return auth.errorResponse;

  const [recentLogs, activePasses, outStudents] = await Promise.all([
    prisma.gateLog.findMany({
      orderBy: { timestamp: "desc" },
      take: 25,
      include: {
        verifiedBy: { select: { name: true } },
        student: {
          include: {
            user: { select: { name: true, phone: true } },
            bed: {
              include: { room: { include: { block: true } } },
            },
          },
        },
        leaveRequest: {
          select: { gatePassCode: true, leaveType: true, destination: true },
        },
      },
    }),
    prisma.leaveRequest.findMany({
      where: { status: "APPROVED", gatePassCode: { not: null } },
      include: {
        student: {
          include: {
            user: { select: { name: true, phone: true } },
            bed: {
              include: { room: { include: { block: true } } },
            },
          },
        },
      },
      orderBy: { departureAt: "asc" },
    }),
    prisma.studentProfile.findMany({
      where: { campusStatus: "OUT_ON_LEAVE" },
      include: {
        user: { select: { name: true, phone: true } },
        bed: {
          include: { room: { include: { block: true } } },
        },
        leaveRequests: {
          where: { status: "APPROVED" },
          orderBy: { updatedAt: "desc" },
          take: 1,
        },
      },
    }),
  ]);

  return NextResponse.json({
    recentLogs,
    activePasses,
    outStudents,
  });
}
