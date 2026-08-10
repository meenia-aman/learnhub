/**
 * @packageDocumentation
 * Environment loading and validation.
 *
 * Level 1 of the dependency graph. It depends on `@learnhub/core` for the zod error adapter
 * but deliberately **not** on `@learnhub/logger`: validation runs before a logger can exist,
 * so failures are reported on `console.error`. Importing the logger here would recreate the
 * cycle this package was built to remove.
 */

export {
  BaseEnvSchema,
  NODE_ENVS,
  type BaseEnv,
  type NodeEnv,
} from "./base.env.schema.js";
export { defineEnv, type DefineEnvOptions } from "./define.env.js";
export { commaSeparatedList, optionalOf } from "./transforms.js";
