import ApiResponse from "../../utils/api.response.js";
import {
  comparePassword,
  createAccessToken,
  createRefreshToken,
  hashPassword,
  verifyRefreshToken,
} from "./auth.helper.js";
import { LoginUserSchemaType, RegisterUserSchemaType } from "./auth.schema.js";
import { IUserRepository } from "./user.repository.interface.js";
import {
  getUserLoginResponse,
  getUserRegisterResponse,
  RefreshAccessTokenResponseSchemaType,
} from "./user.response.dto.js";
import { logger } from "../../logger/logger.js";

export class AuthService {
  constructor(private userRep: IUserRepository) {}

  async register(data: RegisterUserSchemaType) {
    const existingUser = await this.userRep.findByEmail(data.email);

    if (existingUser) {
      ApiResponse.error({
        statusCode: 400,
        message: "User with this email already exists",
      });
    }

    const hashedPassword = await hashPassword(data.password);

    const user = await this.userRep.create({
      name: data.name,
      email: data.email,
      passwordHash: hashedPassword,
    });

    return getUserRegisterResponse(user);
  }

  async login(data: LoginUserSchemaType) {
    const existingUser = await this.userRep.findByEmail(data.email);
    if (!existingUser) {
      ApiResponse.error({
        statusCode: 400,
        message: "Invalid credentials",
      });
    }

    if (!(await comparePassword(existingUser.passwordHash, data.password))) {
      ApiResponse.error({
        statusCode: 400,
        message: "Invalid credentials",
      });
    }

    const accessToken = createAccessToken({
      id: existingUser.id,
      role: existingUser.role,
      email: existingUser.email,
    });

    const refreshToken = createRefreshToken(existingUser.id);
    return {
      data: getUserLoginResponse(existingUser, accessToken),
      refreshToken: refreshToken,
    };
  }

  async refreshAccessToken(token: string) {
    let decodedData;
    try {
      decodedData = VerifyRefreshToken(token);
    } catch {
      ApiResponse.error({
        statusCode: 401,
        message: "Invalid refresh token",
      });
    }
    logger.debug(decodedData);
    if (!decodedData || typeof decodedData === "string") {
      ApiResponse.error({
        statusCode: 401,
        message: "Invalid or Expired refresh token",
      });
    }

    const userId = decodedData.id;
    logger.debug("UserId " + userId);

    const user = await this.userRep.findById(userId);

    if (!user) {
      ApiResponse.error({
        statusCode: 404,
        message: "No user found with provided token",
      });
    }

    const accessToken = createAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const data: RefreshAccessTokenResponseSchemaType = {
      accessToken,
    };

    return data;
  }
}
