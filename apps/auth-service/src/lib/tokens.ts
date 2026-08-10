import type { StringValue } from "ms";
import {
  createAccessTokenService,
  createRefreshTokenService,
} from "@learnhub/jwt";
import { envConfig } from "../config/env.config.js";

/**
 * @description The one place in this service where token secrets meet `@learnhub/jwt`.
 *
 * Both services are built once at import time and shared, so the secrets are read exactly
 * once and no call site has the opportunity to pass the wrong one.
 *
 * The `as StringValue` casts are the seam between zod and `ms`: the env schema validates the
 * duration with a regex (`/^\d+[smhd]$/i`), which produces a plain `string`, while `ms` wants
 * its own template-literal type. The regex is the actual guarantee here.
 */
export const accessTokens = createAccessTokenService({
  secret: envConfig.ACCESS_TOKEN_SECRET,
  expiresIn: envConfig.ACCESS_TOKEN_EXPIRES_IN as StringValue,
});

/** @see {@link accessTokens} */
export const refreshTokens = createRefreshTokenService({
  secret: envConfig.REFRESH_TOKEN_SECRET,
  expiresIn: envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS as StringValue,
});
