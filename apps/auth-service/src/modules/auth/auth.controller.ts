import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async.handler.js";
import { UserRepository } from "./user.repository.js";
import { AuthService } from "./auth.service.js";
import ApiResponse from "../../utils/api.response.js";
import { getClientInfo } from "../../utils/client.info.js";
import {
  getClearCookieOptions,
  getRefreshTokenCookieOptions,
  REFRESH_TOKEN_COOKIE,
} from "../../utils/cookie.options.js";
import { SessionRepository } from "../session/session.repository.js";

const userRepository = new UserRepository();
const sessionRepository = new SessionRepository();
const authService = new AuthService(userRepository, sessionRepository);

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.register(req.body);

    ApiResponse.success({
      res,
      statusCode: 201,
      message: "User registered successfully",
      data,
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.login(req.body, getClientInfo(req));

    res.cookie(
      REFRESH_TOKEN_COOKIE,
      data.refreshToken,
      getRefreshTokenCookieOptions(),
    );

    ApiResponse.success({
      res,
      statusCode: 200,
      message: "User login successfully",
      data: data.data,
    });
  });

  refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refreshToken;

    try {
      const result = await authService.refreshAccessToken(refreshToken);

      res.cookie(
        REFRESH_TOKEN_COOKIE,
        result.refreshToken,
        getRefreshTokenCookieOptions(),
      );

      ApiResponse.success({
        res,
        statusCode: 200,
        message: "AccessToken refreshed successfully",
        data: result.data,
      });
    } catch (error) {
      /**
       * The cookie is no longer usable for any reason we reach here — revoked, expired,
       * rotated away, or issued before sessions existed. Drop it so the browser stops
       * replaying a dead credential on every subsequent request.
       */
      res.clearCookie(REFRESH_TOKEN_COOKIE, getClearCookieOptions());
      throw error;
    }
  });
}
