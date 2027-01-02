import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications";
import { ok } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";

const bodySchema = z
  .object({ token: z.string().trim().min(1).max(255) })
  .strict();

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    assertNoQuery(request);
    const { token } = await parseJsonBody(request, bodySchema);
    const invitation = await prisma.teamInvitation.findUnique({
      where: { token },
    });
    if (
      !invitation ||
      invitation.acceptedAt ||
      invitation.expiresAt <= new Date()
    ) {
      throw new AppError(
        "NOT_FOUND",
        "Undangan tidak ditemukan atau sudah kedaluwarsa",
        404
      );
    }
    if (
      !user.email ||
      user.email.toLowerCase() !== invitation.email.toLowerCase()
    ) {
      throw new AppError(
        "FORBIDDEN",
        "Email akun tidak sesuai dengan undangan",
        403
      );
    }
    await prisma.$transaction(async (tx) => {
      await tx.teamMember.upsert({
        where: {
          teamId_userId: { teamId: invitation.teamId, userId: user.id },
        },
        create: {
          teamId: invitation.teamId,
          userId: user.id,
          role: invitation.role,
        },
        update: { role: invitation.role },
      });
      await tx.teamInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });
    });
    try {
      if (invitation.invitedById !== user.id) {
        const memberName =
          user.name?.trim() || user.username || user.email || "Anggota baru";
        await createNotification({
          userId: invitation.invitedById,
          type: "TEAM_INVITATION",
          title: "Undangan tim diterima",
          message: `${memberName} bergabung ke tim`,
          link: `/teams/${invitation.teamId}`,
        });
      }
    } catch (error) {
      console.warn(
        "[notifications] Notifikasi anggota tim baru dilewati.",
        error instanceof Error ? error.message : "unknown error"
      );
    }
    return ok({ teamId: invitation.teamId, role: invitation.role });
  } catch (error) {
    return handleApiError(error);
  }
}
