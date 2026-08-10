/**
 * @packageDocumentation
 * Winston logger factory shared by every LearnHub service.
 *
 * Level 1 of the dependency graph. It must never import `@learnhub/config` — configuration
 * depends on the logger being constructible without it, which is what keeps the two from
 * forming a cycle.
 */

export {
  createLogger,
  levelForEnv,
  type CreateLoggerOptions,
  type Logger,
  type LogLevel,
} from "./create.logger.js";
