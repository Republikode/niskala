import { handleApiError } from "@/lib/errors";
import { downloadFile } from "@/lib/file-operations";
import { fileIdParamsSchema } from "@/lib/validation/file";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = fileIdParamsSchema.parse(await context.params);
    return await downloadFile(request, fileId);
  } catch (error) {
    return handleApiError(error);
  }
}
