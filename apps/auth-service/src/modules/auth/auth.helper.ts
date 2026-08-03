import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { envConfig } from "../../config/env.config.js";
import type { StringValue } from "ms";
import { Role } from "../../generated/prisma/enums.js";
import {
  AccessTokenPayloadSchema,
  AccessTokenPayloadType,
  RefreshTokenPayloadSchema,
  RefreshTokenPayloadType,
} from "./auth.schema.js";

/**
 * Pinned so verification can never be talked into a weaker algorithm, and so the switch to
 * asymmetric signing later is a single-line change with a loud failure if one side lags.
 */
const JWT_ALGORITHM = "HS256" as const;

export const hashPassword = async (password: string) => {
  return await argon2.hash(password);
};

export const comparePassword = async (hash: string, password: string) => {
  return await argon2.verify(hash, password);
};

type JWTPayload = {
  id: string;
  role: Role;
  email: string;
  sessionId: string;
};

export const createAccessToken = (data: JWTPayload): string => {
  const token = jwt.sign(
    {
      data: data,
    },
    envConfig.ACCESS_TOKEN_SECRET,
    {
      expiresIn: envConfig.ACCESS_TOKEN_EXPIRES_IN as StringValue,
      algorithm: JWT_ALGORITHM,
    },
  );
  return token;
};

export const createRefreshToken = ({
  userId,
  sessionId,
}: {
  userId: string;
  sessionId: string;
}): string => {
  const token = jwt.sign(
    {
      id: userId,
      sid: sessionId,
      /**
       * Makes every mint unique. `iat` only has second resolution, so without a random
       * claim two tokens signed for the same session within the same second are
       * byte-identical — which collides with the unique index on Session.refreshTokenHash
       * and would make a rotation a no-op.
       */
      jti: randomUUID(),
    },
    envConfig.REFRESH_TOKEN_SECRET,
    {
      expiresIn: envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS as StringValue,
      algorithm: JWT_ALGORITHM,
    },
  );
  return token;
};

/**
 * @description Verifies a token's signature and then validates its payload shape.
 *
 * The payload is parsed rather than cast: a token issued before sessions existed carries no
 * session id, and a cast would let `undefined` reach Prisma, which silently drops undefined
 * values from a query instead of rejecting them. Throws on either failure — callers map
 * that to a 401.
 */
export const verifyAccessToken = (token: string): AccessTokenPayloadType => {
  const decoded = jwt.verify(token, envConfig.ACCESS_TOKEN_SECRET, {
    algorithms: [JWT_ALGORITHM],
  });

  const payload = AccessTokenPayloadSchema.safeParse(decoded);
  if (!payload.success) {
    throw new jwt.JsonWebTokenError("Malformed access token payload");
  }

  return payload.data;
};

export const verifyRefreshToken = (token: string): RefreshTokenPayloadType => {
  const decoded = jwt.verify(token, envConfig.REFRESH_TOKEN_SECRET, {
    algorithms: [JWT_ALGORITHM],
  });

  const payload = RefreshTokenPayloadSchema.safeParse(decoded);
  if (!payload.success) {
    throw new jwt.JsonWebTokenError("Malformed refresh token payload");
  }

  return payload.data;
};
