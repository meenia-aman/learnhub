import { Session } from "../../generated/prisma/client.js";
import type { ClientInfo } from "@learnhub/contracts";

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
