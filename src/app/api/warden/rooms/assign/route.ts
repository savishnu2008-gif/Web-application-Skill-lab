import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const auth = await requireRole(["WARDEN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await request.json();
  const studentId = String(body.studentId || "");
  const targetBedId = body.bedId ? String(body.bedId) : null;

  if (!studentId) {
    return NextResponse.json({ error: "studentId is required" }, { status: 400 });
  }

  const student = await prisma.studentProfile.findUnique({
    where: { id: studentId },
  });
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  if (targetBedId) {
    const targetBed = await prisma.bed.findUnique({
      where: { id: targetBedId },
      include: { student: true },
    });
    if (!targetBed) {
      return NextResponse.json({ error: "Target bed not found" }, { status: 404 });
    }
    if (targetBed.student && targetBed.student.id !== student.id) {
      return NextResponse.json(
        { error: "Selected bed is already occupied by another student." },
        { status: 409 }
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    if (student.bedId) {
      await tx.bed.update({
        where: { id: student.bedId },
        data: { isOccupied: false },
      });
    }

    await tx.studentProfile.update({
      where: { id: student.id },
      data: { bedId: targetBedId },
    });

    if (targetBedId) {
      await tx.bed.update({
        where: { id: targetBedId },
        data: { isOccupied: true },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
