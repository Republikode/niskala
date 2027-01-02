import { handleApiError } from "@/lib/errors";
import { listFiles, uploadFile } from "@/lib/file-operations";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    return await listFiles(request);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    return await uploadFile(request);
  } catch (error) {
    return handleApiError(error);
  }
}
