import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";
import { ok } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ token: z.string().min(1).max(255) }).strict();

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const { token } = bodySchema.parse(await request.json());
    const invitation = await prisma.teamInvitation.findUnique({ where: { token } });
    if (!invitation || invitation.acceptedAt || invitation.expiresAt <= new Date()) throw new AppError("NOT_FOUND", "Undangan tidak ditemukan atau sudah kedaluwarsa", 404);
    if (!user.email || user.email.toLowerCase() !== invitation.email.toLowerCase()) throw new AppError("FORBIDDEN", "Email akun tidak sesuai dengan undangan", 403);
    await prisma.$transaction(async (tx) => {
      await tx.teamMember.upsert({ where: { teamId_userId: { teamId: invitation.teamId, userId: user.id } }, create: { teamId: invitation.teamId, userId: user.id, role: invitation.role }, update: { role: invitation.role } });
      await tx.teamInvitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });
    });
    return ok({ teamId: invitation.teamId, role: invitation.role });
  } catch (error) { return handleApiError(error); }
}
