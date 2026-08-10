/**
 * @packageDocumentation
 * Framework-agnostic primitives shared by every LearnHub service: the error type that
 * carries an HTTP status, the helper that throws it, and the zod-to-API error adapter.
 *
 * Level 0 of the dependency graph — this package imports nothing from the workspace, knows
 * nothing about express, and never reads `process.env`. Anything added here must keep all
 * three properties true.
 */

export { ApiError, type ApiErrorInput } from "./errors/api.error.js";
export { fail } from "./errors/fail.js";
export { HTTP_STATUS, type HttpStatus } from "./errors/http.status.js";
export type { ErrorType } from "./types/error.types.js";
export { parseZodError } from "./zod/parse.zod.error.js";
