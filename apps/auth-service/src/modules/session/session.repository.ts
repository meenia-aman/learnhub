import { prisma } from "../../lib/prisma.js";
import { ISessionRepository } from "./session.repository.interface.js";
import {
  CreateSessionInput,
  RevokeReason,
  RotateSessionInput,
  SafeSession,
} from "./session.types.js";

/**
 * @description Every Session column except `refreshTokenHash`. Applied to all reads so the
 * stored credential can never be leaked through a response, even by accident.
 */
const safeSessionSelect = {
  id: true,
  userId: true,
  deviceName: true,
  userAgent: true,
  ipAddress: true,
  expiresAt: true,
  isRevoked: true,
  revokedReason: true,
  lastActiveAt: true,
  createdAt: true,
  updatedAt: true,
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
      select: safeSessionSelect,
    });
  }

  async findById(id: string): Promise<SafeSession | null> {
    return prisma.session.findUnique({
      where: { id },
      select: safeSessionSelect,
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
      select: safeSessionSelect,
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

  async deleteExpired(): Promise<number> {
    const { count } = await prisma.session.deleteMany({
      where: {
        expiresAt: { lte: new Date() },
      },
    });

    return count;
  }
}
