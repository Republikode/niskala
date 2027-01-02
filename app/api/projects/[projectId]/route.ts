import { z } from "zod";
import { requireAuth, requireMembership } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";

const paramsSchema = z.object({
  projectId: z.string().min(1).max(191),
}).strict();

const bodySchema = z
  .object({
    name: z.string().trim().min(1).max(150).optional(),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    description: z.string().max(10000).nullable().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, "Minimal satu field harus diisi");

const projectSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function requireActiveProjectExists(projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
    select: { id: true },
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
  }

  return project;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    assertNoQuery(request);
    await requireActiveProjectExists(projectId);
    await requireMembership(user.id, "project", projectId);
    const project = await prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: projectSelect,
    });
    if (!project) {
      throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
    }
    return ok(project);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    assertNoQuery(request);
    await requireActiveProjectExists(projectId);
    await requireMembership(user.id, "project", projectId, [
      "OWNER",
      "ADMIN",
    ]);
    const body = await parseJsonBody(request, bodySchema);
    const project = await prisma.project.update({
      where: { id: projectId },
      data: body,
      select: projectSelect,
    });
    return ok(project);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    assertNoQuery(request);
    await requireActiveProjectExists(projectId);
    await requireMembership(user.id, "project", projectId, ["OWNER"]);
    const result = await prisma.project.updateMany({
      where: { id: projectId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (!result.count) {
      throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
    }
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
