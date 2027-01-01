// lib/api-response.ts
import { NextResponse } from "next/server";

export type ApiMeta = {
  page?: number;
  limit?: number;
  total?: number;
  hasMore?: boolean;
};

export type ApiSuccessResponse<T> = {
  success: true;
  data: T;
  meta?: ApiMeta;
};

export type ApiErrorResponse = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

function sanitizeBigInt<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_key, value) =>
      typeof value === "bigint" ? Number(value) : value
    )
  ) as T;
}

export function ok<T>(data: T, status = 200, meta?: ApiMeta) {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data: sanitizeBigInt(data),
    ...(meta ? { meta } : {}),
  };
  return NextResponse.json(payload, { status });
}

export function created<T>(data: T) {
  return ok(data, 201);
}

export function fail(
  code: string,
  message: string,
  status = 400,
  details?: unknown
) {
  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
  return NextResponse.json(payload, { status });
}