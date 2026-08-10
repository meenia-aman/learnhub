import jwt from "jsonwebtoken";
import type { ZodType } from "zod";
import { fail, parseZodError, HTTP_STATUS } from "@learnhub/core";
import {
  AccessTokenPayloadSchema,
  type AuthenticatedUser,
} from "@learnhub/contracts";
import { JWT_ALGORITHM, type TokenConfig } from "./jwt.types.js";

/**
 * @description Builds the access-token sign/verify pair for one service.
 *
 * A factory rather than four free functions: the secret is captured once at startup, so no
 * call site can forget to pass it, and nothing in this package needs to know where
 * configuration comes from.
 *
 * `schema` is injectable so a service can verify a narrower payload than the shared one,
 * but the default is the shared contract — which is what keeps services in step.
 *
 * @typeParam T - The verified payload shape. Defaults to the shared access-token contract.
 * @param config - Secret and lifetime for this token family.
 * @param schema - Schema the decoded payload must satisfy.
 * @returns `{ sign, verify }` bound to `config`.
 *
 * @example
 * ```ts
 * export const accessTokens = createAccessTokenService({
 *   secret: envConfig.ACCESS_TOKEN_SECRET,
 *   expiresIn: envConfig.ACCESS_TOKEN_EXPIRES_IN as StringValue,
 * });
 *
 * const token = accessTokens.sign({ id, email, role, sessionId });
 * const { data } = accessTokens.verify(token);
 * ```
 */
export const createAccessTokenService = <T = { data: AuthenticatedUser }>(
  config: TokenConfig,
  schema: ZodType<T> = AccessTokenPayloadSchema as unknown as ZodType<T>,
) => {
  /**
   * @description Signs an access token for a caller.
   *
   * @param data - The claims to embed under `data`.
   * @returns The signed compact JWT.
   */
  const sign = (data: AuthenticatedUser): string =>
    jwt.sign({ data }, config.secret, {
      expiresIn: config.expiresIn,
      algorithm: JWT_ALGORITHM,
    });

  /**
   * @description Verifies the signature, then validates the payload shape.
   *
   * Both failures surface as 401. From a client's point of view a forged token and a
   * stale-shaped one are the same problem, and distinguishing them tells an attacker which
   * half of the check they got past.
   *
   * @param token - The compact JWT from the `Authorization` header.
   * @returns The validated payload.
   * @throws {ApiError} 401 when the signature, expiry, or shape fails.
   */
  const verify = (token: string): T => {
    let decoded: unknown;

    try {
      decoded = jwt.verify(token, config.secret, {
        algorithms: [JWT_ALGORITHM],
      });
    } catch {
      return fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Invalid or expired access token",
      });
    }

    const payload = schema.safeParse(decoded);

    if (!payload.success) {
      return fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Invalid access token",
        errors: parseZodError(payload.error),
      });
    }

    return payload.data;
  };

  return { sign, verify };
};

/** The object {@link createAccessTokenService} returns. */
export type AccessTokenService = ReturnType<typeof createAccessTokenService>;
