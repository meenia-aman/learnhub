import { Session } from "../../generated/prisma/client.js";

/**
 * @description A Session row without its refresh token hash. The hash is a credential
 * equivalent and must never leave the repository layer, so every read returns this shape.
 */
export type SafeSession = Omit<Session, "refreshTokenHash">;

/**
 * @description Why a session was revoked. Kept as a union instead of free-form strings so
 * the reasons stored in `Session.revokedReason` stay consistent and greppable.
 */
export type RevokeReason =
  | "USER_REVOKED"
  | "USER_REVOKED_ALL"
  | "ROTATION_CONFLICT"
  | "SESSION_EXPIRED"
  | "MAX_SESSIONS_EXCEEDED";

/**
 * @description Details about the device a session was created from, derived from the
 * request headers. Every field is optional from the client's perspective, hence nullable.
 */
export type ClientInfo = {
  userAgent: string | null;
  ipAddress: string | null;
  deviceName: string | null;
};

export type CreateSessionInput = ClientInfo & {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
};

export type RotateSessionInput = {
  id: string;
  userId: string;
  currentRefreshTokenHash: string;
  refreshTokenHash: string;
  expiresAt: Date;
};
