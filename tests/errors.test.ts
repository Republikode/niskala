import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { ok } from "@/lib/api-response";
import { AppError, handleApiError } from "@/lib/errors";

async function readBody(response: Response) {
  return (await response.json()) as {
    success: boolean;
    data?: unknown;
    error?: { code: string; message: string; details?: unknown };
  };
}

describe("error handling & response envelope", () => {
  it("memetakan AppError ke envelope error dengan status yang tepat", async () => {
    const response = handleApiError(
      new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403, {
        scope: "project",
      })
    );

    expect(response.status).toBe(403);
    await expect(readBody(response)).resolves.toEqual({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Anda tidak memiliki akses",
        details: { scope: "project" },
      },
    });
  });

  it("memetakan ZodError ke 422 VALIDATION_ERROR dengan detail field", async () => {
    const parsed = z
      .object({ name: z.string().min(1) })
      .safeParse({ name: "" });

    expect(parsed.success).toBe(false);
    const response = handleApiError(parsed.error);
    const body = await readBody(response);

    expect(response.status).toBe(422);
    expect(body).toMatchObject({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        details: { issues: { name: expect.any(Array) } },
      },
    });
  });

  it("memetakan Prisma P2002/P2025/P2003 ke status yang sesuai", async () => {
    const conflict = handleApiError(
      new Prisma.PrismaClientKnownRequestError("Unique constraint", {
        code: "P2002",
        clientVersion: "7.10.1",
        meta: { target: ["email"] },
      })
    );
    expect(conflict.status).toBe(409);
    await expect(readBody(conflict)).resolves.toMatchObject({
      success: false,
      error: { code: "CONFLICT" },
    });

    const notFound = handleApiError(
      new Prisma.PrismaClientKnownRequestError("Record not found", {
        code: "P2025",
        clientVersion: "7.10.1",
      })
    );
    expect(notFound.status).toBe(404);

    const invalidReference = handleApiError(
      new Prisma.PrismaClientKnownRequestError("FK constraint", {
        code: "P2003",
        clientVersion: "7.10.1",
      })
    );
    expect(invalidReference.status).toBe(400);
  });

  it("tidak membocorkan pesan/stack error internal ke client", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const internalError = new Error("password=rahasia-database-stack");
    const response = handleApiError(internalError);
    const rawBody = await response.text();

    expect(response.status).toBe(500);
    expect(rawBody).not.toContain("rahasia-database-stack");
    expect(rawBody).not.toContain("stack");
    expect(JSON.parse(rawBody)).toEqual({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server",
      },
    });
    expect(errorSpy).toHaveBeenCalledWith("Unhandled API Error:", internalError);
    errorSpy.mockRestore();
  });

  it("meneruskan sinyal internal prerender Next.js agar tidak ditelan sebagai 500", () => {
    const interruption = Object.assign(new Error("prerender"), {
      digest: "NEXT_PRERENDER_INTERRUPTED",
    });

    expect(() => handleApiError(interruption)).toThrow(interruption);
  });

  it("menyokong BigInt diserialisasi menjadi number pada response sukses", async () => {
    const response = ok({ size: BigInt(1024) });
    await expect(readBody(response)).resolves.toEqual({
      success: true,
      data: { size: 1024 },
    });
  });
});
