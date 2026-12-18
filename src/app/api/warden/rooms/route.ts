import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const auth = await requireRole(["WARDEN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await request.json();
  const blockId = String(body.blockId || "");
  const roomNumber = String(body.roomNumber || "").trim().toUpperCase();
  const floor = Number(body.floor || 1);
  const capacity = Number(body.capacity || 2);
  const roomType =
    capacity === 1 ? "Single" : capacity === 3 ? "Triple" : "Double";

  if (!blockId || !roomNumber || capacity < 1 || capacity > 4) {
    return NextResponse.json(
      { error: "Valid block, room number, and capacity (1-4) are required." },
      { status: 400 }
    );
  }

  const existing = await prisma.room.findUnique({
    where: { blockId_roomNumber: { blockId, roomNumber } },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Room ${roomNumber} already exists in this block.` },
      { status: 409 }
    );
  }

  const room = await prisma.$transaction(async (tx) => {
    const createdRoom = await tx.room.create({
      data: {
        blockId,
        roomNumber,
        floor,
        capacity,
        roomType,
        status: "ACTIVE",
      },
    });
    for (let i = 1; i <= capacity; i++) {
      await tx.bed.create({
        data: {
          roomId: createdRoom.id,
          bedNumber: `B${i}`,
          isOccupied: false,
        },
      });
    }
    return createdRoom;
  });

  return NextResponse.json({ room }, { status: 201 });
}
