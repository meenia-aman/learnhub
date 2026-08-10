/**
 * @packageDocumentation
 * Types and schemas that cross a service boundary.
 *
 * Level 0 of the dependency graph, alongside `@learnhub/core`. Separate from it because
 * these change when the *product* changes, while core changes almost never — and because
 * nothing here may ever import generated Prisma code, which only auth-service has.
 */

export { ROLES, RoleSchema, type Role } from "./role.js";
export {
  AccessTokenPayloadSchema,
  RefreshTokenPayloadSchema,
  type AccessTokenPayload,
  type RefreshTokenPayload,
} from "./token.schema.js";
export type { AuthenticatedUser, ClientInfo } from "./user.js";
export {
  ApiErrorResponseSchema,
  ApiSuccessResponseSchema,
  ValidationErrorSchema,
} from "./response.schema.js";
