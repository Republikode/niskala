import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { conversationDetailSelect } from "@/lib/chat-access";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { assertNoQuery } from "@/lib/request-validation";
import { conversationIdParamsSchema } from "@/lib/validation/chat";

export async function GET(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { conversationId } = conversationIdParamsSchema.parse(
      await context.params
    );
    assertNoQuery(request);

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: conversationDetailSelect,
    });

    if (!conversation) {
      throw new AppError("NOT_FOUND", "Percakapan tidak ditemukan", 404);
    }

    if (!conversation.members.some((member) => member.userId === user.id)) {
      throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
    }

    return ok(conversation);
  } catch (error) {
    return handleApiError(error);
  }
}
