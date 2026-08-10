import { z } from "zod";

/** One field-level validation failure, as it appears in an error response's `errors` array. */
export const ValidationErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});

/**
 * @description The envelope every failed request returns.
 *
 * `stack` is only ever populated outside production — see the error middleware.
 */
export const ApiErrorResponseSchema = z.object({
  success: z.literal(false),
  statusCode: z.number(),
  message: z.string(),
  errors: z.array(ValidationErrorSchema).optional(),
  stack: z.string().optional(),
});

/**
 * @description Builds the envelope a successful request returns, wrapped around `dataSchema`.
 *
 * A function rather than a generic object because the `data` field differs per endpoint and
 * the OpenAPI document needs the concrete shape, not `unknown`.
 *
 * @typeParam T - Schema describing the endpoint's `data` payload.
 * @param dataSchema - The schema to place at `data`.
 * @returns A schema for the full success envelope.
 *
 * @example
 * ```ts
 * const LoginResponse = ApiSuccessResponseSchema(z.object({ accessToken: z.string() }));
 * ```
 */
export const ApiSuccessResponseSchema = <T extends z.ZodTypeAny>(
  dataSchema: T,
) =>
  z.object({
    success: z.literal(true),
    statusCode: z.number(),
    message: z.string(),
    data: dataSchema,
  });
