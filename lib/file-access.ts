// lib/file-access.ts
import type { Prisma } from "@/app/generated/prisma/client";
import { requireMembership } from "./auth";
import { AppError } from "./errors";
import { prisma } from "./prisma";

/** Metadata aman untuk respons API; storagePath tidak pernah diekspos. */
export const fileSelect = {
  id: true,
  name: true,
  originalName: true,
  mimeType: true,
  size: true,
  visibility: true,
  ownerId: true,
  projectId: true,
  folderId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.FileSelect;

/** Select internal untuk download/delete; jangan dikembalikan langsung. */
export const fileAccessSelect = {
  ...fileSelect,
  storagePath: true,
} satisfies Prisma.FileSelect;

export type FileMetadata = Prisma.FileGetPayload<{
  select: typeof fileSelect;
}>;

export type FileForAccess = Prisma.FileGetPayload<{
  select: typeof fileAccessSelect;
}>;

export async function requireActiveProjectAccess(
  userId: string,
  projectId: string
) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
    select: { id: true },
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
  }

  return requireMembership(userId, "project", project.id);
}

export async function findFileForAccess(
  fileId: string
): Promise<FileForAccess> {
  const file = await prisma.file.findUnique({
    where: { id: fileId },
    select: fileAccessSelect,
  });

  if (!file) {
    throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
  }

  return file;
}

/** Pemilik atau anggota proyek aktif untuk file ber-visibility PROJECT. */
export async function authorizeFileView(
  userId: string,
  file: FileForAccess
): Promise<void> {
  if (file.ownerId === userId) {
    return;
  }

  if (file.visibility !== "PROJECT" || !file.projectId) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  await requireActiveProjectAccess(userId, file.projectId);
}

/** Pemilik atau OWNER/ADMIN proyek untuk file ber-visibility PROJECT. */
export async function authorizeFileDelete(
  userId: string,
  file: FileForAccess
): Promise<void> {
  if (file.ownerId === userId) {
    return;
  }

  if (file.visibility !== "PROJECT" || !file.projectId) {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }

  const membership = await requireActiveProjectAccess(userId, file.projectId);

  if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
    throw new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403);
  }
}

/** Filter Prisma untuk daftar file yang boleh dilihat user. */
export function buildFileAccessWhere(userId: string): Prisma.FileWhereInput {
  return {
    OR: [
      { ownerId: userId },
      {
        visibility: "PROJECT",
        projectId: { not: null },
        project: {
          deletedAt: null,
          members: { some: { userId } },
        },
      },
    ],
  };
}
