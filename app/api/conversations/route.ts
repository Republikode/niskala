import type { Prisma } from "@/app/generated/prisma/client";
import { requireAuth } from "@/lib/auth";
import { created, ok } from "@/lib/api-response";
import { conversationSelect } from "@/lib/chat-access";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";
import {
  chatPaginationQuerySchema,
  createConversationSchema,
} from "@/lib/validation/chat";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const query = chatPaginationQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams)
    );

    const where: Prisma.ConversationWhereInput = {
      members: { some: { userId: user.id } },
    };

    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: conversationSelect,
      }),
      prisma.conversation.count({ where }),
    ]);

    return ok(conversations, 200, {
      page: query.page,
      limit: query.limit,
      total,
      hasMore: query.page * query.limit < total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    assertNoQuery(request);
    const body = await parseJsonBody(request, createConversationSchema);

    if (body.type === "DIRECT") {
      const targetId =
        "userId" in body ? body.userId : body.memberIds[0];

      if (targetId === user.id) {
        throw new AppError(
          "BAD_REQUEST",
          "Tidak dapat membuat percakapan dengan diri sendiri",
          400
        );
      }

      const target = await prisma.user.findUnique({
        where: { id: targetId },
        select: { id: true },
      });

      if (!target) {
        throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan", 404);
      }

      const existing = await prisma.conversation.findFirst({
        where: {
          type: "DIRECT",
          AND: [
            { members: { some: { userId: user.id } } },
            { members: { some: { userId: targetId } } },
            {
              members: {
                every: { userId: { in: [user.id, targetId] } },
              },
            },
          ],
        },
        select: conversationSelect,
      });

      if (existing) {
        return ok(existing);
      }

      const conversation = await prisma.conversation.create({
        data: {
          type: "DIRECT",
          createdById: user.id,
          members: {
            create: [{ userId: user.id }, { userId: targetId }],
          },
        },
        select: conversationSelect,
      });

      return created(conversation);
    }

    const memberIds = body.memberIds.filter((id) => id !== user.id);

    if (memberIds.length === 0) {
      throw new AppError(
        "BAD_REQUEST",
        "Grup memerlukan minimal satu anggota lain",
        400
      );
    }

    const users = await prisma.user.findMany({
      where: { id: { in: memberIds } },
      select: { id: true },
    });

    if (users.length !== memberIds.length) {
      throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan", 404);
    }

    const conversation = await prisma.conversation.create({
      data: {
        type: "GROUP",
        name: body.name,
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        createdById: user.id,
        members: {
          create: [
            { userId: user.id, role: "ADMIN" },
            ...memberIds.map((userId) => ({
              userId,
              role: "MEMBER" as const,
            })),
          ],
        },
      },
      select: conversationSelect,
    });

    return created(conversation);
  } catch (error) {
    return handleApiError(error);
  }
}
