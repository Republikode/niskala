import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireAuth, requireMembership } from "@/lib/auth";
import { created } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";

const paramsSchema = z.object({ teamId: z.string().min(1) }).strict();
const bodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(255),
    role: z.enum(["OWNER", "ADMIN", "MEMBER"]),
  })
  .strict();

export async function POST(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  try {
    const actor = await requireAuth(request);
    const { teamId } = paramsSchema.parse(await context.params);
    assertNoQuery(request);
    const membership = await requireMembership(actor.id, "team", teamId, [
      "OWNER",
      "ADMIN",
    ]);
    const { email, role } = await parseJsonBody(request, bodySchema);
    if (role === "OWNER" && membership.role !== "OWNER") {
      throw new AppError(
        "FORBIDDEN",
        "Hanya OWNER yang dapat mengundang OWNER",
        403
      );
    }
    const existing = await prisma.teamMember.findFirst({
      where: { teamId, user: { email: { equals: email } } },
    });
    if (existing) {
      throw new AppError("CONFLICT", "Pengguna sudah menjadi anggota tim", 409);
    }
    const invitation = await prisma.teamInvitation.create({
      data: {
        teamId,
        email,
        role,
        token: randomBytes(32).toString("hex"),
        invitedById: actor.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      select: {
        id: true,
        email: true,
        role: true,
        token: true,
        expiresAt: true,
      },
    });
    try {
      const [invitee, team] = await Promise.all([
        prisma.user.findFirst({
          where: { email: { equals: email } },
          select: { id: true },
        }),
        prisma.team.findUnique({
          where: { id: teamId },
          select: { name: true },
        }),
      ]);
      if (invitee && invitee.id !== actor.id) {
        await createNotification({
          userId: invitee.id,
          type: "TEAM_INVITATION",
          title: "Undangan tim",
          message: `Anda diundang bergabung ke tim "${team?.name ?? teamId}"`,
          link: `/teams/${teamId}`,
        });
      }
    } catch (error) {
      console.warn(
        "[notifications] Notifikasi undangan tim dilewati.",
        error instanceof Error ? error.message : "unknown error"
      );
    }
    return created(invitation);
  } catch (error) {
    return handleApiError(error);
  }
}
