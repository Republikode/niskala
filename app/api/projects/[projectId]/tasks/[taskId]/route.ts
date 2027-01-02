import { handleApiError } from "@/lib/errors";
import {
  getTaskDetail,
  patchTask,
  removeTask,
} from "@/lib/task-operations";
import { projectTaskParamsSchema } from "@/lib/validation/task";

export async function GET(
  request: Request,
  context: {
    params: Promise<{ projectId: string; taskId: string }>;
  }
) {
  try {
    const { projectId, taskId } = projectTaskParamsSchema.parse(
      await context.params
    );
    return await getTaskDetail(request, taskId, projectId);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ projectId: string; taskId: string }>;
  }
) {
  try {
    const { projectId, taskId } = projectTaskParamsSchema.parse(
      await context.params
    );
    return await patchTask(request, taskId, projectId);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: {
    params: Promise<{ projectId: string; taskId: string }>;
  }
) {
  try {
    const { projectId, taskId } = projectTaskParamsSchema.parse(
      await context.params
    );
    return await removeTask(request, taskId, projectId);
  } catch (error) {
    return handleApiError(error);
  }
}
