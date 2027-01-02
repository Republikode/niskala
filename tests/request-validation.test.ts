import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  assertNoQuery,
  parseJsonBody,
} from "@/lib/request-validation";

const bodySchema = z.object({ name: z.string().min(1) }).strict();

describe("parseJsonBody", () => {
  it("mem-parsing body JSON sesuai schema", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ name: "Ayu" }),
    });

    await expect(parseJsonBody(request, bodySchema)).resolves.toEqual({
      name: "Ayu",
    });
  });

  it("menolak Content-Type yang salah", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ name: "Ayu" }),
    });

    await expect(parseJsonBody(request, bodySchema)).rejects.toMatchObject({
      code: "BAD_REQUEST",
      statusCode: 400,
    });
  });

  it("menolak JSON yang rusak", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{rusak",
    });

    await expect(parseJsonBody(request, bodySchema)).rejects.toMatchObject({
      code: "BAD_REQUEST",
      statusCode: 400,
    });
  });

  it("meneruskan error validasi Zod", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "", extra: true }),
    });

    await expect(parseJsonBody(request, bodySchema)).rejects.toBeInstanceOf(
      z.ZodError
    );
  });
});

describe("assertNoQuery", () => {
  it("menerima request tanpa query", () => {
    expect(() =>
      assertNoQuery(new Request("http://localhost/api/me"))
    ).not.toThrow();
  });

  it("menolak query yang tidak didukung", () => {
    expect(() =>
      assertNoQuery(new Request("http://localhost/api/me?role=ADMIN"))
    ).toThrowError(
      expect.objectContaining({
        code: "VALIDATION_ERROR",
        statusCode: 422,
      })
    );
  });
});
