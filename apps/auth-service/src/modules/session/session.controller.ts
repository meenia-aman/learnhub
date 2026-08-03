import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async.handler.js";
import ApiResponse from "../../utils/api.response.js";
import {
  getClearCookieOptions,
  REFRESH_TOKEN_COOKIE,
} from "../../utils/cookie.options.js";
import { getAuthUser } from "../../middleware/auth.middleware.js";
import { SessionRepository } from "./session.repository.js";
import { SessionService } from "./session.service.js";

const sessionRepository = new SessionRepository();
const sessionService = new SessionService(sessionRepository);

export class SessionController {
  listSessions = asyncHandler(async (req: Request, res: Response) => {
    const user = getAuthUser(req);

    const data = await sessionService.listActiveSessions(
      user.id,
      user.sessionId,
    );

    ApiResponse.success({
      res,
      statusCode: 200,
      message: "Sessions fetched successfully",
      data,
    });
  });

  revokeSession = asyncHandler(async (req: Request, res: Response) => {
    const user = getAuthUser(req);
    const sessionId = req.params.sessionId;

    /**
     * Belt and braces alongside the route's uuid validation. Express types a route param as
     * `string | string[] | undefined`, and Prisma silently drops a non-scalar or undefined
     * value out of a where clause — which would strip the id filter off the update and
     * revoke every session the user has.
     */
    if (typeof sessionId !== "string" || sessionId.length === 0) {
      ApiResponse.error({
        statusCode: 400,
        message: "sessionId is required",
      });
    }

    const data = await sessionService.revokeSession(
      user.id,
      sessionId,
      user.sessionId,
    );

    // Revoking your own session is a logout, so the now-useless cookie goes with it.
    if (data.isCurrent) {
      res.clearCookie(REFRESH_TOKEN_COOKIE, getClearCookieOptions());
    }

    ApiResponse.success({
      res,
      statusCode: 200,
      message: "Session revoked successfully",
      data,
    });
  });

  revokeAllSessions = asyncHandler(async (req: Request, res: Response) => {
    const user = getAuthUser(req);

    const data = await sessionService.revokeAllSessions(user.id);

    res.clearCookie(REFRESH_TOKEN_COOKIE, getClearCookieOptions());

    ApiResponse.success({
      res,
      statusCode: 200,
      message: "Logged out from all devices successfully",
      data,
    });
  });
}
