import { createHmac } from "node:crypto";
import ms from "ms";
import type { StringValue } from "ms";
import { envConfig } from "../../config/env.config.js";

/**
 * @description Hashes a refresh token for storage in `Session.refreshTokenHash`.
 *
 * Uses HMAC-SHA256 rather than argon2 on purpose: the hash is looked up through a unique
 * index during rotation, which requires it to be deterministic. Argon2's per-hash salt
 * would make that lookup impossible. Keyed with the refresh token secret so a leaked
 * database dump alone is not enough to forge a matching row.
 */
export const hashRefreshToken = (token: string): string => {
  return createHmac("sha256", envConfig.REFRESH_TOKEN_SECRET)
    .update(token)
    .digest("hex");
};

/**
 * @description The absolute time a session stops being usable. Kept in sync with the
 * refresh token's own expiry so the row and the token die together.
 */
export const getSessionExpiresAt = (): Date => {
  return new Date(
    Date.now() + ms(envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS as StringValue),
  );
};
