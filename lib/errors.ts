// lib/errors.ts
import { ZodError } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { fail } from "./api-response";

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(code: string, message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

function isNextPrerenderInterruption(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_PRERENDER_INTERRUPTED")
  );
}

export function handleApiError(error: unknown) {
  // Next.js internal control-flow signal must not be swallowed into a JSON error response.
  if (isNextPrerenderInterruption(error)) {
    throw error;
  }

  if (error instanceof AppError) {
    return fail(error.code, error.message, error.statusCode, error.details);
  }

  if (error instanceof ZodError) {
    return fail("VALIDATION_ERROR", "Data yang dikirim tidak valid", 422, {
      issues: error.flatten().fieldErrors,
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return fail("CONFLICT", "Data sudah ada (melanggar aturan unik)", 409, {
          target: error.meta?.target,
        });
      case "P2025":
        return fail("NOT_FOUND", "Data tidak ditemukan", 404);
      case "P2003":
        return fail("INVALID_REFERENCE", "Relasi data tidak valid", 400);
      default:
        console.error("Prisma Error:", error.code, error.message);
        return fail("DATABASE_ERROR", "Terjadi kesalahan pada database", 500);
    }
  }

  console.error("Unhandled API Error:", error);
  return fail("INTERNAL_SERVER_ERROR", "Terjadi kesalahan pada server", 500);
}