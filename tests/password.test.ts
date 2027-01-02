import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
  verifyPasswordForMissingUser,
} from "@/lib/password";

describe("password", () => {
  it("membuat hash Argon2id dan memverifikasi password yang benar", async () => {
    const passwordHash = await hashPassword("password-yang-aman-123");

    expect(passwordHash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(passwordHash, "password-yang-aman-123")).toBe(
      true
    );
    expect(await verifyPassword(passwordHash, "password-yang-salah")).toBe(
      false
    );
  });

  it("tidak melempar error untuk hash yang rusak", async () => {
    expect(await verifyPassword("bukan-hash-valid", "apa-saja")).toBe(false);
  });

  it("memverifikasi password dummy saat akun tidak ditemukan", async () => {
    expect(await verifyPasswordForMissingUser("apa-saja")).toBe(false);
  });
});
