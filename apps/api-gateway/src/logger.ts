import { createLogger, levelForEnv } from "@learnhub/logger";
import { envConfig } from "./config/env.config.js";

/**
 * @description The gateway's logger.
 *
 * Mirrors `apps/auth-service/src/logger.ts`: the factory lives in `@learnhub/logger`, and
 * this module is the only place that hands it configuration.
 */
export const logger = createLogger({
  serviceName: envConfig.SERVICE_NAME,
  level: levelForEnv(envConfig.NODE_ENV),
  logDir: envConfig.LOG_DIR,
});
