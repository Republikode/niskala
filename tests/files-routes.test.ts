import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { AppError } from "@/lib/errors";
import { MAX_FILE_SIZE_BYTES } from "@/lib/storage";

const mocks = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  requireMembership: vi.fn(),
  fileFindUnique: vi.fn(),
  fileFindMany: vi.fn(),
  fileCount: vi.fn(),
  fileCreate: vi.fn(),
  fileDelete: vi.fn(),
  projectFindFirst: vi.fn(),
  writeUploadedFile: vi.fn(),
  deleteStoredFile: vi.fn(),
  getStoredFile: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: mocks.requireAuth,
  requireMembership: mocks.requireMembership,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    file: {
      findUnique: mocks.fileFindUnique,
      findMany: mocks.fileFindMany,
      count: mocks.fileCount,
      create: mocks.fileCreate,
      delete: mocks.fileDelete,
    },
    project: {
      findFirst: mocks.projectFindFirst,
    },
  },
}));

vi.mock("@/lib/storage", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/storage")>("@/lib/storage");

  return {
    ...actual,
    writeUploadedFile: mocks.writeUploadedFile,
    deleteStoredFile: mocks.deleteStoredFile,
    getStoredFile: mocks.getStoredFile,
  };
});

import { GET as listFilesGET, POST as uploadFilePOST } from "@/app/api/files/route";
import {
  DELETE as deleteFileDELETE,
  GET as fileDetailGET,
} from "@/app/api/files/[fileId]/route";
import { GET as downloadFileGET } from "@/app/api/files/[fileId]/download/route";

const BASE_URL = "http://localhost/api/files";

const activeUser = {
  id: "user-1",
  name: "Ayu",
  username: "ayu",
  email: "ayu@example.test",
  image: null,
  status: "ACTIVE" as const,
  createdAt: new Date("2027-01-01T00:00:00.000Z"),
  updatedAt: new Date("2027-01-01T00:00:00.000Z"),
};

const storedFile = {
  id: "file-1",
  name: "laporan.txt",
  originalName: "laporan.txt",
  mimeType: "text/plain",
  size: BigInt(5),
  storagePath: "generated.txt",
  visibility: "PRIVATE" as const,
  ownerId: activeUser.id,
  projectId: null,
  folderId: null,
  createdAt: new Date("2027-01-03T10:00:00.000Z"),
  updatedAt: new Date("2027-01-03T10:00:00.000Z"),
};

function authRequest(url: string, init?: RequestInit): Request {
  return new Request(url, {
    ...init,
    headers: {
      authorization: "Bearer test-token",
      ...(init?.headers ?? {}),
    },
  });
}

function params(fileId: string) {
  return { params: Promise.resolve({ fileId }) };
}

function withoutStoragePath(file: typeof storedFile) {
  return {
    id: file.id,
    name: file.name,
    originalName: file.originalName,
    mimeType: file.mimeType,
    size: file.size,
    visibility: file.visibility,
    ownerId: file.ownerId,
    projectId: file.projectId,
    folderId: file.folderId,
    createdAt: file.createdAt,
    updatedAt: file.updatedAt,
  };
}

async function json(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

const temporaryDirectories: string[] = [];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAuth.mockResolvedValue(activeUser);
  mocks.requireMembership.mockResolvedValue({ id: "member-1", role: "MEMBER" });
  mocks.projectFindFirst.mockResolvedValue({ id: "project-1" });
  mocks.writeUploadedFile.mockResolvedValue(undefined);
  mocks.deleteStoredFile.mockResolvedValue(undefined);
  mocks.fileFindMany.mockResolvedValue([]);
  mocks.fileCount.mockResolvedValue(0);
});

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  );
});

describe("file routes", () => {
  it("mengembalikan 401 tanpa autentikasi", async () => {
    mocks.requireAuth.mockRejectedValueOnce(
      new AppError("UNAUTHORIZED", "Autentikasi diperlukan", 401)
    );

    const response = await listFilesGET(new Request(BASE_URL));
    expect(response.status).toBe(401);
    await expect(json(response)).resolves.toMatchObject({
      success: false,
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("mengunggah file privat dan tidak mengembalikan storagePath", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File(["hello"], "laporan.txt", { type: "text/plain" })
    );
    mocks.fileCreate.mockResolvedValueOnce(withoutStoragePath(storedFile));

    const response = await uploadFilePOST(
      authRequest(BASE_URL, { method: "POST", body: form })
    );
    const body = await json(response);

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      success: true,
      data: {
        id: "file-1",
        originalName: "laporan.txt",
        size: 5,
        visibility: "PRIVATE",
      },
    });
    expect(body).not.toHaveProperty("data.storagePath");
    expect(mocks.writeUploadedFile).toHaveBeenCalledTimes(1);
    expect(mocks.fileCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerId: activeUser.id,
          storagePath: expect.stringMatching(/^[0-9a-f-]{36}\.txt$/i),
          size: BigInt(5),
        }),
      })
    );
  });

  it("menolak upload lebih dari 10 MB dengan 413", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array(MAX_FILE_SIZE_BYTES + 1)], "besar.pdf", {
        type: "application/pdf",
      })
    );

    const response = await uploadFilePOST(
      authRequest(BASE_URL, { method: "POST", body: form })
    );

    expect(response.status).toBe(413);
    await expect(json(response)).resolves.toMatchObject({
      success: false,
      error: { code: "FILE_TOO_LARGE" },
    });
    expect(mocks.writeUploadedFile).not.toHaveBeenCalled();
  });

  it("menolak ekstensi berbahaya dengan 422", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File(["#!/bin/sh"], "script.sh", { type: "text/x-shellscript" })
    );

    const response = await uploadFilePOST(
      authRequest(BASE_URL, { method: "POST", body: form })
    );

    expect(response.status).toBe(422);
    await expect(json(response)).resolves.toMatchObject({
      success: false,
      error: { code: "VALIDATION_ERROR" },
    });
    expect(mocks.writeUploadedFile).not.toHaveBeenCalled();
  });

  it("menolak upload proyek oleh non-anggota dengan 403", async () => {
    mocks.requireMembership.mockRejectedValueOnce(
      new AppError("FORBIDDEN", "Anda tidak memiliki akses", 403)
    );
    const form = new FormData();
    form.append(
      "file",
      new File(["hello"], "laporan.txt", { type: "text/plain" })
    );
    form.append("projectId", "project-1");

    const response = await uploadFilePOST(
      authRequest(BASE_URL, { method: "POST", body: form })
    );

    expect(response.status).toBe(403);
    expect(mocks.writeUploadedFile).not.toHaveBeenCalled();
  });

  it("mendaftar file dengan paginasi", async () => {
    mocks.fileFindMany.mockResolvedValueOnce([
      {
        id: "file-1",
        name: "laporan.txt",
        originalName: "laporan.txt",
        mimeType: "text/plain",
        size: BigInt(5),
        visibility: "PRIVATE",
        ownerId: activeUser.id,
        projectId: null,
        folderId: null,
        createdAt: storedFile.createdAt,
        updatedAt: storedFile.updatedAt,
      },
    ]);
    mocks.fileCount.mockResolvedValueOnce(1);

    const response = await listFilesGET(
      authRequest(`${BASE_URL}?page=1&limit=20`)
    );
    const body = await json(response);

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      meta: { page: 1, limit: 20, total: 1, hasMore: false },
    });
    expect(mocks.fileFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 20, skip: 0 })
    );
  });

  it("menolak detail file privat milik pengguna lain dengan 403", async () => {
    mocks.fileFindUnique.mockResolvedValueOnce({
      ...storedFile,
      ownerId: "user-2",
    });

    const response = await fileDetailGET(
      authRequest(`${BASE_URL}/file-1`),
      params("file-1")
    );

    expect(response.status).toBe(403);
  });

  it("mengunduh file sebagai biner dengan header aman", async () => {
    const directory = await mkdtemp(path.join(tmpdir(), "niskala-download-"));
    temporaryDirectories.push(directory);
    const filePath = path.join(directory, "stored.txt");
    await writeFile(filePath, "hello");

    mocks.fileFindUnique.mockResolvedValueOnce({
      ...storedFile,
      originalName: "laporan (final)'s.txt",
    });
    mocks.getStoredFile.mockResolvedValueOnce({ path: filePath, size: 5 });

    const response = await downloadFileGET(
      authRequest(`${BASE_URL}/file-1/download`),
      params("file-1")
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain");
    expect(response.headers.get("content-disposition")).toContain("attachment");
    expect(response.headers.get("content-disposition")).toContain(
      "filename*=UTF-8''laporan%20%28final%29%27s.txt"
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    await expect(response.text()).resolves.toBe("hello");
  });

  it("mengizinkan OWNER/ADMIN proyek menghapus file proyek", async () => {
    mocks.fileFindUnique.mockResolvedValueOnce({
      ...storedFile,
      ownerId: "user-2",
      visibility: "PROJECT",
      projectId: "project-1",
    });
    mocks.requireMembership.mockResolvedValueOnce({
      id: "member-1",
      role: "ADMIN",
    });
    mocks.fileDelete.mockResolvedValueOnce(storedFile);

    const response = await deleteFileDELETE(
      authRequest(`${BASE_URL}/file-1`, { method: "DELETE" }),
      params("file-1")
    );

    expect(response.status).toBe(200);
    await expect(json(response)).resolves.toMatchObject({
      success: true,
      data: { deleted: true },
    });
    expect(mocks.deleteStoredFile).toHaveBeenCalledWith("generated.txt");
    expect(mocks.fileDelete).toHaveBeenCalledWith({ where: { id: "file-1" } });
  });

  it("menolak anggota proyek biasa menghapus file proyek orang lain", async () => {
    mocks.fileFindUnique.mockResolvedValueOnce({
      ...storedFile,
      ownerId: "user-2",
      visibility: "PROJECT",
      projectId: "project-1",
    });

    const response = await deleteFileDELETE(
      authRequest(`${BASE_URL}/file-1`, { method: "DELETE" }),
      params("file-1")
    );

    expect(response.status).toBe(403);
    expect(mocks.deleteStoredFile).not.toHaveBeenCalled();
    expect(mocks.fileDelete).not.toHaveBeenCalled();
  });
});
