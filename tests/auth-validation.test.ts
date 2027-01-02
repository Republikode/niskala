import { describe, expect, it } from "vitest";
import {
  loginSchema,
  refreshTokenBodySchema,
} from "@/lib/validation/auth";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "@/lib/validation/me";

describe("schema autentikasi", () => {
  it("menormalisasi email login", () => {
    const result = loginSchema.parse({
      email: "  Ayu@Example.Test ",
      password: "password-rahasia",
    });

    expect(result.email).toBe("ayu@example.test");
  });

  it("menolak field asing pada body login", () => {
    const result = loginSchema.safeParse({
      email: "ayu@example.test",
      password: "password-rahasia",
      role: "ADMIN",
    });

    expect(result.success).toBe(false);
  });

  it("menolak refresh token kosong", () => {
    const result = refreshTokenBodySchema.safeParse({ refreshToken: "" });

    expect(result.success).toBe(false);
  });
});

describe("schema profil", () => {
  it("menormalisasi username", () => {
    const result = updateProfileSchema.parse({
      username: "  Ayu_Putri ",
    });

    expect(result.username).toBe("ayu_putri");
  });

  it("menolak update profil tanpa field", () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
  });

  it("menolak field yang tidak boleh diubah", () => {
    const result = updateProfileSchema.safeParse({ email: "baru@example.test" });

    expect(result.success).toBe(false);
  });

  it("menolak username dengan karakter tidak aman", () => {
    expect(
      updateProfileSchema.safeParse({ username: "ayu putri" }).success
    ).toBe(false);
  });
});

describe("schema ganti password", () => {
  it("menerima password baru yang valid", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "password-lama-yang-aman",
      newPassword: "password-baru-yang-aman",
    });

    expect(result.success).toBe(true);
  });

  it("menolak password baru yang terlalu pendek", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "password-lama-yang-aman",
        newPassword: "pendek",
      }).success
    ).toBe(false);
  });

  it("menolak password baru yang sama dengan password lama", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "password-yang-sama-sekali",
        newPassword: "password-yang-sama-sekali",
      }).success
    ).toBe(false);
  });
});
