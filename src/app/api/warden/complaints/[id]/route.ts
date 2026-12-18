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
  const status = body.status ? String(body.status) : undefined;
  const assignedStaff =
    typeof body.assignedStaff === "string" ? body.assignedStaff.trim() : undefined;
  const wardenNotes =
    typeof body.wardenNotes === "string" ? body.wardenNotes.trim() : undefined;

  if (status && !["OPEN", "IN_PROGRESS", "RESOLVED"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await prisma.complaint.update({
    where: { id },
    data: {
      ...(status ? { status } : {}),
      ...(assignedStaff !== undefined ? { assignedStaff: assignedStaff || null } : {}),
      ...(wardenNotes !== undefined ? { wardenNotes: wardenNotes || null } : {}),
    },
  });

  return NextResponse.json({ complaint: updated });
}
