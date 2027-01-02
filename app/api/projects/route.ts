import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { created, ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(150).optional(),
}).strict();
const bodySchema = z.object({
  name: z.string().trim().min(1).max(150),
  slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(10000).optional(),
}).strict();

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const where = {
      deletedAt: null,
      members: { some: { userId: user.id } },
      ...(query.search ? { name: { contains: query.search } } : {}),
    };
    const [projects, total] = await Promise.all([
      prisma.project.findMany({ where, orderBy: { name: "asc" }, skip: (query.page - 1) * query.limit, take: query.limit,
        select: { id: true, name: true, slug: true, description: true, createdById: true, createdAt: true, updatedAt: true } }),
      prisma.project.count({ where }),
    ]);
    return ok(projects, 200, { page: query.page, limit: query.limit, total, hasMore: query.page * query.limit < total });
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = bodySchema.parse(await request.json());
    const project = await prisma.project.create({
      data: { ...body, createdById: user.id, members: { create: { userId: user.id, role: "OWNER" } } },
      select: { id: true, name: true, slug: true, description: true, createdById: true, createdAt: true, updatedAt: true },
    });
    return created(project);
  } catch (error) { return handleApiError(error); }
}
