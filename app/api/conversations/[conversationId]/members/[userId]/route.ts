import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { requireConversationMembership } from "@/lib/chat-access";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { assertNoQuery } from "@/lib/request-validation";
import { conversationMemberParamsSchema } from "@/lib/validation/chat";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ conversationId: string; userId: string }> }
) {
  try {
    const actor = await requireAuth(request);
    const { conversationId, userId } = conversationMemberParamsSchema.parse(
      await context.params
    );
    assertNoQuery(request);

    const { conversation, membership } = await requireConversationMembership(
      conversationId,
      actor.id
    );

    if (conversation.type !== "GROUP") {
      throw new AppError(
        "BAD_REQUEST",
        "Anggota hanya dapat dihapus dari percakapan grup",
        400
      );
    }

    if (userId !== actor.id && membership.role !== "ADMIN") {
      throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
    }

    const target = conversation.members.find(
      (member) => member.userId === userId
    );

    if (!target) {
      throw new AppError("NOT_FOUND", "Anggota tidak ditemukan", 404);
    }

    if (target.role === "ADMIN") {
      const adminCount = conversation.members.filter(
        (member) => member.role === "ADMIN"
      ).length;

      if (adminCount <= 1) {
        throw new AppError(
          "BAD_REQUEST",
          "Admin terakhir tidak dapat dihapus",
          400
        );
      }
    }

    await prisma.conversationMember.delete({
      where: {
        conversationId_userId: { conversationId, userId },
      },
    });

    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
