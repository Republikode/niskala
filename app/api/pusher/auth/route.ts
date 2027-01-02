import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { requireConversationMembership } from "@/lib/chat-access";
import { AppError, handleApiError } from "@/lib/errors";
import { getPusherClient } from "@/lib/pusher";
import { assertNoQuery, parseFormBody } from "@/lib/request-validation";
import {
  CONVERSATION_CHANNEL_PREFIX,
  pusherAuthSchema,
} from "@/lib/validation/pusher";

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    assertNoQuery(request);

    const input = await parseFormBody(request, pusherAuthSchema);
    const conversationId = input.channel_name.slice(
      CONVERSATION_CHANNEL_PREFIX.length
    );

    await requireConversationMembership(conversationId, user.id);

    const pusher = getPusherClient();
    if (!pusher) {
      throw new AppError(
        "PUSHER_NOT_CONFIGURED",
        "Layanan real-time belum dikonfigurasi",
        503
      );
    }

    const auth = pusher.authorizeChannel(input.socket_id, input.channel_name);
    return NextResponse.json(auth);
  } catch (error) {
    return handleApiError(error);
  }
}
