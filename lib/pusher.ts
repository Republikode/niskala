// lib/pusher.ts
import Pusher from "pusher";
import type { Message } from "@/app/generated/prisma/client";
import { env } from "./env";
import { CONVERSATION_CHANNEL_PREFIX } from "./validation/pusher";

export const PUSHER_EVENTS = {
  MESSAGE_CREATED: "message.created",
} as const;

let client: Pusher | null | undefined;
let loggedUnconfigured = false;

export function conversationChannelName(conversationId: string): string {
  return `${CONVERSATION_CHANNEL_PREFIX}${conversationId}`;
}

export function getPusherClient(): Pusher | null {
  if (client !== undefined) return client;

  const appId = env.PUSHER_APP_ID?.trim();
  const key = env.PUSHER_KEY?.trim();
  const secret = env.PUSHER_SECRET?.trim();

  if (!appId || !key || !secret) {
    if (!loggedUnconfigured) {
      loggedUnconfigured = true;
      console.info(
        "[pusher] Belum dikonfigurasi; event real-time dinonaktifkan."
      );
    }

    client = null;
    return client;
  }

  try {
    client = new Pusher({
      appId,
      key,
      secret,
      cluster: env.PUSHER_CLUSTER,
      useTLS: true,
    });
  } catch (error) {
    client = null;
    console.warn(
      "[pusher] Konfigurasi tidak valid; event real-time dinonaktifkan.",
      error instanceof Error ? error.message : "unknown error"
    );
  }

  return client;
}

export async function triggerConversationEvent(
  conversationId: string,
  event: string,
  data: unknown
): Promise<boolean> {
  const pusher = getPusherClient();
  if (!pusher) return false;

  try {
    await pusher.trigger(conversationChannelName(conversationId), event, data);
    return true;
  } catch (error) {
    console.warn(
      `[pusher] Gagal mengirim event ${event} untuk percakapan ${conversationId}.`,
      error instanceof Error ? error.message : "unknown error"
    );
    return false;
  }
}

export async function triggerMessageCreated(
  conversationId: string,
  message: Message
): Promise<boolean> {
  return triggerConversationEvent(
    conversationId,
    PUSHER_EVENTS.MESSAGE_CREATED,
    message
  );
}
