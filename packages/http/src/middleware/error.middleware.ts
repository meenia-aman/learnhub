import type { NextFunction, Request, Response } from "express";
import { ApiError, HTTP_STATUS, type ErrorType } from "@learnhub/core";

/**
 * The slice of a logger this middleware needs.
 *
 * Structurally typed rather than importing `Logger` from `@learnhub/logger`, so this package
 * stays below the logger in the dependency graph and a test can pass `{ error: vi.fn() }`.
 */
type ErrorLogger = { error: (message: string) => void };

/** Options for {@link createErrorMiddleware}. */
export type ErrorMiddlewareOptions = {
  logger: ErrorLogger;

  /**
   * Whether to return the stack trace to the client.
   *
   * Set from `NODE_ENV !== "production"`. A stack in a production response leaks file paths,
   * dependency versions, and internal structure to anyone who can trigger an error.
   */
  includeStack: boolean;
};

/**
 * @description Builds the terminal error handler: one JSON error shape for every failure.
 *
 * Mount it last, after all routes. Express identifies an error handler by its arity, so the
 * four parameters must stay even though `_req` and `_next` are unused.
 *
 * @param options - See {@link ErrorMiddlewareOptions}.
 * @returns An express error-handling middleware.
 *
 * @example
 * ```ts
 * app.use(createErrorMiddleware({
 *   logger,
 *   includeStack: envConfig.NODE_ENV !== "production",
 * }));
 * ```
 */
export const createErrorMiddleware = ({
  logger,
  includeStack,
}: ErrorMiddlewareOptions) => {
  return (
    err: Error & { statusCode?: number; errors?: ErrorType[] },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    /**
     * An `ApiError` carries a status the application chose deliberately. Anything else is an
     * unhandled throw — a bug — and must surface as a 500 rather than borrowing whatever
     * `statusCode` property happened to be on it.
     */
    const statusCode = ApiError.is(err)
      ? err.statusCode
      : (err.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR);

    const message = err.message || "Internal server error";

    logger.error(`Error message ${message}. Error Stack ${err?.stack}`);

    res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errors: err?.errors,
      stack: includeStack ? err.stack : undefined,
    });
  };
};
