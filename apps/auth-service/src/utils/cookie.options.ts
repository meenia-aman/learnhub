import type { CookieOptions } from "express";
import ms from "ms";
import type { StringValue } from "ms";
import { envConfig } from "../config/env.config.js";

/**
 * @description Cookie settings for the refresh token, kept in one place because a cookie can
 * only be cleared by a response that repeats the exact attributes it was set with.
 */

export const REFRESH_TOKEN_COOKIE = "refreshToken";

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: envConfig.NODE_ENV === "production",
  sameSite: "strict",
};

export const getCookieOptions = (expiresIn: string): CookieOptions => {
  return {
    ...baseCookieOptions,
    maxAge: ms(expiresIn as StringValue),
  };
};

/**
 * @description Options for `res.clearCookie`. The browser only drops a cookie when the
 * clearing response matches its httpOnly/secure/sameSite/path attributes, so this is
 * deliberately `getCookieOptions` minus the lifetime.
 */
export const getClearCookieOptions = (): CookieOptions => {
  return { ...baseCookieOptions };
};

export const getRefreshTokenCookieOptions = (): CookieOptions => {
  return getCookieOptions(envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS);
};
