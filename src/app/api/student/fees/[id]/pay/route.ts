import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["STUDENT"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const student = await prisma.studentProfile.findUnique({
    where: { userId: auth.user.userId },
  });
  if (!student) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const fee = await prisma.feeRecord.findUnique({ where: { id } });
  if (!fee || fee.studentId !== student.id) {
    return NextResponse.json({ error: "Fee record not found" }, { status: 404 });
  }

  if (fee.status === "PAID") {
    return NextResponse.json({ error: "Fee already paid" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const paymentMethod = ["UPI", "CARD", "NETBANKING"].includes(body.paymentMethod)
    ? body.paymentMethod
    : "UPI";

  const code = Math.floor(100000 + Math.random() * 900000);
  const updated = await prisma.feeRecord.update({
    where: { id: fee.id },
    data: {
      status: "PAID",
      paidAt: new Date(),
      paymentMethod,
      transactionId: `TXN-SB-${code}`,
      receiptNumber: `RCP-2026-${code}`,
    },
  });

  return NextResponse.json({ fee: updated });
}
