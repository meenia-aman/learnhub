import { createLogger, levelForEnv } from "@learnhub/logger";
import { envConfig } from "./config/env.config.js";

/**
 * @description The auth service's logger.
 *
 * This module is the single place where configuration meets the logger factory. Keeping the
 * wiring here — rather than inside `@learnhub/logger` — is what lets the logger package stay
 * free of `process.env`, and what stops the import cycle this service used to have between
 * `env.config.ts` and `logger.ts`.
 */
export const logger = createLogger({
  serviceName: envConfig.SERVICE_NAME,
  level: levelForEnv(envConfig.NODE_ENV),
  logDir: envConfig.LOG_DIR,
});
