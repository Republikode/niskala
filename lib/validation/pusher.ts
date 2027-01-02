// lib/validation/pusher.ts
import { z } from "zod";

export const CONVERSATION_CHANNEL_PREFIX = "private-conversation-";
export const CONVERSATION_CHANNEL_ID_MAX_LENGTH = 191;

const socketIdSchema = z
  .string()
  .min(3, "socket_id tidak valid")
  .max(100, "socket_id terlalu panjang")
  .regex(/^\d+\.\d+$/, "socket_id harus berformat angka.angka");

const conversationChannelSchema = z
  .string()
  .max(CONVERSATION_CHANNEL_PREFIX.length + CONVERSATION_CHANNEL_ID_MAX_LENGTH)
  .refine((value) => {
    if (!value.startsWith(CONVERSATION_CHANNEL_PREFIX)) return false;

    const conversationId = value.slice(CONVERSATION_CHANNEL_PREFIX.length);
    return /^[A-Za-z0-9_-]{1,191}$/.test(conversationId);
  }, "channel_name harus berupa private-conversation-{conversationId}");

export const pusherAuthSchema = z
  .object({
    socket_id: socketIdSchema,
    channel_name: conversationChannelSchema,
  })
  .strict();

export type PusherAuthInput = z.infer<typeof pusherAuthSchema>;
