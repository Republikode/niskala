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

export async function parseFormBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<T> {
  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase();

  if (mediaType !== "application/x-www-form-urlencoded") {
    throw new AppError(
      "BAD_REQUEST",
      "Content-Type harus application/x-www-form-urlencoded",
      400
    );
  }

  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    throw new AppError("BAD_REQUEST", "Body form tidak valid", 400);
  }

  const body: Record<string, string> = {};
  const params = new URLSearchParams(rawBody);

  for (const [key, value] of params.entries()) {
    if (Object.hasOwn(body, key)) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Data yang dikirim tidak valid",
        422,
        { issues: { body: ["Field duplikat tidak didukung"] } }
      );
    }

    body[key] = value;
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
