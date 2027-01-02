import { z } from "zod";
import { requireAuth, requireMembership } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

const paramsSchema = z.object({
  projectId: z.string().min(1).max(191),
}).strict();

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { projectId } = paramsSchema.parse(await context.params);
    const query = querySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams)
    );
    const project = await prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { id: true },
    });
    if (!project) {
      throw new AppError("NOT_FOUND", "Proyek tidak ditemukan", 404);
    }
    await requireMembership(user.id, "project", projectId);
    const where = { projectId };
    const [members, total] = await Promise.all([
      prisma.projectMember.findMany({
        where,
        orderBy: { joinedAt: "asc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          userId: true,
          role: true,
          joinedAt: true,
          user: { select: { name: true, username: true, image: true } },
        },
      }),
      prisma.projectMember.count({ where }),
    ]);
    return ok(
      members.map(({ userId, role, joinedAt, user: profile }) => ({
        userId,
        ...profile,
        role,
        joinedAt,
      })),
      200,
      {
        page: query.page,
        limit: query.limit,
        total,
        hasMore: query.page * query.limit < total,
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
