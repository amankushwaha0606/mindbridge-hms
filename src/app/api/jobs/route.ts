import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth-helpers";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const jobAccessRecords = await prisma.jobAccess.findMany({
      where: { userId: user.id },
      include: {
        job: true,
      },
    });

    const jobs = jobAccessRecords.map((access) => ({
      ...access.job,
      access: {
        id: access.id,
        grantedBy: access.grantedBy,
        createdAt: access.createdAt,
      },
    }));

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Only admins can create jobs" }, { status: 403 });
    }

    const body = await request.json();
    const { title, department, emails } = body;

    if (!title || !department) {
      return NextResponse.json(
        { error: "Title and department are required" },
        { status: 400 }
      );
    }

    const job = await prisma.job.create({
      data: {
        title,
        department,
        organizationId: user.organizationId,
      },
    });

    await prisma.jobAccess.create({
      data: {
        userId: user.id,
        jobId: job.id,
        grantedBy: user.id,
      },
    });

    if (emails && Array.isArray(emails)) {
      for (const email of emails) {
        const existingUser = await prisma.user.findFirst({
          where: {
            email,
            organizationId: user.organizationId,
          },
        });

        if (existingUser) {
          // Skip if user already has access (e.g., the creator invited themselves)
          const alreadyHasAccess = await prisma.jobAccess.findUnique({
            where: { userId_jobId: { userId: existingUser.id, jobId: job.id } },
          });
          if (!alreadyHasAccess) {
            await prisma.jobAccess.create({
              data: {
                userId: existingUser.id,
                jobId: job.id,
                grantedBy: user.id,
              },
            });
          }
        } else {
          const token = uuidv4();
          const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

          await prisma.invitation.create({
            data: {
              email,
              token,
              jobId: job.id,
              organizationId: user.organizationId,
              invitedBy: user.id,
              expiresAt,
            },
          });

          console.log(
            `\n📧 Invitation link for ${email}: http://localhost:3000/invite/${token}\n`
          );
        }
      }
    }

    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    console.error("Error creating job:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
