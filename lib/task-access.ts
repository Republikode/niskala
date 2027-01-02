// lib/task-access.ts
import type { Prisma } from "@/app/generated/prisma/client";
import { AppError } from "./errors";
import { prisma } from "./prisma";

export const taskSelect = {
  id: true,
  projectId: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  position: true,
  createdById: true,
  assigneeId: true,
  dueDate: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskSelect;

export const taskCommentSelect = {
  id: true,
  taskId: true,
  userId: true,
  content: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskCommentSelect;

export async function requireActiveProject(projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
    select: { id: true },
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
  }

  return project;
}

export async function assertAssigneeIsProjectMember(
  projectId: string,
  assigneeId: string | null | undefined
) {
  if (!assigneeId) return;

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: assigneeId } },
    select: { id: true },
  });

  if (!membership) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Data yang dikirim tidak valid",
      422,
      { issues: { assigneeId: ["Assignee harus anggota proyek yang sama"] } }
    );
  }
}
