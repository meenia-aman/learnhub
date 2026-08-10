import { z } from "zod";
import { BaseEnvSchema, defineEnv } from "@learnhub/config";

/**
 * @description The auth service's environment contract.
 *
 * Built on {@link BaseEnvSchema}, which supplies `NODE_ENV`, `PORT`, `SERVICE_NAME` and
 * `LOG_DIR`.
 **/
const envSchema = BaseEnvSchema.extend({
  PORT: BaseEnvSchema.shape.PORT.default(3002),
  SERVICE_NAME: BaseEnvSchema.shape.SERVICE_NAME.default("auth-service"),

  BASE_URL: z.string().min(1, "Base url is required"),
  DATABASE_URL: z.string().min(1, "Database url is required"),

  /**
   * Origin of the API gateway, offered alongside {@link BASE_URL} in the Swagger `servers`
   * list so the docs can exercise a request through the gateway rather than only against
   * this service directly.
   */
  GATEWAY_URL: z.string().min(1).default("http://localhost:3000"),

  ACCESS_TOKEN_SECRET: z
    .string()
    .min(32, "ACCESS_TOKEN_SECRET must be at least 32 characters"),
  REFRESH_TOKEN_SECRET: z
    .string()
    .min(32, "REFRESH_TOKEN_SECRET must be at least 32 characters"),

  ACCESS_TOKEN_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/i)
    .default("15m"),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z
    .string()
    .regex(/^\d+[smhd]$/i)
    .default("7d"),

  MAX_SESSIONS_PER_USER: z.coerce
    .number({ error: "Max sessions per user must be a number" })
    .int()
    .min(1)
    .default(5),

  /**
   * Swagger UI exposes the whole API surface, so it is opt-in outside development.
   * Leave unset to get the safe default: served in development, absent in production.
   */
  DOCS_ENABLED: z.stringbool().optional(),
  DOCS_USERNAME: z.string().min(1).optional(),
  DOCS_PASSWORD: z.string().min(1).optional(),
});

/**
 * @description Resolves the effective docs flag.
 *
 * Split out because it is needed twice — once inside the refinement that guards production,
 * and once in the transform that writes the resolved value back onto the config.
 */
const resolveDocsEnabled = (env: {
  DOCS_ENABLED?: boolean | undefined;
  NODE_ENV: string;
}): boolean => env.DOCS_ENABLED ?? env.NODE_ENV !== "production";

const envSchemaWithDocsRules = envSchema
  .superRefine((env, ctx) => {
    // Refuse to boot rather than quietly publishing the docs to the internet.
    if (
      resolveDocsEnabled(env) &&
      env.NODE_ENV === "production" &&
      !(env.DOCS_USERNAME && env.DOCS_PASSWORD)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["DOCS_ENABLED"],
        message:
          "DOCS_USERNAME and DOCS_PASSWORD are required to enable the API docs in production",
      });
    }
  })
  .transform((env) => ({
    ...env,
    DOCS_ENABLED: resolveDocsEnabled(env),
  }));

/**
 * The validated environment. Importing this module loads `.env` and exits the process if
 * anything is missing or malformed, so every other module can treat these fields as present.
 */
export const envConfig = defineEnv(envSchemaWithDocsRules);

/** The shape of {@link envConfig}, for functions that take a slice of it. */
export type EnvConfig = typeof envConfig;
