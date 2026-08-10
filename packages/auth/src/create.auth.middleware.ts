import type { NextFunction, Request, Response } from "express";
import { fail, HTTP_STATUS } from "@learnhub/core";
import type { AuthenticatedUser } from "@learnhub/contracts";

/**
 * The slice of a logger this package needs.
 *
 * Structural rather than an import of `@learnhub/logger`, so that `@learnhub/auth` sits
 * below it in the dependency graph and any object with an `error` method — including a bare
 * `console` in a test — satisfies it.
 */
export type AuthLogger = {
  error: (message: string) => void;
};

/** Options for {@link createAuthMiddleware}. */
export type AuthMiddlewareOptions = {
  /**
   * Verifies an access token and returns its payload, or throws for anything invalid.
   *
   * Usually `accessTokens.verify` from `@learnhub/jwt`. Injected rather than built here so
   * that this package never touches a secret, and so a service can substitute a stub in
   * tests without minting real tokens.
   */
  verifyAccessToken: (token: string) => { data: AuthenticatedUser };

  /** Used only to report wiring mistakes — see `getAuthUser`. */
  logger: AuthLogger;
};

/** What {@link createAuthMiddleware} returns. */
export type AuthMiddleware = ReturnType<typeof createAuthMiddleware>;

/**
 * @description Pulls the token out of an `Authorization: Bearer <token>` header.
 *
 * Exported on its own because a gateway sometimes needs to inspect the header without
 * running the whole middleware.
 *
 * @param header - Raw `Authorization` header value, or `undefined` when absent.
 * @returns The token, or `null` for anything that is not exactly a scheme and a token.
 *
 * @example
 * ```ts
 * getBearerToken("Bearer abc.def.ghi"); // "abc.def.ghi"
 * getBearerToken("bearer abc.def.ghi"); // "abc.def.ghi" - scheme is case insensitive
 * getBearerToken("Basic dXNlcjpwYXNz");  // null
 * getBearerToken("abc.def.ghi");         // null - no scheme
 * getBearerToken(undefined);             // null
 * ```
 */
export const getBearerToken = (header: string | undefined): string | null => {
  if (!header) return null;

  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2) return null;

  const [scheme, token] = parts;
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") return null;

  return token;
};

/**
 * @description Builds the authentication middleware for one service.
 *
 * A factory rather than free functions: every service verifies tokens with its own secret
 * and logs through its own logger, and both arrive here as arguments. That is what lets
 * course-service authenticate the very tokens auth-service mints while holding only
 * `ACCESS_TOKEN_SECRET` — the refresh secret never leaves the service that owns sessions.
 *
 * All three returned middlewares are stateless: no database round trip, so a revoked
 * session's access token stays usable until it expires. Routes that cannot tolerate that
 * window should mount an additional session check of their own.
 *
 * @param options - Token verifier and logger for this service.
 * @returns `{ requireAuth, getAuthUser, requireRole }` bound to `options`.
 *
 * @example
 * ```ts
 * // apps/<service>/src/lib/auth.ts
 * export const { requireAuth, getAuthUser, requireRole } = createAuthMiddleware({
 *   verifyAccessToken: accessTokens.verify,
 *   logger,
 * });
 *
 * // apps/<service>/src/modules/course/course.route.ts
 * router.use(requireAuth);
 * router.delete("/:id", requireRole("ADMIN"), deleteCourse);
 * ```
 */
export const createAuthMiddleware = ({
  verifyAccessToken,
  logger,
}: AuthMiddlewareOptions) => {
  /**
   * @description Authenticates a request from its access token and attaches the caller to
   * `req.user`.
   *
   * @param req - Incoming request; its `Authorization` header is read.
   * @param _res - Unused — failures are thrown, not written here, so the error middleware
   * owns the response shape.
   * @param next - Called only on success.
   * @throws {ApiError} 401 when the header is missing, malformed, or carries a token that
   * fails verification.
   */
  const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
    const token = getBearerToken(req.get("authorization"));

    if (!token) {
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Authentication required",
      });
    }

    // No try/catch: `verifyAccessToken` already raises a 401 for a bad signature, an
    // expired token, or a payload that no longer matches the contract. Catching here would
    // only risk turning one of those into a 500.
    req.user = verifyAccessToken(token).data;

    next();
  };

  /**
   * @description Reads the authenticated caller off a request.
   *
   * A missing `req.user` here means the route was mounted without `requireAuth` rather than
   * anything the client did, so the cause is logged even though the client is told the
   * generic 401 — otherwise a wiring mistake looks like a client problem and gets debugged
   * from the wrong end.
   *
   * @param req - A request that has already passed through `requireAuth`.
   * @returns The authenticated caller.
   * @throws {ApiError} 401 when the route is not protected.
   */
  const getAuthUser = (req: Request): AuthenticatedUser => {
    if (!req.user) {
      logger.error(
        "getAuthUser() was called on a route that is not protected by requireAuth",
      );
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Authentication required",
      });
    }

    return req.user;
  };

  /**
   * @description Rejects a caller whose role is not in `allowed`.
   *
   * 403 rather than 401: the caller proved who they are, they are simply not permitted.
   * Mount after `requireAuth` — on its own it can only fail with the wiring 401 above.
   *
   * @param allowed - Roles permitted on the route. An empty list rejects everyone.
   * @returns Express middleware enforcing the check.
   * @throws {ApiError} 403 when the caller's role is not listed.
   */
  const requireRole =
    (...allowed: AuthenticatedUser["role"][]) =>
    (req: Request, _res: Response, next: NextFunction) => {
      const user = getAuthUser(req);

      if (!allowed.includes(user.role)) {
        fail({
          statusCode: HTTP_STATUS.FORBIDDEN,
          message: "Insufficient permissions",
        });
      }

      next();
    };

  return { requireAuth, getAuthUser, requireRole };
};
