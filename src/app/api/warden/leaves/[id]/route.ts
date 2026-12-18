import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["WARDEN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const action = String(body.action || "").toUpperCase();
  const remarks = typeof body.remarks === "string" ? body.remarks.trim() : null;

  if (action !== "APPROVE" && action !== "REJECT") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const existing = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
  }

  if (action === "APPROVE" && existing.parentStatus !== "APPROVED") {
    return NextResponse.json(
      { error: "Parent approval is required before Warden approval." },
      { status: 400 }
    );
  }

  const gatePassCode =
    action === "APPROVE"
      ? existing.gatePassCode || `GP-2026-${Math.floor(1000 + Math.random() * 9000)}`
      : null;

  const updated = await prisma.leaveRequest.update({
    where: { id },
    data: {
      wardenStatus: action === "APPROVE" ? "APPROVED" : "REJECTED",
      wardenRemarks: remarks,
      wardenActionAt: new Date(),
      status: action === "APPROVE" ? "APPROVED" : "REJECTED",
      gatePassCode,
    },
  });

  return NextResponse.json({ leave: updated });
}
