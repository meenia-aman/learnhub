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
import { SessionIdParamsSchemaType } from "./session.schema.js";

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
    const { sessionId } = req.params as SessionIdParamsSchemaType;

    const data = await sessionService.revokeSession(
      user.id,
      sessionId,
      user.sessionId,
    );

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
