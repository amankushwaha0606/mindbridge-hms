import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; candidateId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, candidateId } = await params;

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

    const candidate = await prisma.candidate.findFirst({
      where: {
        id: candidateId,
        jobId: id,
      },
    });

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    return NextResponse.json({ candidate });
  } catch (error) {
    console.error("Error fetching candidate:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; candidateId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, candidateId } = await params;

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

    const candidate = await prisma.candidate.findFirst({
      where: {
        id: candidateId,
        jobId: id,
      },
    });

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const body = await request.json();
    const { stage, phone, location, linkedin, resumeUrl } = body;

    const updateData: Record<string, string> = {};

    // Handle stage change
    if (stage) {
      const previousStage = candidate.stage;
      updateData.stage = stage;

      // Update first, then log activity
      const updatedCandidate = await prisma.candidate.update({
        where: { id: candidateId },
        data: updateData,
      });

      await prisma.activity.create({
        data: {
          type: "stage_change",
          description: `Moved candidate from ${previousStage} to ${stage}`,
          candidateId: candidateId,
          performedBy: user.id,
        },
      });

      return NextResponse.json({ candidate: updatedCandidate });
    }

    // Handle profile updates
    const profileData: Record<string, string | null> = {};
    if (phone !== undefined) profileData.phone = phone || null;
    if (location !== undefined) profileData.location = location || null;
    if (linkedin !== undefined) profileData.linkedin = linkedin || null;
    if (resumeUrl !== undefined) profileData.resumeUrl = resumeUrl || null;

    if (Object.keys(profileData).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const updatedCandidate = await prisma.candidate.update({
      where: { id: candidateId },
      data: profileData,
    });

    return NextResponse.json({ candidate: updatedCandidate });
  } catch (error) {
    console.error("Error updating candidate:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
