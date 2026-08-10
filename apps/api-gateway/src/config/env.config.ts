import { z } from "zod";
import {
  BaseEnvSchema,
  commaSeparatedList,
  defineEnv,
  optionalOf,
} from "@learnhub/config";

/**
 * @description The gateway's environment contract.
 *
 * Built on {@link BaseEnvSchema}, which supplies `NODE_ENV`, `PORT`, `SERVICE_NAME` and
 * `LOG_DIR`. Only the gateway-specific fields and this service's own defaults live here.
 */
const envSchema = BaseEnvSchema.extend({
  PORT: BaseEnvSchema.shape.PORT.default(3000),
  SERVICE_NAME: BaseEnvSchema.shape.SERVICE_NAME.default("api-gateway"),

  AUTH_SERVICE_URL: z.string().min(1, "AUTH_SERVICE_URL is required"),

  /**
   * Browser origins allowed to call the gateway with credentials, e.g. the Swagger UI on the
   * auth service and a local frontend dev server.
   *
   * Left unset the gateway reflects whatever origin asks, which is convenient in development
   * and unacceptable in production: `credentials: true` means a reflected origin can read
   * authenticated responses. The refinement below makes production set it explicitly.
   */
  CORS_ORIGIN: optionalOf(commaSeparatedList()),
});

const envSchemaWithCorsRules = envSchema.superRefine((env, ctx) => {
  // Refuse to boot rather than quietly reflecting every origin on a credentialed API.
  if (env.NODE_ENV === "production" && !env.CORS_ORIGIN) {
    ctx.addIssue({
      code: "custom",
      path: ["CORS_ORIGIN"],
      message:
        "CORS_ORIGIN must list the allowed browser origins in production, because the gateway allows credentialed requests",
    });
  }
});

/**
 * The validated environment. Importing this module loads `.env` and exits the process if
 * anything is missing or malformed, so every other module can treat these fields as present.
 */
export const envConfig = defineEnv(envSchemaWithCorsRules);

/** The shape of {@link envConfig}, for functions that take a slice of it. */
export type EnvConfig = typeof envConfig;
