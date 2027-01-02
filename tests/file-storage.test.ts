import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  deleteStoredFile,
  generateStorageName,
  getStoredFile,
  getUploadRoot,
  resolveStorageFile,
  sanitizeOriginalName,
  validateUploadedFile,
  writeUploadedFile,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/storage";

const temporaryDirectories: string[] = [];

async function makeRoot(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), "niskala-upload-"));
  temporaryDirectories.push(directory);
  return directory;
}

function expectAppError(
  callback: () => unknown,
  code: string,
  statusCode: number
): void {
  try {
    callback();
  } catch (error) {
    expect(error).toMatchObject({ code, statusCode });
    return;
  }

  throw new Error("Seharusnya melempar AppError");
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  );
});

describe("private file storage", () => {
  it("menggunakan root upload privat default", () => {
    const root = getUploadRoot();
    expect(root).toContain(path.join("storage", "uploads"));
  });

  it("menolak path traversal dan path absolut", async () => {
    const root = await makeRoot();

    expectAppError(() => resolveStorageFile("../evil.txt", root), "NOT_FOUND", 404);
    expectAppError(
      () => resolveStorageFile("sub/../../evil.txt", root),
      "NOT_FOUND",
      404
    );
    expectAppError(
      () => resolveStorageFile(path.join(root, "evil.txt"), root),
      "NOT_FOUND",
      404
    );
    expectAppError(
      () => resolveStorageFile("evil\u0000.txt", root),
      "NOT_FOUND",
      404
    );
  });

  it("membuat nama penyimpanan UUID dan mempertahankan ekstensi", () => {
    const name = generateStorageName(".pdf");
    expect(name).toMatch(/^[0-9a-f-]{36}\.pdf$/i);
  });

  it("membersihkan nama asli dari path dan karakter kontrol", () => {
    expect(sanitizeOriginalName("../../evil\u0000.pdf")).toBe("evil.pdf");
    expect(sanitizeOriginalName("C:\\fakepath\\laporan.pdf")).toBe(
      "laporan.pdf"
    );
  });

  it("menerima tipe yang diizinkan dan MIME yang cocok", () => {
    const pdf = new File(["x"], "laporan.PDF", { type: "application/pdf" });
    const image = new File(["x"], "foto.jpg", { type: "image/jpeg" });

    expect(validateUploadedFile(pdf)).toMatchObject({
      originalName: "laporan.PDF",
      extension: ".pdf",
      mimeType: "application/pdf",
    });
    expect(validateUploadedFile(image)).toMatchObject({
      originalName: "foto.jpg",
      extension: ".jpg",
      mimeType: "image/jpeg",
    });
  });

  it.each([
    ["script.sh", "text/x-shellscript"],
    ["page.html", "text/html"],
    ["tool.exe", "application/x-msdownload"],
    ["shell.php", "application/x-httpd-php"],
    ["app.js", "application/javascript"],
    ["laporan.pdf", "text/html"],
  ])("menolak file berbahaya atau MIME mismatch: %s", (name, type) => {
    const file = new File(["x"], name, { type });
    expectAppError(() => validateUploadedFile(file), "VALIDATION_ERROR", 422);
  });

  it("menolak file kosong dan file melebihi 10 MB", () => {
    const empty = new File([], "kosong.pdf", { type: "application/pdf" });
    const oversized = {
      name: "besar.pdf",
      type: "application/pdf",
      size: MAX_FILE_SIZE_BYTES + 1,
    } as File;

    expectAppError(() => validateUploadedFile(empty), "VALIDATION_ERROR", 422);
    expectAppError(
      () => validateUploadedFile(oversized),
      "FILE_TOO_LARGE",
      413
    );
  });

  it("menulis, membaca metadata, dan menghapus file fisik secara idempoten", async () => {
    const root = await makeRoot();
    const name = generateStorageName(".txt");
    const file = new File(["hello"], "hello.txt", { type: "text/plain" });

    await writeUploadedFile(file, name, root);

    await expect(getStoredFile(name, root)).resolves.toMatchObject({ size: 5 });

    await deleteStoredFile(name, root);
    await expect(getStoredFile(name, root)).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
    await expect(deleteStoredFile(name, root)).resolves.toBeUndefined();
  });
});
