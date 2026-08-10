import { z } from "zod";

/**
 * @description A schema for an env var holding a comma-separated list, e.g.
 * `CORS_ORIGIN=http://a.com,http://b.com`.
 *
 * Trims each entry and drops empties, so a trailing comma or a stray space does not produce
 * an origin of `""` that silently matches nothing.
 *
 * @param options.min - Minimum number of entries required after filtering. Defaults to 1.
 * @returns A zod schema producing `string[]`.
 *
 * @example
 * ```ts
 * const schema = BaseEnvSchema.extend({ CORS_ORIGIN: commaSeparatedList() });
 * // "http://a.com, http://b.com," -> ["http://a.com", "http://b.com"]
 * ```
 */
export const commaSeparatedList = ({ min = 1 }: { min?: number } = {}) =>
  z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    )
    .refine((entries) => entries.length >= min, {
      message: `Expected at least ${min} comma-separated value(s)`,
    });

/**
 * @description Makes a schema optional while treating an empty string as absent.
 *
 * Necessary because a `.env` line like `SENTRY_DSN=` yields `""`, not `undefined` — so a
 * plain `.optional()` would hand the value through and fail a `.url()` check further down.
 *
 * @param schema - The schema to apply when a non-empty value is present.
 * @returns A schema producing `T | undefined`.
 *
 * @example
 * ```ts
 * const schema = BaseEnvSchema.extend({ SENTRY_DSN: optionalOf(z.string().url()) });
 * ```
 */
export const optionalOf = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );
