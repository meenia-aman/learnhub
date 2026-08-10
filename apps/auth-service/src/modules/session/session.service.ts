import { fail, HTTP_STATUS } from "@learnhub/core";
import { ISessionRepository } from "./session.repository.interface.js";
import {
  getSessionListResponse,
  RevokeAllSessionsResponseSchemaType,
  RevokeSessionResponseSchemaType,
  SessionListResponseSchemaType,
} from "./session.response.dto.js";

export class SessionService {
  constructor(private sessionRep: ISessionRepository) {}

  async listActiveSessions(
    userId: string,
    currentSessionId: string,
  ): Promise<SessionListResponseSchemaType> {
    const sessions = await this.sessionRep.findActiveByUserId(userId);

    return getSessionListResponse(sessions, currentSessionId);
  }

  /**
   * @description Revokes one of the caller's sessions.
   *
   * Ownership is enforced inside the update rather than by reading the row first, so there
   * is no window between the check and the write.
   */
  async revokeSession(
    userId: string,
    sessionId: string,
    currentSessionId: string,
  ): Promise<RevokeSessionResponseSchemaType> {
    const revoked = await this.sessionRep.revokeById(
      sessionId,
      userId,
      "USER_REVOKED",
    );

    if (revoked === 0) {
      fail({
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: "Session not found",
      });
    }

    return {
      sessionId,
      isCurrent: sessionId === currentSessionId,
    };
  }

  async revokeAllSessions(
    userId: string,
  ): Promise<RevokeAllSessionsResponseSchemaType> {
    const revokedCount = await this.sessionRep.revokeAllByUserId(
      userId,
      "USER_REVOKED_ALL",
    );

    return { revokedCount };
  }
}
