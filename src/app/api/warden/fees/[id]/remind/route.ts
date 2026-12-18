import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["WARDEN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const updated = await prisma.feeRecord.update({
    where: { id },
    data: { reminderSentAt: new Date() },
  });

  return NextResponse.json({ fee: updated });
}
