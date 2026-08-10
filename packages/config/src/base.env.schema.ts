import { z } from "zod";

/**
 * The deployment environments the services recognise.
 *
 * `"testing"` rather than `"test"` because both existing services already ship `.env` files
 * and deployment configs written against that spelling; renaming it here would turn a valid
 * environment into a boot failure.
 */
export const NODE_ENVS = ["development", "testing", "production"] as const;

/** Union of {@link NODE_ENVS}. */
export type NodeEnv = (typeof NODE_ENVS)[number];

/**
 * @description The environment variables every LearnHub service needs, regardless of what
 * else it does.
 *
 * Extend it rather than redeclaring these keys:
 *
 * ```ts
 * const schema = BaseEnvSchema.extend({ DATABASE_URL: z.string().url() });
 * ```
 *
 * `z.coerce.number()` is used for `PORT` because every value in `process.env` is a string;
 * without coercion the schema would reject a perfectly valid `PORT=4000`.
 */
export const BaseEnvSchema = z.object({
  NODE_ENV: z.enum(NODE_ENVS).default("development"),

  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .describe("TCP port the HTTP server listens on"),

  /** Identifies the service in log lines and in the OpenAPI document. */
  SERVICE_NAME: z.string().min(1),

  /** Directory for log files, relative to the process working directory. */
  LOG_DIR: z.string().min(1).default("logs"),
});

/** The shape produced by {@link BaseEnvSchema}. */
export type BaseEnv = z.infer<typeof BaseEnvSchema>;
