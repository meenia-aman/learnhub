import { Request, Response } from "express";
import { asyncHandler } from "../../utils/async.handler.js";
import { UserRepository } from "./user.repository.js";
import { AuthService } from "./auth.service.js";
import ApiResponse from "../../utils/api.response.js";
import { envConfig } from "../../config/env.config.js";
import { getCookieOptions } from "./auth.helper.js";
import { logger } from "../../logger/logger.js";

const userRepository = new UserRepository();
const authService = new AuthService(userRepository);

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
    const data = await authService.login(req.body);
    res.cookie(
      "refreshToken",
      data.refreshToken,
      getCookieOptions(envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS),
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
    logger.debug("Refresh Token " + refreshToken);

    const data = await authService.refreshAccessToken(refreshToken);

    ApiResponse.success({
      res,
      statusCode: 200,
      message: "AccessToken refreshed successfully",
      data,
    });
  });
}
