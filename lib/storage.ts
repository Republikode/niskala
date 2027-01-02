// lib/storage.ts
import { randomUUID } from "node:crypto";
import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";
import { AppError } from "./errors";

const MIB = 1024 * 1024;

/** Batas ukuran file mengikuti env, default 10 MB. */
export const MAX_FILE_SIZE_BYTES = Math.floor(env.MAX_FILE_SIZE_MB * MIB);

/** Batas kasar request multipart: ukuran file + kelonggaran overhead multipart. */
export const MAX_MULTIPART_BYTES = MAX_FILE_SIZE_BYTES + MIB;

export const ALLOWED_FILE_TYPES: Readonly<Record<string, readonly string[]>> = {
  ".pdf": ["application/pdf"],
  ".jpg": ["image/jpeg", "image/jpg"],
  ".jpeg": ["image/jpeg", "image/jpg"],
  ".png": ["image/png"],
  ".gif": ["image/gif"],
  ".webp": ["image/webp"],
  ".txt": ["text/plain"],
  ".csv": ["text/csv", "application/csv", "text/plain"],
  ".md": ["text/markdown", "text/x-markdown", "text/plain"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  ".pptx": [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
};

const ALLOWED_MIME_TYPES = new Set(
  Object.values(ALLOWED_FILE_TYPES).flat()
);

function validationError(message: string): AppError {
  return new AppError("VALIDATION_ERROR", "Data yang dikirim tidak valid", 422, {
    issues: { file: [message] },
  });
}

function normalizeMimeType(mimeType: string): string {
  return mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
}

function normalizeForCompare(value: string): string {
  return process.platform === "win32" ? value.toLowerCase() : value;
}

function isSameOrInside(target: string, base: string): boolean {
  const relative = path.relative(base, target);
  return (
    relative === "" ||
    (relative !== ".." &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative))
  );
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

export function sanitizeOriginalName(name: string): string {
  const baseName = path.basename(name.replace(/\\/g, "/"));
  return baseName.replace(/[\u0000-\u001f\u007f]/g, "").trim();
}

function normalizeExtension(name: string): string {
  return path.extname(name).toLowerCase();
}

/**
 * Menghasilkan nama penyimpanan yang tidak berasal dari input pengguna.
 * Ekstensi harus sudah lolos allowlist sebelum fungsi ini dipanggil.
 */
export function generateStorageName(extension: string): string {
  return `${randomUUID()}${extension}`;
}

/**
 * Root upload: harus driver lokal, tidak kosong, dan tidak beririsan dengan
 * folder public (baik root berada di dalam public maupun sebaliknya).
 */
export function getUploadRoot(): string {
  if (env.STORAGE_DRIVER !== "local") {
    throw new Error("STORAGE_DRIVER saat ini hanya mendukung local");
  }

  if (!env.UPLOAD_DIR.trim()) {
    throw new Error("UPLOAD_DIR wajib diisi");
  }

  const root = path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.UPLOAD_DIR);
  const publicDir = path.resolve(process.cwd(), "public");
  const rootForCompare = normalizeForCompare(root);
  const publicForCompare = normalizeForCompare(publicDir);

  if (
    isSameOrInside(rootForCompare, publicForCompare) ||
    isSameOrInside(publicForCompare, rootForCompare)
  ) {
    throw new Error("UPLOAD_DIR harus berada di luar folder public");
  }

  return root;
}

/**
 * Mengubah storagePath dari DB menjadi path absolut yang dijamin berada di
 * dalam root upload. Nilai absolut, kosong, atau yang keluar dari root ditolak.
 */
export function resolveStorageFile(
  storagePath: string,
  root: string = getUploadRoot()
): string {
  if (
    !storagePath ||
    storagePath.includes("\0") ||
    path.isAbsolute(storagePath)
  ) {
    throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
  }

  let target: string;
  let relative: string;

  try {
    target = path.resolve(root, storagePath);
    relative = path.relative(root, target);
  } catch {
    throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
  }

  if (
    !relative ||
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
  }

  return target;
}

export function validateUploadedFile(file: File): {
  originalName: string;
  extension: string;
  mimeType: string;
} {
  if (file.size <= 0) {
    throw validationError("File tidak boleh kosong");
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new AppError("FILE_TOO_LARGE", "Ukuran file melebihi batas", 413);
  }

  const originalName = sanitizeOriginalName(file.name);

  if (!originalName) {
    throw validationError("Nama file tidak valid");
  }

  if (originalName.length > 255) {
    throw validationError("Nama file maksimal 255 karakter");
  }

  const extension = normalizeExtension(originalName);
  const allowedMimeTypes = ALLOWED_FILE_TYPES[extension];
  const mimeType = normalizeMimeType(file.type);

  if (!allowedMimeTypes || !mimeType || !allowedMimeTypes.includes(mimeType)) {
    throw validationError("Tipe file tidak diizinkan");
  }

  return { originalName, extension, mimeType };
}

export function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.has(normalizeMimeType(mimeType));
}

/** MIME yang aman untuk header respons; nilai tak dikenal menjadi octet-stream. */
export function safeMimeType(mimeType: string): string {
  const normalized = normalizeMimeType(mimeType);
  return ALLOWED_MIME_TYPES.has(normalized)
    ? normalized
    : "application/octet-stream";
}

export async function ensureUploadRoot(
  root: string = getUploadRoot()
): Promise<void> {
  await mkdir(root, { recursive: true });
}

export async function writeUploadedFile(
  file: File,
  storageName: string,
  root: string = getUploadRoot()
): Promise<void> {
  await ensureUploadRoot(root);
  const target = resolveStorageFile(storageName, root);
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    await writeFile(target, buffer, { flag: "wx", mode: 0o600 });
  } catch (error) {
    // Jangan hapus file lama jika kegagalan justru karena nama sudah dipakai.
    if (!(isErrnoException(error) && error.code === "EEXIST")) {
      await unlink(target).catch(() => undefined);
    }

    throw error;
  }
}

export async function getStoredFile(
  storagePath: string,
  root: string = getUploadRoot()
): Promise<{ path: string; size: number }> {
  const target = resolveStorageFile(storagePath, root);

  try {
    const info = await stat(target);

    if (!info.isFile()) {
      throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
    }

    return { path: target, size: info.size };
  } catch (error) {
    if (isErrnoException(error) && error.code === "ENOENT") {
      throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
    }

    throw error;
  }
}

export async function deleteStoredFile(
  storagePath: string,
  root: string = getUploadRoot()
): Promise<void> {
  const target = resolveStorageFile(storagePath, root);

  try {
    await unlink(target);
  } catch (error) {
    if (isErrnoException(error) && error.code === "ENOENT") {
      return;
    }

    throw error;
  }
}
