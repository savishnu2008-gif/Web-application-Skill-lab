import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTodayDateString } from "@/lib/types";

export async function POST(request: Request) {
  const auth = await requireRole(["SECURITY"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await request.json();
  const studentId = String(body.studentId || "");
  const leaveRequestId = body.leaveRequestId ? String(body.leaveRequestId) : null;
  const action = String(body.action || "").toUpperCase();
  const passCodeUsed = String(body.passCodeUsed || "").trim() || "MANUAL";
  const remarks = typeof body.remarks === "string" ? body.remarks.trim() : null;

  if (!studentId || (action !== "CHECK_OUT" && action !== "CHECK_IN")) {
    return NextResponse.json(
      { error: "studentId and valid action (CHECK_OUT / CHECK_IN) are required" },
      { status: 400 }
    );
  }

  const student = await prisma.studentProfile.findUnique({
    where: { id: studentId },
  });
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const log = await tx.gateLog.create({
      data: {
        studentId,
        leaveRequestId,
        action,
        verifiedById: auth.user.userId,
        passCodeUsed,
        remarks,
      },
    });

    const newCampusStatus = action === "CHECK_OUT" ? "OUT_ON_LEAVE" : "ON_CAMPUS";
    await tx.studentProfile.update({
      where: { id: studentId },
      data: { campusStatus: newCampusStatus },
    });

    if (action === "CHECK_IN" && leaveRequestId) {
      await tx.leaveRequest.update({
        where: { id: leaveRequestId },
        data: { status: "COMPLETED" },
      });
    }

    if (action === "CHECK_OUT") {
      const today = getTodayDateString();
      await tx.attendanceRecord.upsert({
        where: {
          studentId_date: { studentId, date: today },
        },
        update: { status: "ON_LEAVE" },
        create: {
          studentId,
          date: today,
          status: "ON_LEAVE",
          markedById: auth.user.userId,
        },
      });
    }

    return log;
  });

  return NextResponse.json({ log: result }, { status: 201 });
}
