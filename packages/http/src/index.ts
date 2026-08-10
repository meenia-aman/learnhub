/**
 * @packageDocumentation
 * Express glue: the response envelope, the async wrapper, middleware, cookies, and request
 * helpers.
 *
 * Level 2 of the dependency graph. `express` is a **peer** dependency, so the app's copy is
 * the only one in the tree — two copies would give `Request` two incompatible type
 * identities and produce errors that look like nonsense.
 *
 * This root entry is deliberately narrow. Middleware, cookies and request helpers live
 * behind subpaths (`@learnhub/http/middleware`, `/cookies`, `/request`) so a consumer only
 * pays for the doors it opens.
 */

export { default as ApiResponse } from "./response/api.response.js";
export { asyncHandler } from "./response/async.handler.js";
