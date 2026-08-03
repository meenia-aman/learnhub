import {
  CreateSessionInput,
  RevokeReason,
  RotateSessionInput,
  SafeSession,
} from "./session.types.js";

export interface ISessionRepository {
  create(data: CreateSessionInput): Promise<SafeSession>;
  findById(id: string): Promise<SafeSession | null>;
  findActiveByUserId(userId: string): Promise<SafeSession[]>;

  /**
   * @description Atomically swaps the stored refresh token hash, but only if the session is
   * still active and still holds `currentRefreshTokenHash`. Returns the number of rows
   * updated — a result of 0 means the token was already rotated, revoked or expired.
   */
  rotate(data: RotateSessionInput): Promise<number>;

  revokeById(
    id: string,
    userId: string,
    reason: RevokeReason,
  ): Promise<number>;
  revokeAllByUserId(userId: string, reason: RevokeReason): Promise<number>;
  deleteExpired(): Promise<number>;
}
