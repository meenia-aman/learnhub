import type { NextFunction, Request, Response } from "express";
import ApiResponse from "../utils/api.response.js";
import { asyncHandler } from "../utils/async.handler.js";
import { logger } from "../logger/logger.js";
import { verifyAccessToken } from "../modules/auth/auth.helper.js";
import type { AuthenticatedUser } from "../modules/auth/auth.types.js";
import { SessionRepository } from "../modules/session/session.repository.js";

const sessionRepository = new SessionRepository();

/**
 * @description Pulls the token out of an `Authorization: Bearer <token>` header.
 * Returns null for anything that is not exactly a scheme and a token.
 */
const getBearerToken = (header: string | undefined): string | null => {
  if (!header) return null;

  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2) return null;

  const [scheme, token] = parts;
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") return null;

  return token;
};

/**
 * @description Authenticates a request from its access token and attaches the caller to
 * `req.user`.
 *
 * Deliberately stateless — no database round trip. A revoked session's access token stays
 * usable until it expires (at most ACCESS_TOKEN_EXPIRES_IN); routes that cannot tolerate
 * that window should also mount `requireActiveSession`.
 */
export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const token = getBearerToken(req.get("authorization"));

  if (!token) {
    ApiResponse.error({
      statusCode: 401,
      message: "Authentication required",
    });
  }

  try {
    const { data } = verifyAccessToken(token);
    req.user = data;
  } catch {
    ApiResponse.error({
      statusCode: 401,
      message: "Invalid or expired access token",
    });
  }

  next();
};

/**
 * @description Rejects a request whose session has been revoked or has expired, at the cost
 * of one primary key lookup.
 *
 * Mounted only on the session routes, so that a user who has just logged out of every
 * device cannot keep listing or revoking sessions with an access token that has not
 * expired yet.
 */
export const requireActiveSession = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const user = getAuthUser(req);
    const session = await sessionRepository.findById(user.sessionId);

    if (!session || session.userId !== user.id) {
      ApiResponse.error({
        statusCode: 401,
        message: "Session not found",
      });
    }

    if (session.isRevoked) {
      ApiResponse.error({
        statusCode: 401,
        message: "Session has been revoked",
      });
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      ApiResponse.error({
        statusCode: 401,
        message: "Session has expired",
      });
    }

    next();
  },
);

/**
 * @description Reads the authenticated caller off a request.
 *
 * A missing `req.user` here means the route was mounted without `requireAuth` rather than
 * anything the client did, so the cause is logged even though the client is told the
 * generic 401 — otherwise a wiring mistake looks like a client problem.
 */
export const getAuthUser = (req: Request): AuthenticatedUser => {
  if (!req.user) {
    logger.error(
      "getAuthUser() was called on a route that is not protected by requireAuth",
    );
    ApiResponse.error({
      statusCode: 401,
      message: "Authentication required",
    });
  }

  return req.user;
};
