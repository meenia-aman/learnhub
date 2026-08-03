import { randomUUID } from "node:crypto";
import ApiResponse from "../../utils/api.response.js";
import {
  comparePassword,
  createAccessToken,
  createRefreshToken,
  hashPassword,
  verifyRefreshToken,
} from "./auth.helper.js";
import {
  LoginUserSchemaType,
  RefreshTokenPayloadType,
  RegisterUserSchemaType,
} from "./auth.schema.js";
import { IUserRepository } from "./user.repository.interface.js";
import {
  getUserLoginResponse,
  getUserRegisterResponse,
  RefreshAccessTokenResponseSchemaType,
} from "./user.response.dto.js";
import { logger } from "../../logger/logger.js";
import { ISessionRepository } from "../session/session.repository.interface.js";
import {
  getSessionExpiresAt,
  hashRefreshToken,
} from "../session/session.helper.js";
import { ClientInfo } from "../session/session.types.js";

export class AuthService {
  constructor(
    private userRep: IUserRepository,
    private sessionRep: ISessionRepository,
  ) {}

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

  async login(data: LoginUserSchemaType, clientInfo: ClientInfo) {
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

    /**
     * The session id is generated here rather than by the database so that both tokens can
     * carry it. The access token uses it to identify the current session when listing
     * devices; the refresh token uses it to find the row to rotate.
     */
    const sessionId = randomUUID();

    const accessToken = createAccessToken({
      id: existingUser.id,
      role: existingUser.role,
      email: existingUser.email,
      sessionId,
    });

    const refreshToken = createRefreshToken({
      userId: existingUser.id,
      sessionId,
    });

    await this.sessionRep.create({
      id: sessionId,
      userId: existingUser.id,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: getSessionExpiresAt(),
      ...clientInfo,
    });

    return {
      data: getUserLoginResponse(existingUser, accessToken, sessionId),
      refreshToken: refreshToken,
    };
  }

  /**
   * @description Exchanges a refresh token for a new access token, rotating the refresh
   * token in the process.
   *
   * The presented token must belong to a session that still exists, still belongs to the
   * same user, and is neither revoked nor expired — which is what makes revoking a session
   * actually end it.
   */
  async refreshAccessToken(token: string) {
    const payload = this.parseRefreshToken(token);

    const session = await this.sessionRep.findById(payload.sid);

    if (!session || session.userId !== payload.id) {
      ApiResponse.error({
        statusCode: 401,
        message: "Invalid or expired refresh token",
      });
    }

    if (session.isRevoked) {
      ApiResponse.error({
        statusCode: 401,
        message: "Session has been revoked",
      });
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.sessionRep.revokeById(
        session.id,
        session.userId,
        "SESSION_EXPIRED",
      );
      ApiResponse.error({
        statusCode: 401,
        message: "Session has expired",
      });
    }

    const user = await this.userRep.findById(session.userId);

    if (!user) {
      ApiResponse.error({
        statusCode: 404,
        message: "No user found with provided token",
      });
    }

    const refreshToken = createRefreshToken({
      userId: user.id,
      sessionId: session.id,
    });

    const rotated = await this.sessionRep.rotate({
      id: session.id,
      userId: session.userId,
      currentRefreshTokenHash: hashRefreshToken(token),
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: getSessionExpiresAt(),
    });

    /**
     * The session was alive a moment ago, so a rotation that matched no row means the token
     * presented is not the one currently stored — either a replay of an already-rotated
     * token, or a second concurrent refresh. Only this session is revoked: without a record
     * of the previous hash the two cases are indistinguishable, and logging a user out of
     * every device over a benign double-refresh is the worse outcome.
     */
    if (rotated !== 1) {
      await this.sessionRep.revokeById(
        session.id,
        session.userId,
        "ROTATION_CONFLICT",
      );
      logger.warn(
        `Refresh token rotation conflict on session ${session.id}; session revoked`,
      );
      ApiResponse.error({
        statusCode: 401,
        message: "Refresh token is no longer valid",
      });
    }

    const accessToken = createAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
      sessionId: session.id,
    });

    const data: RefreshAccessTokenResponseSchemaType = {
      accessToken,
      sessionId: session.id,
    };

    return { data, refreshToken };
  }

  private parseRefreshToken(token: string): RefreshTokenPayloadType {
    try {
      return verifyRefreshToken(token);
    } catch {
      return ApiResponse.error({
        statusCode: 401,
        message: "Invalid or expired refresh token",
      });
    }
  }
}
