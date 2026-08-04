import type { NextFunction, Request, Response } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { envConfig } from "../config/env.config.js";

const DOCS_REALM = "LearnHub API Docs";

/**
 * @description Constant time string comparison.
 *
 * The values are digested first so the buffers are always the same length: timingSafeEqual
 * throws on a length mismatch, and returning early on that would leak the length of the
 * configured credential.
 */
const safeEqual = (a: string, b: string): boolean => {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();

  return timingSafeEqual(left, right);
};

const parseBasicCredentials = (
  header: string | undefined,
): { username: string; password: string } | null => {
  if (!header) return null;

  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2) return null;

  const [scheme, encoded] = parts;
  if (!scheme || !encoded || scheme.toLowerCase() !== "basic") return null;

  const decoded = Buffer.from(encoded, "base64").toString("utf8");
  const separator = decoded.indexOf(":");
  if (separator === -1) return null;

  return {
    username: decoded.slice(0, separator),
    password: decoded.slice(separator + 1),
  };
};

/**
 * @description Puts the Swagger UI behind HTTP Basic auth when DOCS_USERNAME and
 * DOCS_PASSWORD are configured.
 *
 * With no credentials configured the docs are served openly, which env validation only
 * permits outside production — in production the service refuses to boot with the docs
 * enabled and no credentials set.
 */
export const protectDocs = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const username = envConfig.DOCS_USERNAME;
  const password = envConfig.DOCS_PASSWORD;

  if (!username || !password) {
    next();
    return;
  }

  const credentials = parseBasicCredentials(req.get("authorization"));

  // Both comparisons are evaluated before the result is reduced, so a wrong username costs
  // the same as a wrong password.
  const isAuthorized =
    credentials !== null &&
    [
      safeEqual(credentials.username, username),
      safeEqual(credentials.password, password),
    ].every(Boolean);

  if (!isAuthorized) {
    res
      .status(401)
      .set("WWW-Authenticate", `Basic realm="${DOCS_REALM}", charset="UTF-8"`)
      .json({
        success: false,
        statusCode: 401,
        message: "Authentication required",
      });
    return;
  }

  next();
};
