import z from "zod";
import { parseZodError } from "../utils/zod.errorparser.js";

import dotenv from "dotenv";
import { logger } from "../logger/logger.js";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "testing", "production"])
    .default("development"),
  PORT: z.coerce
    .number({
      error: "Port number must be a number",
    })
    .min(1)
    .max(65535)
    .default(3002),
  BASE_URL: z.string().min(1, "Base url is required"),
  DATABASE_URL: z.string().min(1, "Database url is required"),
  SERVICE_NAME: z.string().default("auth-service"),
  ACCESS_TOKEN_SECRET: z.string().min(1, "AccessToken is required"),
  REFRESH_TOKEN_SECRET: z.string().min(1, "AccessToken is required"),
  // Case insensitive so the defaults below satisfy their own rule — zod short circuits
  // validation for a default, so a mismatch here would only surface once someone set the
  // variable explicitly.
  ACCESS_TOKEN_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/i)
    .default("15m"),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z
    .string()
    .regex(/^\d+[smhd]$/i)
    .default("7d"),
  MAX_SESSIONS_PER_USER: z.coerce
    .number({
      error: "Max sessions per user must be a number",
    })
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

dotenv.config();
const parsed = envSchemaWithDocsRules.safeParse(process.env);
console.debug(parsed);

if (!parsed.success) {
  const formattedError = parseZodError(parsed.error);
  console.error({
    message: "Invalid environment configuration",
    errors: formattedError,
  });
  process.exit(1);
}

export const envConfig = parsed.data;
