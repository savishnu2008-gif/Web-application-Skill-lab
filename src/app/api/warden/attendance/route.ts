import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const auth = await requireRole(["WARDEN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await request.json();
  const date = String(body.date || "");
  const entries = Array.isArray(body.entries)
    ? body.entries
    : [{ studentId: body.studentId, status: body.status }];

  if (!date || entries.length === 0) {
    return NextResponse.json(
      { error: "Date and attendance entries are required" },
      { status: 400 }
    );
  }

  for (const entry of entries) {
    if (
      !entry.studentId ||
      !["PRESENT", "ABSENT", "ON_LEAVE"].includes(entry.status)
    ) {
      return NextResponse.json(
        { error: "Invalid studentId or attendance status" },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction(
    entries.map((entry: { studentId: string; status: string }) =>
      prisma.attendanceRecord.upsert({
        where: {
          studentId_date: {
            studentId: entry.studentId,
            date,
          },
        },
        update: {
          status: entry.status,
          markedById: auth.user.userId,
        },
        create: {
          studentId: entry.studentId,
          date,
          status: entry.status,
          markedById: auth.user.userId,
        },
      })
    )
  );

  return NextResponse.json({ ok: true });
}
