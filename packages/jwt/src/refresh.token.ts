import jwt from "jsonwebtoken";
import { fail, parseZodError, HTTP_STATUS } from "@learnhub/core";
import {
  RefreshTokenPayloadSchema,
  type RefreshTokenPayload,
} from "@learnhub/contracts";
import { JWT_ALGORITHM, type TokenConfig } from "./jwt.types.js";

/** The claims a caller supplies when minting a refresh token. */
export type RefreshTokenClaims = {
  /** The user the token belongs to. Signed as `id`. */
  userId: string;

  /** The session it was issued for, so rotation can target one device. Signed as `sid`. */
  sessionId: string;

  /**
   * Unique per mint.
   *
   * Supplied by the caller rather than generated here because the reason it exists is
   * auth-service's unique index on `Session.refreshTokenHash`: `iat` only has second
   * resolution, so without it two tokens signed for the same session inside one second are
   * byte-identical and a rotation silently becomes a no-op. A service without that index
   * has no reason to pay for the claim, so the package does not impose it.
   */
  jti: string;
};

/**
 * @description Builds the refresh-token sign/verify pair for one service.
 *
 * Unlike the access-token service the payload schema is fixed: a refresh token is only ever
 * consumed by the service that issued it, so there is no second shape to support.
 *
 * @param config - Secret and lifetime for the refresh token family. Must be a *different*
 * secret from the access token's, so that leaking one does not let an attacker mint the
 * other.
 * @returns `{ sign, verify }` bound to `config`.
 *
 * @example
 * ```ts
 * const refreshToken = refreshTokens.sign({
 *   userId: user.id,
 *   sessionId: session.id,
 *   jti: randomUUID(),
 * });
 * ```
 */
export const createRefreshTokenService = (config: TokenConfig) => {
  /**
   * @description Signs a refresh token.
   *
   * @param claims - See {@link RefreshTokenClaims}.
   * @returns The signed compact JWT.
   */
  const sign = ({ userId, sessionId, jti }: RefreshTokenClaims): string =>
    jwt.sign({ id: userId, sid: sessionId, jti }, config.secret, {
      expiresIn: config.expiresIn,
      algorithm: JWT_ALGORITHM,
    });

  /**
   * @description Verifies the signature, then validates the payload shape.
   *
   * @param token - The compact JWT, usually read from the refresh cookie.
   * @returns The validated payload.
   * @throws {ApiError} 401 when the signature, expiry, or shape fails.
   */
  const verify = (token: string): RefreshTokenPayload => {
    let decoded: unknown;

    try {
      decoded = jwt.verify(token, config.secret, {
        algorithms: [JWT_ALGORITHM],
      });
    } catch {
      return fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Invalid or expired refresh token",
      });
    }

    const payload = RefreshTokenPayloadSchema.safeParse(decoded);

    if (!payload.success) {
      return fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Invalid refresh token",
        errors: parseZodError(payload.error),
      });
    }

    return payload.data;
  };

  return { sign, verify };
};

/** The object {@link createRefreshTokenService} returns. */
export type RefreshTokenService = ReturnType<typeof createRefreshTokenService>;
