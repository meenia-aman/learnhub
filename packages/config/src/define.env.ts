import dotenv from "dotenv";
import type { ZodType } from "zod";
import { parseZodError } from "@learnhub/core";

/** Options for {@link defineEnv}. */
export type DefineEnvOptions = {
  /**
   * Skip `dotenv.config()`. Set this where the platform already injects the environment
   * (containers, CI, serverless) so a stray `.env` on disk cannot shadow it.
   *
   * @defaultValue true
   */
  loadDotenv?: boolean;

  /**
   * Path to the `.env` file, if it is not the default lookup from the working directory.
   */
  path?: string;
};

/**
 * @description Loads `.env`, validates `process.env` against `schema`, and returns the
 * parsed, fully typed result. Exits the process with code 1 on failure — a service with an
 * invalid configuration should not start half-working and fail later under load.
 *
 * Reports failures with `console.error` on purpose. This runs before a logger can exist:
 * the logger's own level and directory come out of this call, so a logger that needs
 * `NODE_ENV` cannot be the thing that tells you `NODE_ENV` is invalid. That inversion is the
 * import cycle this package exists to remove.
 *
 * Only field names and messages are printed. Neither `process.env` nor the parsed result is
 * ever logged, because both carry secrets.
 *
 * @typeParam T - The shape the schema produces.
 * @param schema - Any zod schema over the environment. `.extend()`, `.superRefine()` and
 * `.transform()` all work, since the parameter is a `ZodType` rather than a `ZodObject`.
 * @param options - See {@link DefineEnvOptions}.
 * @returns The validated environment.
 *
 * @example
 * ```ts
 * const schema = BaseEnvSchema.extend({
 *   PORT: BaseEnvSchema.shape.PORT.default(3002),
 *   DATABASE_URL: z.string().min(1),
 * });
 *
 * export const envConfig = defineEnv(schema);
 * ```
 */
export const defineEnv = <T>(
  schema: ZodType<T>,
  { loadDotenv = true, path }: DefineEnvOptions = {},
): T => {
  if (loadDotenv) dotenv.config({ path, quiet: true });

  const parsed = schema.safeParse(process.env);

  if (!parsed.success) {
    console.error("Invalid environment configuration:");
    for (const { field, message } of parseZodError(parsed.error)) {
      console.error(`  ${field}: ${message}`);
    }
    process.exit(1);
  }

  return parsed.data;
};
