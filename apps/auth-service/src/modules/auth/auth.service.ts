import { randomUUID } from "node:crypto";
import { fail, HTTP_STATUS } from "@learnhub/core";
import { comparePassword, hashPassword } from "./auth.helper.js";
import { accessTokens, refreshTokens } from "../../lib/tokens.js";
import {
  LoginUserSchemaType,
  RegisterUserSchemaType,
} from "./auth.schema.js";
import type { ClientInfo } from "@learnhub/contracts";
import { IUserRepository } from "./user.repository.interface.js";
import {
  getUserLoginResponse,
  getUserRegisterResponse,
  RefreshAccessTokenResponseSchemaType,
} from "./user.response.dto.js";
import { logger } from "../../logger.js";
import { ISessionRepository } from "../session/session.repository.interface.js";
import {
  getSessionExpiresAt,
  hashRefreshToken,
} from "../session/session.helper.js";
import { envConfig } from "../../config/env.config.js";

export class AuthService {
  constructor(
    private userRep: IUserRepository,
    private sessionRep: ISessionRepository,
  ) {}

  async register(data: RegisterUserSchemaType) {
    const existingUser = await this.userRep.findByEmail(data.email);

    if (existingUser) {
      fail({
        statusCode: HTTP_STATUS.BAD_REQUEST,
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
      fail({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: "Invalid credentials",
      });
    }

    if (!(await comparePassword(existingUser.passwordHash, data.password))) {
      fail({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: "Invalid credentials",
      });
    }

    /**
     * The session id is generated here rather than by the database so that both tokens can
     * carry it. The access token uses it to identify the current session when listing
     * devices; the refresh token uses it to find the row to rotate.
     */
    const sessionId = randomUUID();

    const accessToken = accessTokens.sign({
      id: existingUser.id,
      role: existingUser.role,
      email: existingUser.email,
      sessionId,
    });

    const refreshToken = refreshTokens.sign({
      userId: existingUser.id,
      sessionId,
      jti: randomUUID(),
    });

    /**
     * Trim to one below the cap before inserting, so the session created next lands exactly at
     * the limit. Running on every login also means a user left over the cap by a lowered
     * MAX_SESSIONS_PER_USER is brought back within it rather than staying over indefinitely.
     */
    const revokedCount = await this.sessionRep.revokeSurplusActive(
      existingUser.id,
      Math.max(envConfig.MAX_SESSIONS_PER_USER - 1, 0),
      "MAX_SESSIONS_EXCEEDED",
    );

    if (revokedCount > 0) {
      logger.info(
        `Revoked ${revokedCount} session(s) for user ${existingUser.id}: limit of ${envConfig.MAX_SESSIONS_PER_USER} reached`,
      );
    }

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
    const payload = refreshTokens.verify(token);

    const session = await this.sessionRep.findById(payload.sid);

    if (!session || session.userId !== payload.id) {
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Invalid or expired refresh token",
      });
    }

    if (session.isRevoked) {
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Session has been revoked",
      });
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.sessionRep.revokeById(
        session.id,
        session.userId,
        "SESSION_EXPIRED",
      );
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Session has expired",
      });
    }

    const user = await this.userRep.findById(session.userId);

    if (!user) {
      fail({
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: "No user found with provided token",
      });
    }

    const refreshToken = refreshTokens.sign({
      userId: user.id,
      sessionId: session.id,
      jti: randomUUID(),
    });

    const rotated = await this.sessionRep.rotate({
      id: session.id,
      userId: session.userId,
      currentRefreshTokenHash: hashRefreshToken(token),
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: getSessionExpiresAt(),
    });

    if (rotated !== 1) {
      await this.sessionRep.revokeById(
        session.id,
        session.userId,
        "ROTATION_CONFLICT",
      );
      logger.warn(
        `Refresh token rotation conflict on session ${session.id}; session revoked`,
      );
      fail({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: "Refresh token is no longer valid",
      });
    }

    const accessToken = accessTokens.sign({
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
}
