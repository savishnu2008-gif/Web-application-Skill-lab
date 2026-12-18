import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["PARENT"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const action = String(body.action || "").toUpperCase();
  const remarks = typeof body.remarks === "string" ? body.remarks.trim() : null;

  if (action !== "APPROVE" && action !== "REJECT") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const leave = await prisma.leaveRequest.findUnique({
    where: { id },
    include: { student: true },
  });

  if (!leave || leave.student.parentId !== auth.user.userId) {
    return NextResponse.json(
      { error: "Leave request not found for your ward" },
      { status: 404 }
    );
  }

  if (leave.status !== "PENDING_PARENT") {
    return NextResponse.json(
      { error: "This leave request has already been processed by parent." },
      { status: 400 }
    );
  }

  const updated = await prisma.leaveRequest.update({
    where: { id },
    data: {
      parentStatus: action === "APPROVE" ? "APPROVED" : "REJECTED",
      parentRemarks: remarks,
      parentActionAt: new Date(),
      status: action === "APPROVE" ? "PENDING_WARDEN" : "REJECTED",
    },
  });

  return NextResponse.json({ leave: updated });
}
