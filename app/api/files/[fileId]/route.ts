import { handleApiError } from "@/lib/errors";
import { deleteFile, getFileDetail } from "@/lib/file-operations";
import { fileIdParamsSchema } from "@/lib/validation/file";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = fileIdParamsSchema.parse(await context.params);
    return await getFileDetail(request, fileId);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = fileIdParamsSchema.parse(await context.params);
    return await deleteFile(request, fileId);
  } catch (error) {
    return handleApiError(error);
  }
}
