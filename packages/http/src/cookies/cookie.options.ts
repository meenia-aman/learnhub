import type { CookieOptions } from "express";
import ms, { type StringValue } from "ms";

/** The cookie name the refresh token is stored under. */
export const REFRESH_TOKEN_COOKIE = "refreshToken";

/** Options for {@link createCookieOptions}. */
export type CookieFactoryOptions = {
  /**
   * Set from `NODE_ENV === "production"`.
   *
   * A `secure` cookie is never sent over plain http, so hardcoding `true` would break local
   * development and hardcoding `false` would ship the refresh token in the clear.
   */
  secure: boolean;

  /**
   * @defaultValue "strict" — the refresh token is only ever used by a same-site call to
   * `/refresh`, so there is no reason to send it on cross-site navigations.
   */
  sameSite?: CookieOptions["sameSite"];

  /** @defaultValue "/" */
  path?: string;
};

/**
 * @description Builds the cookie settings for the refresh token.
 *
 * Kept in one place because a browser only drops a cookie when the clearing response repeats
 * the exact attributes it was set with — so the "set" and "clear" option sets have to be
 * derived from one another rather than written twice.
 *
 * `httpOnly` is not configurable: a token readable by `document.cookie` is a token any XSS
 * on the page can exfiltrate.
 *
 * @param options - See {@link CookieFactoryOptions}.
 * @returns `{ withMaxAge, forClearing }`.
 *
 * @example
 * ```ts
 * const cookies = createCookieOptions({ secure: envConfig.NODE_ENV === "production" });
 * res.cookie(REFRESH_TOKEN_COOKIE, token, cookies.withMaxAge("7d"));
 * res.clearCookie(REFRESH_TOKEN_COOKIE, cookies.forClearing());
 * ```
 */
export const createCookieOptions = ({
  secure,
  sameSite = "strict",
  path = "/",
}: CookieFactoryOptions) => {
  const base: CookieOptions = { httpOnly: true, secure, sameSite, path };

  /**
   * @description Options for setting the cookie.
   *
   * @param expiresIn - An `ms`-style duration, e.g. `"7d"`.
   * @returns The base attributes plus a `maxAge` in milliseconds.
   */
  const withMaxAge = (expiresIn: StringValue): CookieOptions => ({
    ...base,
    maxAge: ms(expiresIn),
  });

  /**
   * @description Options for `res.clearCookie` — deliberately {@link withMaxAge} minus the
   * lifetime, so the attributes match and the browser actually drops the cookie.
   *
   * @returns The base attributes.
   */
  const forClearing = (): CookieOptions => ({ ...base });

  return { withMaxAge, forClearing };
};

/** The object {@link createCookieOptions} returns. */
export type CookieOptionsFactory = ReturnType<typeof createCookieOptions>;
