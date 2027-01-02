import { handleApiError } from "@/lib/errors";
import {
  getTaskDetail,
  patchTask,
  removeTask,
} from "@/lib/task-operations";
import { taskIdParamsSchema } from "@/lib/validation/task";

export async function GET(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = taskIdParamsSchema.parse(await context.params);
    return await getTaskDetail(request, taskId);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = taskIdParamsSchema.parse(await context.params);
    return await patchTask(request, taskId);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = taskIdParamsSchema.parse(await context.params);
    return await removeTask(request, taskId);
  } catch (error) {
    return handleApiError(error);
  }
}
