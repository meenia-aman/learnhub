import z from "zod";
import { SafeSession } from "./session.types.js";

export const SessionResponseSchema = z.object({
  id: z.string(),
  deviceName: z.string().nullable(),
  userAgent: z.string().nullable(),
  ipAddress: z.string().nullable(),
  isCurrent: z.boolean(),
  lastActiveAt: z.date().nullable(),
  expiresAt: z.date(),
  createdAt: z.date(),
});

export type SessionResponseSchemaType = z.infer<typeof SessionResponseSchema>;

/**
 * Fields are picked one by one rather than spread, so a column added to the Session model
 * later — a token hash, an internal flag — cannot leak into a response by default.
 */
export const getSessionResponse = (
  session: SafeSession,
  currentSessionId: string,
): SessionResponseSchemaType => {
  return {
    id: session.id,
    deviceName: session.deviceName,
    userAgent: session.userAgent,
    ipAddress: session.ipAddress,
    isCurrent: session.id === currentSessionId,
    lastActiveAt: session.lastActiveAt,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
  };
};

export const SessionListResponseSchema = z.object({
  sessions: z.array(SessionResponseSchema),
});

export type SessionListResponseSchemaType = z.infer<
  typeof SessionListResponseSchema
>;

export const getSessionListResponse = (
  sessions: SafeSession[],
  currentSessionId: string,
): SessionListResponseSchemaType => {
  return {
    sessions: sessions.map((session) =>
      getSessionResponse(session, currentSessionId),
    ),
  };
};

export const RevokeSessionResponseSchema = z.object({
  sessionId: z.string(),
  isCurrent: z.boolean(),
});

export type RevokeSessionResponseSchemaType = z.infer<
  typeof RevokeSessionResponseSchema
>;

export const RevokeAllSessionsResponseSchema = z.object({
  revokedCount: z.number(),
});

export type RevokeAllSessionsResponseSchemaType = z.infer<
  typeof RevokeAllSessionsResponseSchema
>;
