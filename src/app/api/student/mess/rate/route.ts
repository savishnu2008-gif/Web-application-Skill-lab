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
  const rating = Number(body.rating);
  const comment = typeof body.comment === "string" ? body.comment.trim() : null;

  if (!["BREAKFAST", "LUNCH", "SNACKS", "DINNER"].includes(mealType)) {
    return NextResponse.json({ error: "Invalid meal type" }, { status: 400 });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
  }

  const saved = await prisma.messRating.upsert({
    where: {
      studentId_date_mealType: {
        studentId: student.id,
        date,
        mealType,
      },
    },
    update: { rating, comment },
    create: {
      studentId: student.id,
      date,
      mealType,
      rating,
      comment,
    },
  });

  return NextResponse.json({ rating: saved });
}
