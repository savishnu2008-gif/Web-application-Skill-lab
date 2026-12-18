import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTodayDateString } from "@/lib/types";

export async function GET(request: NextRequest) {
  const auth = await requireRole(["WARDEN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const dateParam = request.nextUrl.searchParams.get("date") || getTodayDateString();

  const [blocks, students, leaveRequests, complaints, feeRecords, attendanceForDate] =
    await Promise.all([
      prisma.hostelBlock.findMany({
        include: {
          rooms: {
            orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
            include: {
              beds: {
                orderBy: { bedNumber: "asc" },
                include: {
                  student: {
                    include: {
                      user: { select: { name: true, email: true, phone: true } },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { code: "asc" },
      }),
      prisma.studentProfile.findMany({
        include: {
          user: { select: { name: true, email: true, phone: true } },
          bed: {
            include: {
              room: { include: { block: true } },
            },
          },
          parent: { select: { name: true, phone: true } },
        },
        orderBy: { rollNumber: "asc" },
      }),
      prisma.leaveRequest.findMany({
        include: {
          student: {
            include: {
              user: { select: { name: true } },
              bed: {
                include: {
                  room: { include: { block: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.complaint.findMany({
        include: {
          student: {
            include: {
              user: { select: { name: true } },
              bed: {
                include: {
                  room: { include: { block: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.feeRecord.findMany({
        include: {
          student: {
            include: {
              user: { select: { name: true, email: true } },
              bed: {
                include: {
                  room: { include: { block: true } },
                },
              },
            },
          },
        },
        orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      }),
      prisma.attendanceRecord.findMany({
        where: { date: dateParam },
      }),
    ]);

  const totalBeds = blocks.reduce(
    (sum, b) => sum + b.rooms.reduce((rSum, r) => rSum + r.beds.length, 0),
    0
  );
  const occupiedBeds = blocks.reduce(
    (sum, b) =>
      sum +
      b.rooms.reduce(
        (rSum, r) => rSum + r.beds.filter((bed) => bed.isOccupied).length,
        0
      ),
    0
  );
  const occupancyRate =
    totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const studentsOnLeave = students.filter(
    (s) => s.campusStatus === "OUT_ON_LEAVE"
  ).length;
  const openComplaints = complaints.filter((c) => c.status !== "RESOLVED").length;
  const pendingFeeDefaulters = new Set(
    feeRecords.filter((f) => f.status !== "PAID").map((f) => f.studentId)
  ).size;

  return NextResponse.json({
    kpis: {
      occupancyRate,
      occupiedBeds,
      totalBeds,
      studentsOnLeave,
      openComplaints,
      pendingFeeDefaulters,
    },
    blocks,
    students,
    leaveRequests,
    complaints,
    feeRecords,
    attendanceDate: dateParam,
    attendanceForDate,
  });
}
