import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const jobAccess = await prisma.jobAccess.findUnique({
      where: {
        userId_jobId: {
          userId: user.id,
          jobId: id,
        },
      },
    });

    if (!jobAccess) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const accessRecords = await prisma.jobAccess.findMany({
      where: { jobId: id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    const grantedByIds = accessRecords
      .map((r) => r.grantedBy)
      .filter((id): id is string => id !== null);

    const grantors = await prisma.user.findMany({
      where: { id: { in: grantedByIds } },
      select: { id: true, fullName: true },
    });

    const grantorMap = new Map(grantors.map((g) => [g.id, g.fullName]));

    const members = accessRecords.map((record) => ({
      id: record.id,
      user: record.user,
      grantedBy: record.grantedBy
        ? grantorMap.get(record.grantedBy) || null
        : null,
      createdAt: record.createdAt,
    }));

    return NextResponse.json({ members });
  } catch (error) {
    console.error("Error fetching job settings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
