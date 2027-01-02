import { requireAuth } from "@/lib/auth";
import { created } from "@/lib/api-response";
import { requireConversationMembership } from "@/lib/chat-access";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import {
  addConversationMemberSchema,
  conversationIdParamsSchema,
} from "@/lib/validation/chat";

export async function POST(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { conversationId } = conversationIdParamsSchema.parse(
      await context.params
    );
    assertNoQuery(request);
    const { conversation, membership } = await requireConversationMembership(
      conversationId,
      user.id
    );

    if (conversation.type !== "GROUP") {
      throw new AppError(
        "BAD_REQUEST",
        "Anggota hanya dapat ditambahkan ke percakapan grup",
        400
      );
    }

    if (membership.role !== "ADMIN") {
      throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
    }

    const body = await parseJsonBody(request, addConversationMemberSchema);

    if (conversation.members.some((member) => member.userId === body.userId)) {
      throw new AppError(
        "CONFLICT",
        "Pengguna sudah menjadi anggota percakapan",
        409
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: body.userId },
      select: { id: true },
    });

    if (!target) {
      throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan", 404);
    }

    const member = await prisma.conversationMember.create({
      data: {
        conversationId,
        userId: body.userId,
        role: "MEMBER",
      },
      select: { userId: true, role: true },
    });

    return created(member);
  } catch (error) {
    return handleApiError(error);
  }
}
