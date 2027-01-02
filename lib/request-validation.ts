// lib/request-validation.ts
import type { z } from "zod";
import { AppError } from "./errors";

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<T> {
  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase();

  if (mediaType !== "application/json") {
    throw new AppError(
      "BAD_REQUEST",
      "Content-Type harus application/json",
      400
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new AppError("BAD_REQUEST", "Body JSON tidak valid", 400);
  }

  return schema.parse(body);
}

export function assertNoQuery(request: Request): void {
  const { searchParams } = new URL(request.url);

  if ([...searchParams.keys()].length > 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Data yang dikirim tidak valid",
      422,
      {
        issues: {
          query: ["Parameter query tidak didukung"],
        },
      }
    );
  }
}
