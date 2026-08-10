/**
 * @packageDocumentation
 * Signing and verification for the access/refresh token pair.
 *
 * Level 2 of the dependency graph: it builds on `@learnhub/core` (for `fail`) and
 * `@learnhub/contracts` (for the payload schemas), and knows nothing about express or the
 * environment. Secrets arrive as constructor arguments, never from `process.env`.
 */

export {
  createAccessTokenService,
  type AccessTokenService,
} from "./access.token.js";
export {
  createRefreshTokenService,
  type RefreshTokenClaims,
  type RefreshTokenService,
} from "./refresh.token.js";
export { JWT_ALGORITHM, type TokenConfig } from "./jwt.types.js";
