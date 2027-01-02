// lib/chat-access.ts
import type { Prisma } from "@/app/generated/prisma/client";
import { AppError } from "./errors";
import { prisma } from "./prisma";

export type ConversationMemberRole = "ADMIN" | "MEMBER";

export const conversationSelect = {
  id: true,
  type: true,
  name: true,
  image: true,
  description: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ConversationSelect;

export const conversationDetailSelect = {
  ...conversationSelect,
  members: {
    orderBy: { joinedAt: "asc" },
    select: {
      userId: true,
      role: true,
      joinedAt: true,
      lastReadAt: true,
    },
  },
} satisfies Prisma.ConversationSelect;

export const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  type: true,
  content: true,
  editedAt: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MessageSelect;

/**
 * Pastikan percakapan ada (404) dan pengguna adalah anggotanya (403).
 * Bila allowedRoles diisi, role keanggotaan juga harus termasuk allowlist.
 */
export async function requireConversationMembership(
  conversationId: string,
  userId: string,
  allowedRoles?: readonly ConversationMemberRole[]
) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      type: true,
      members: {
        select: { userId: true, role: true },
      },
    },
  });

  if (!conversation) {
    throw new AppError("NOT_FOUND", "Percakapan tidak ditemukan", 404);
  }

  const membership = conversation.members.find(
    (member) => member.userId === userId
  );

  if (!membership) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  if (allowedRoles && !allowedRoles.includes(membership.role)) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  return { conversation, membership };
}
