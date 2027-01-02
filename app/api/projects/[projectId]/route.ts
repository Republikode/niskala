import { z } from "zod";
import { requireAuth, requireMembership } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

const paramsSchema = z.object({ projectId: z.string().min(1).max(191) }).strict();
const bodySchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().max(10000).nullable().optional(),
}).strict().refine((body) => Object.keys(body).length > 0, "Minimal satu field harus diisi");

export async function GET(request: Request, context: { params: Promise<{ projectId: string }> }) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    await requireMembership(user.id, "project", projectId);
    const project = await prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { id: true, name: true, slug: true, description: true, createdById: true, createdAt: true, updatedAt: true },
    });
    if (!project) throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
    return ok(project);
  } catch (error) { return handleApiError(error); }
}

export async function PATCH(request: Request, context: { params: Promise<{ projectId: string }> }) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    await requireMembership(user.id, "project", projectId, ["OWNER", "ADMIN"]);
    const body = bodySchema.parse(await request.json());
    const existing = await prisma.project.findFirst({ where: { id: projectId, deletedAt: null }, select: { id: true } });
    if (!existing) throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
    const project = await prisma.project.update({ where: { id: projectId }, data: body,
      select: { id: true, name: true, slug: true, description: true, createdById: true, createdAt: true, updatedAt: true } });
    return ok(project);
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(request: Request, context: { params: Promise<{ projectId: string }> }) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    await requireMembership(user.id, "project", projectId, ["OWNER"]);
    const result = await prisma.project.updateMany({ where: { id: projectId, deletedAt: null }, data: { deletedAt: new Date() } });
    if (!result.count) throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
    return ok({ deleted: true });
  } catch (error) { return handleApiError(error); }
}
