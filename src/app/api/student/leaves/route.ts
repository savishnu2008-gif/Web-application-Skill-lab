import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const auth = await requireRole(["STUDENT"]);
  if (auth.errorResponse) return auth.errorResponse;

  const student = await prisma.studentProfile.findUnique({
    where: { userId: auth.user.userId },
  });
  if (!student) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const body = await request.json();
  const leaveType = String(body.leaveType || "DAY_OUT");
  const reason = String(body.reason || "").trim();
  const destination = String(body.destination || "").trim();
  const departureAt = new Date(body.departureAt);
  const returnAt = new Date(body.returnAt);

  if (!reason || !destination || Number.isNaN(departureAt.getTime()) || Number.isNaN(returnAt.getTime())) {
    return NextResponse.json(
      { error: "Please fill in reason, destination, departure, and return date/time." },
      { status: 400 }
    );
  }

  if (returnAt < departureAt) {
    return NextResponse.json(
      { error: "Return date/time must be after departure date/time." },
      { status: 400 }
    );
  }

  const leave = await prisma.leaveRequest.create({
    data: {
      studentId: student.id,
      leaveType,
      reason,
      destination,
      departureAt,
      returnAt,
      parentStatus: "PENDING",
      wardenStatus: "PENDING",
      status: "PENDING_PARENT",
    },
  });

  return NextResponse.json({ leave }, { status: 201 });
}
