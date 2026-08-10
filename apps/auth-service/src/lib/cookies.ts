import type { StringValue } from "ms";
import { createCookieOptions } from "@learnhub/http/cookies";
import { envConfig } from "../config/env.config.js";

const cookies = createCookieOptions({
  secure: envConfig.NODE_ENV === "production",
});

/**
 * @description Options for setting the refresh-token cookie.
 *
 * The `as StringValue` cast is the seam between zod and `ms`: the env schema validates the
 * duration with a regex, which produces a plain `string`, while `ms` wants its own
 * template-literal type.
 *
 * @returns Cookie options including a `maxAge` matching the refresh token's lifetime.
 */
export const getRefreshTokenCookieOptions = () =>
  cookies.withMaxAge(envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS as StringValue);

/**
 * @description Options for clearing the refresh-token cookie. Must match the attributes it
 * was set with, or the browser keeps it.
 */
export const getClearCookieOptions = cookies.forClearing;

export { REFRESH_TOKEN_COOKIE } from "@learnhub/http/cookies";
