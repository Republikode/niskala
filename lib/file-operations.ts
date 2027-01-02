// lib/file-operations.ts
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import type { Prisma } from "@/app/generated/prisma/client";
import { requireAuth } from "./auth";
import { created, ok } from "./api-response";
import {
  authorizeFileDelete,
  authorizeFileView,
  buildFileAccessWhere,
  fileSelect,
  findFileForAccess,
  requireActiveProjectAccess,
} from "./file-access";
import { AppError } from "./errors";
import { prisma } from "./prisma";
import { assertNoQuery } from "./request-validation";
import {
  deleteStoredFile,
  generateStorageName,
  getStoredFile,
  MAX_MULTIPART_BYTES,
  safeMimeType,
  sanitizeOriginalName,
  validateUploadedFile,
  writeUploadedFile,
} from "./storage";
import { filesQuerySchema, uploadFieldsSchema } from "./validation/file";

const UPLOAD_FORM_FIELDS = new Set(["file", "projectId", "visibility"]);

function validationError(details: Record<string, string[]>): AppError {
  return new AppError("VALIDATION_ERROR", "Data yang dikirim tidak valid", 422, {
    issues: details,
  });
}

async function readMultipartUpload(request: Request): Promise<{
  file: File;
  fields: { projectId?: string; visibility?: "PRIVATE" | "PROJECT" };
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.trim().toLowerCase().startsWith("multipart/form-data")) {
    throw new AppError(
      "BAD_REQUEST",
      "Content-Type harus multipart/form-data",
      400
    );
  }

  const contentLength = request.headers.get("content-length");

  if (contentLength) {
    const length = Number(contentLength);

    if (Number.isFinite(length) && length > MAX_MULTIPART_BYTES) {
      throw new AppError("FILE_TOO_LARGE", "Ukuran file melebihi batas", 413);
    }
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    throw new AppError("BAD_REQUEST", "Body multipart tidak valid", 400);
  }

  for (const key of form.keys()) {
    if (!UPLOAD_FORM_FIELDS.has(key)) {
      throw validationError({ [key]: ["Field tidak didukung"] });
    }
  }

  const fileValues = form.getAll("file");
  const fileEntry = fileValues[0];

  if (fileValues.length !== 1 || !fileEntry || !(fileEntry instanceof File)) {
    throw validationError({
      file: ["File wajib diunggah tepat satu melalui field file"],
    });
  }

  const rawFields: Record<"projectId" | "visibility", string | undefined> = {
    projectId: undefined,
    visibility: undefined,
  };

  for (const key of ["projectId", "visibility"] as const) {
    const values = form.getAll(key);

    if (values.length > 1) {
      throw validationError({ [key]: ["Field tidak boleh duplikat"] });
    }

    const value = values[0];

    if (value !== undefined && typeof value !== "string") {
      throw validationError({ [key]: ["Nilai tidak valid"] });
    }

    rawFields[key] = value;
  }

  return {
    file: fileEntry,
    fields: uploadFieldsSchema.parse(rawFields),
  };
}

export async function uploadFile(request: Request) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const { file, fields } = await readMultipartUpload(request);
  const validated = validateUploadedFile(file);
  const projectId = fields.projectId;
  const visibility =
    fields.visibility ?? (projectId ? "PROJECT" : "PRIVATE");

  if (projectId) {
    await requireActiveProjectAccess(user.id, projectId);
  }

  const storageName = generateStorageName(validated.extension);
  await writeUploadedFile(file, storageName);

  try {
    const storedFile = await prisma.file.create({
      data: {
        name: validated.originalName,
        originalName: validated.originalName,
        mimeType: validated.mimeType,
        size: BigInt(file.size),
        storagePath: storageName,
        visibility,
        ownerId: user.id,
        ...(projectId ? { projectId } : {}),
      },
      select: fileSelect,
    });

    return created(storedFile);
  } catch (error) {
    await deleteStoredFile(storageName).catch(() => undefined);
    throw error;
  }
}

export async function listFiles(request: Request) {
  const user = await requireAuth(request);
  const query = filesQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams)
  );

  if (query.projectId) {
    await requireActiveProjectAccess(user.id, query.projectId);
  }

  const where: Prisma.FileWhereInput = {
    AND: [
      buildFileAccessWhere(user.id),
      ...(query.projectId ? [{ projectId: query.projectId }] : []),
    ],
  };

  const [files, total] = await Promise.all([
    prisma.file.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: fileSelect,
    }),
    prisma.file.count({ where }),
  ]);

  return ok(files, 200, {
    page: query.page,
    limit: query.limit,
    total,
    hasMore: query.page * query.limit < total,
  });
}

export async function getFileDetail(request: Request, fileId: string) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const file = await findFileForAccess(fileId);
  await authorizeFileView(user.id, file);

  const detail = await prisma.file.findUnique({
    where: { id: file.id },
    select: fileSelect,
  });

  if (!detail) {
    throw new AppError("NOT_FOUND", "File tidak ditemukan", 404);
  }

  return ok(detail);
}

function encodeRfc5987(value: string): string {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function contentDisposition(originalName: string): string {
  const safeName = sanitizeOriginalName(originalName) || "download";
  const fallback = safeName
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");

  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeRfc5987(
    safeName
  )}`;
}

export async function downloadFile(request: Request, fileId: string) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const file = await findFileForAccess(fileId);
  await authorizeFileView(user.id, file);

  const stored = await getStoredFile(file.storagePath);
  const stream = createReadStream(stored.path);
  const body = Readable.toWeb(stream) as ReadableStream;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": safeMimeType(file.mimeType),
      "Content-Length": String(stored.size),
      "Content-Disposition": contentDisposition(file.originalName),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function deleteFile(request: Request, fileId: string) {
  const user = await requireAuth(request);
  assertNoQuery(request);
  const file = await findFileForAccess(fileId);
  await authorizeFileDelete(user.id, file);

  await deleteStoredFile(file.storagePath);
  await prisma.file.delete({ where: { id: file.id } });

  return ok({ deleted: true });
}
