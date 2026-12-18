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
  const category = String(body.category || "OTHER");
  const title = String(body.title || "").trim();
  const description = String(body.description || "").trim();
  const priority = String(body.priority || "MEDIUM");

  if (!title || !description) {
    return NextResponse.json(
      { error: "Title and description are required." },
      { status: 400 }
    );
  }

  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const ticketCode = `TKT-${randomDigits}`;

  const complaint = await prisma.complaint.create({
    data: {
      ticketCode,
      studentId: student.id,
      category,
      title,
      description,
      priority,
      status: "OPEN",
    },
  });

  return NextResponse.json({ complaint }, { status: 201 });
}
