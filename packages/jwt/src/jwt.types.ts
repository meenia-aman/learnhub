import type { StringValue } from "ms";

/** Everything one token family needs to sign and verify. */
export type TokenConfig = {
  /**
   * The HMAC signing key. Supplied by the application at startup — this package never reads
   * `process.env`, so a service can hold two independent secrets (access and refresh)
   * without the package knowing either exists.
   */
  secret: string;

  /** An `ms`-style duration, e.g. `"15m"` or `"7d"`. */
  expiresIn: StringValue;
};

/**
 * The one signing algorithm these services use.
 *
 * Pinned, and passed to `jwt.verify` as an allowlist rather than left to default: without
 * an explicit list a token can nominate its own `alg` header, which is the classic
 * `alg: "none"` / RS256-to-HS256 confusion attack.
 */
export const JWT_ALGORITHM = "HS256" as const;
