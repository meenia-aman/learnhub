import { prisma } from "../../lib/prisma.js";
import { ISessionRepository } from "./session.repository.interface.js";
import {
  CreateSessionInput,
  RevokeReason,
  RotateSessionInput,
  SafeSession,
} from "./session.types.js";

/**
 * @description Exclude `refreshTokenHash` from all session reads so the sensitive credential
 * is never leaked into response DTOs or service layers.
 */
const safeSessionOmit = {
  refreshTokenHash: true,
} as const;

export class SessionRepository implements ISessionRepository {
  async create(data: CreateSessionInput): Promise<SafeSession> {
    return prisma.session.create({
      data: {
        id: data.id,
        userId: data.userId,
        refreshTokenHash: data.refreshTokenHash,
        expiresAt: data.expiresAt,
        deviceName: data.deviceName,
        userAgent: data.userAgent,
        ipAddress: data.ipAddress,
        lastActiveAt: new Date(),
      },
      omit: safeSessionOmit,
    });
  }

  async findById(id: string): Promise<SafeSession | null> {
    return prisma.session.findUnique({
      where: { id },
      omit: safeSessionOmit,
    });
  }

  async findActiveByUserId(userId: string): Promise<SafeSession[]> {
    return prisma.session.findMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: [
        { lastActiveAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      omit: safeSessionOmit,
    });
  }

  async rotate(data: RotateSessionInput): Promise<number> {
    /**
     * The old hash is part of the WHERE clause, so the check and the swap happen in a single
     * statement. Two concurrent refreshes carrying the same token therefore cannot both
     * succeed — the loser updates 0 rows instead of silently overwriting the winner.
     */
    const { count } = await prisma.session.updateMany({
      where: {
        id: data.id,
        userId: data.userId,
        refreshTokenHash: data.currentRefreshTokenHash,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      data: {
        refreshTokenHash: data.refreshTokenHash,
        expiresAt: data.expiresAt,
        lastActiveAt: new Date(),
      },
    });

    return count;
  }

  async revokeById(
    id: string,
    userId: string,
    reason: RevokeReason,
  ): Promise<number> {
    const { count } = await prisma.session.updateMany({
      where: {
        id,
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      data: {
        isRevoked: true,
        revokedReason: reason,
      },
    });

    return count;
  }

  async revokeAllByUserId(
    userId: string,
    reason: RevokeReason,
  ): Promise<number> {
    const { count } = await prisma.session.updateMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      data: {
        isRevoked: true,
        revokedReason: reason,
      },
    });

    return count;
  }

  async revokeSurplusActive(
    userId: string,
    keep: number,
    reason: RevokeReason,
  ): Promise<number> {
    /**
     * Same "active" predicate and ordering as findActiveByUserId — the two must agree on which
     * sessions count, or the limit would be enforced against a different set than the one the
     * user is shown. `lastActiveAt` leads the ordering so a long-lived session still in daily
     * use outranks one created more recently and never touched since.
     */
    const surplus = await prisma.session.findMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: [
        { lastActiveAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      skip: keep,
      select: { id: true },
    });

    if (surplus.length === 0) return 0;

    // `isRevoked: false` is repeated here so a concurrent revoke of the same row between the
    // two statements is a no-op rather than an overwrite of the reason it recorded.
    const { count } = await prisma.session.updateMany({
      where: {
        id: { in: surplus.map((session) => session.id) },
        userId,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
        revokedReason: reason,
      },
    });

    return count;
  }

  async deleteExpired(): Promise<number> {
    const { count } = await prisma.session.deleteMany({
      where: {
        expiresAt: { lte: new Date() },
      },
    });

    return count;
  }
}
