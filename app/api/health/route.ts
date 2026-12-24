// app/api/health/route.ts
import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}