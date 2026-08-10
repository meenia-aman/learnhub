import { z } from "zod";

/**
 * @description Source of truth for user roles across every service.
 *
 * Must stay in step with the `Role` enum in `apps/auth-service/prisma/schema.prisma`. That
 * is enforced at compile time by `apps/auth-service/src/lib/role.bridge.ts` — this package
 * cannot import generated Prisma code, because no other service has it.
 */
export const ROLES = ["USER", "ADMIN", "TEACHER"] as const;

/** Zod schema over {@link ROLES}, for validating a role off the wire or out of a token. */
export const RoleSchema = z.enum(ROLES);

/** A single role. Structurally identical to Prisma's `Role`, verified by the role bridge. */
export type Role = (typeof ROLES)[number];
