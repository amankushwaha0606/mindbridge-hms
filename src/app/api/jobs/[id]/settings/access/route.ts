import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";

export async function POST(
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

    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findFirst({
      where: {
        email,
        organizationId: user.organizationId,
      },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found in your organization" },
        { status: 404 }
      );
    }

    const existingAccess = await prisma.jobAccess.findUnique({
      where: {
        userId_jobId: {
          userId: targetUser.id,
          jobId: id,
        },
      },
    });

    if (existingAccess) {
      return NextResponse.json(
        { error: "User already has access to this job" },
        { status: 409 }
      );
    }

    const newAccess = await prisma.jobAccess.create({
      data: {
        userId: targetUser.id,
        jobId: id,
        grantedBy: user.id,
      },
    });

    return NextResponse.json({ access: newAccess }, { status: 201 });
  } catch (error) {
    console.error("Error granting access:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const targetAccess = await prisma.jobAccess.findUnique({
      where: {
        userId_jobId: {
          userId,
          jobId: id,
        },
      },
    });

    if (!targetAccess) {
      return NextResponse.json(
        { error: "Access record not found" },
        { status: 404 }
      );
    }

    await prisma.jobAccess.delete({
      where: { id: targetAccess.id },
    });

    return NextResponse.json({ message: "Access removed" });
  } catch (error) {
    console.error("Error removing access:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
