// lib/notifications.ts
import type { NotificationType, Prisma } from "@/app/generated/prisma/client";
import { prisma } from "./prisma";

export const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  link: true,
  isRead: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

export type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
};

/**
 * Membuat notifikasi secara best-effort. Kegagalan pencatatan notifikasi tidak
 * boleh menggagalkan aksi utama yang sudah berhasil disimpan.
 */
export async function createNotification(input: CreateNotificationInput) {
  const title = input.title.trim().slice(0, 150);
  const message = input.message.trim();

  if (!input.userId || !title || !message) {
    return null;
  }

  try {
    return await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title,
        message,
        link: input.link?.trim().slice(0, 500) || null,
      },
      select: notificationSelect,
    });
  } catch (error) {
    console.warn(
      "[notifications] Gagal membuat notifikasi.",
      error instanceof Error ? error.message : "unknown error"
    );
    return null;
  }
}
