import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRoleHomePath,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { isValidRole, ROLE_META } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const role = typeof body.role === "string" ? body.role.toUpperCase() : "";

    if (!isValidRole(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const demoEmail = ROLE_META[role].demoEmail;
    const user = await prisma.user.findUnique({ where: { email: demoEmail } });

    if (!user || !isValidRole(user.role)) {
      return NextResponse.json(
        { error: "Demo account not found. Please run database seed." },
        { status: 404 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      user: {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      redirectTo: getRoleHomePath(user.role),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Demo login error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
