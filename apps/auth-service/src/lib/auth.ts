import { createAuthMiddleware } from "@learnhub/auth";
import { accessTokens } from "./tokens.js";
import { logger } from "../logger.js";

/**
 * @description This service's authentication middleware, bound to its access-token secret
 * and its logger.
 *
 * Built once at module load and destructured so route files import the middleware directly
 * rather than a factory they would each have to call. Importing anything from here also
 * loads `@learnhub/auth`, which brings the `req.user` type augmentation with it.
 *
 * @see {@link file://./../middleware/auth.middleware.ts} for `requireActiveSession`, the
 * stateful companion that this service adds on top.
 */
export const { requireAuth, getAuthUser, requireRole } = createAuthMiddleware({
  verifyAccessToken: accessTokens.verify,
  logger,
});
