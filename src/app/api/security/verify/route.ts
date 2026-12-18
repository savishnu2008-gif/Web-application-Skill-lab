import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await requireRole(["SECURITY"]);
  if (auth.errorResponse) return auth.errorResponse;

  const rawCode = (request.nextUrl.searchParams.get("code") || "").trim();
  if (!rawCode) {
    return NextResponse.json(
      { error: "Please enter a Gate Pass code, Smart ID, or Roll Number." },
      { status: 400 }
    );
  }

  // Try matching gatePassCode first, or QR payload JSON if scanned from QR
  let searchCode = rawCode.toUpperCase();
  if (rawCode.startsWith("{")) {
    try {
      const parsed = JSON.parse(rawCode);
      if (parsed.gatePassCode) searchCode = String(parsed.gatePassCode).toUpperCase();
      else if (parsed.smartIdCode) searchCode = String(parsed.smartIdCode).toUpperCase();
    } catch {
      // ignore invalid JSON, use raw string
    }
  }

  const leaveByPass = await prisma.leaveRequest.findFirst({
    where: {
      gatePassCode: searchCode,
    },
    include: {
      student: {
        include: {
          user: { select: { name: true, phone: true, email: true } },
          bed: {
            include: { room: { include: { block: true } } },
          },
          gateLogs: {
            orderBy: { timestamp: "desc" },
            take: 5,
          },
        },
      },
    },
  });

  if (leaveByPass) {
    return NextResponse.json({
      matchedBy: "GATE_PASS",
      verified: leaveByPass.status === "APPROVED",
      student: leaveByPass.student,
      activeLeave: leaveByPass,
    });
  }

  const student = await prisma.studentProfile.findFirst({
    where: {
      OR: [{ smartIdCode: searchCode }, { rollNumber: searchCode }],
    },
    include: {
      user: { select: { name: true, phone: true, email: true } },
      bed: {
        include: { room: { include: { block: true } } },
      },
      leaveRequests: {
        orderBy: { createdAt: "desc" },
        take: 3,
      },
      gateLogs: {
        orderBy: { timestamp: "desc" },
        take: 5,
      },
    },
  });

  if (!student) {
    return NextResponse.json(
      { error: `No student or gate pass found for code "${searchCode}".` },
      { status: 404 }
    );
  }

  const activeLeave =
    student.leaveRequests.find((l) => l.status === "APPROVED") ||
    student.leaveRequests[0] ||
    null;

  return NextResponse.json({
    matchedBy: "SMART_ID",
    verified: activeLeave?.status === "APPROVED",
    student,
    activeLeave,
  });
}
