/**
 * @packageDocumentation
 * Express authentication for every LearnHub service: bearer-token parsing, the middleware
 * that verifies an access token onto `req.user`, and the role guard built on top of it.
 *
 * Level 3 of the dependency graph — the only package that knows about both express and the
 * token contracts. It holds no secret and reads no environment: the verifier and the logger
 * are constructor arguments, so a service that must authenticate but must not mint tokens
 * (a gateway, course-service) can use this with an access-secret and nothing more.
 */

// Side-effect import: pulls in the `Express.Request` augmentation so that `req.user` is
// typed in every consumer that imports anything from this package. Without it the
// augmentation would only apply inside this package, where it is declared.
import "./express.augment.js";

export {
  createAuthMiddleware,
  getBearerToken,
  type AuthLogger,
  type AuthMiddleware,
  type AuthMiddlewareOptions,
} from "./create.auth.middleware.js";
