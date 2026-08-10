import { ROLES, type Role as ContractRole } from "@learnhub/contracts";
import { Role as PrismaRole } from "../generated/prisma/enums.js";

/** Compiles only when `A` is assignable to `B`. */
type Assert<A extends B, B> = A;

/**
 * Compile-time guard that the Prisma `Role` enum and the shared `ROLES` list still describe
 * the same set of values.
 *
 * `@learnhub/contracts` cannot import generated Prisma code — no other service has it — so
 * the two definitions are physically separate and could drift. These two assertions make
 * that drift a build failure here rather than a runtime failure in another service: adding
 * a role to schema.prisma without adding it to contracts (or the reverse) breaks one of
 * them. The template-literal form (`` `${PrismaRole}` ``) widens Prisma's const-object enum
 * to its string literal union so the two are comparable.
 *
 * Both are exported rather than local because `noUnusedLocals` reports an unused type alias
 * as TS6196 — a local-only assertion would fail the build it is meant to protect. They erase
 * completely at compile time, so exporting them costs nothing at runtime.
 */
export type PrismaCoversContract = Assert<ContractRole, `${PrismaRole}`>;

/** @see {@link PrismaCoversContract} — the same assertion in the opposite direction. */
export type ContractCoversPrisma = Assert<`${PrismaRole}`, ContractRole>;

/**
 * @description Narrows an arbitrary string to a role.
 *
 * @param value - The string to test.
 * @returns `true` when `value` is a known role, narrowing it at the call site.
 */
export const isRole = (value: string): value is ContractRole =>
  (ROLES as readonly string[]).includes(value);
