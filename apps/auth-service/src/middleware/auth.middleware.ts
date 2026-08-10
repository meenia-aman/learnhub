import type { NextFunction, Request, Response } from "express";
import { asyncHandler } from "@learnhub/http";
import { fail, HTTP_STATUS } from "@learnhub/core";
import { getAuthUser } from "../lib/auth.js";
import { SessionRepository } from "../modules/session/session.repository.js";

const sessionRepository = new SessionRepository();

/**
 * @description Rejects a request whose session has been revoked or has expired, at the cost
 * of one primary key lookup.
 *
 * The stateful half of authentication, and the reason it lives here rather than in
 * `@learnhub/auth`: it reads this service's `Session` table, which no other service can
 * see. `requireAuth` from `../lib/auth.js` is stateless by design, so an access token
 * outlives the session it was minted for by up to `ACCESS_TOKEN_EXPIRES_IN`.
 *
 * Mounted only on the session routes, so that a user who has just logged out of every
 * device cannot keep listing or revoking sessions with an access token that has not expired
 * yet. Mount it after `requireAuth` — it reads `req.user`.
 *
 * @throws {ApiError} 401 when the session is missing, belongs to another user, has been
 * revoked, or has expired.
 */
export const requireActiveSession = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const user = getAuthUser(req);
    const session = await sessionRepository.findById(user.sessionId);

    // Same 401 for "no such session" and "someone else's session": telling the two apart
    // would confirm that a session id exists.
    if (!session || session.userId !== user.id) {
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Session not found",
      });
    }

    if (session.isRevoked) {
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Session has been revoked",
      });
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Session has expired",
      });
    }

    next();
  },
);
