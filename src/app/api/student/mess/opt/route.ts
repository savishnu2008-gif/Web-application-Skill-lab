import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTodayDateString } from "@/lib/types";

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
  const date = typeof body.date === "string" && body.date ? body.date : getTodayDateString();
  const mealType = String(body.mealType || "");
  const optedIn = Boolean(body.optedIn);

  if (!["BREAKFAST", "LUNCH", "SNACKS", "DINNER"].includes(mealType)) {
    return NextResponse.json({ error: "Invalid meal type" }, { status: 400 });
  }

  const record = await prisma.messOptOut.upsert({
    where: {
      studentId_date_mealType: {
        studentId: student.id,
        date,
        mealType,
      },
    },
    update: { optedIn },
    create: {
      studentId: student.id,
      date,
      mealType,
      optedIn,
    },
  });

  return NextResponse.json({ optOut: record });
}
