import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }).strict();

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const where = { members: { some: { userId: user.id } } };
    const [teams, total] = await Promise.all([
      prisma.team.findMany({ where, select: { id: true, name: true, slug: true }, orderBy: { name: "asc" }, skip: (query.page - 1) * query.limit, take: query.limit }),
      prisma.team.count({ where }),
    ]);
    return ok(teams, 200, { ...query, total, hasMore: query.page * query.limit < total });
  } catch (error) { return handleApiError(error); }
}
