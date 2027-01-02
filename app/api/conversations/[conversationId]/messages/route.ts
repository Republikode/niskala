import { requireAuth } from "@/lib/auth";
import { created, ok } from "@/lib/api-response";
import {
  messageSelect,
  requireConversationMembership,
} from "@/lib/chat-access";
import { handleApiError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { triggerMessageCreated } from "@/lib/pusher";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import {
  chatPaginationQuerySchema,
  conversationIdParamsSchema,
  createMessageSchema,
} from "@/lib/validation/chat";

export async function GET(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { conversationId } = conversationIdParamsSchema.parse(
      await context.params
    );
    const query = chatPaginationQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams)
    );

    await requireConversationMembership(conversationId, user.id);

    const where = { conversationId };
    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: messageSelect,
      }),
      prisma.message.count({ where }),
    ]);

    return ok(messages, 200, {
      page: query.page,
      limit: query.limit,
      total,
      hasMore: query.page * query.limit < total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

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

    const { conversation } = await requireConversationMembership(
      conversationId,
      user.id
    );

    const body = await parseJsonBody(request, createMessageSchema);
    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: user.id,
        type: body.type,
        content: body.content,
      },
      select: messageSelect,
    });

    try {
      await triggerMessageCreated(conversationId, message);
    } catch (error) {
      console.warn(
        "[pusher] Event pesan dilewati setelah pesan tersimpan.",
        error instanceof Error ? error.message : "unknown error"
      );
    }

    try {
      const senderName = user.name?.trim() || user.username || "Pengguna";
      await Promise.allSettled(
        conversation.members
          .filter((member) => member.userId !== user.id)
          .map((member) =>
            createNotification({
              userId: member.userId,
              type: "NEW_MESSAGE",
              title: "Pesan baru",
              message: `Pesan baru dari ${senderName}: ${message.content ?? ""}`,
              link: `/conversations/${conversationId}`,
            })
          )
      );
    } catch (error) {
      console.warn(
        "[notifications] Notifikasi pesan baru dilewati.",
        error instanceof Error ? error.message : "unknown error"
      );
    }

    return created(message);
  } catch (error) {
    return handleApiError(error);
  }
}
