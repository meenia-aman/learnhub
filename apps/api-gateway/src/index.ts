import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createProxyMiddleware } from "http-proxy-middleware";
import { ApiError } from "@learnhub/core";
import { createErrorMiddleware } from "@learnhub/http/middleware";
import { envConfig } from "./config/env.config.js";
import { logger } from "./logger.js";

const app = express();

const PORT = envConfig.PORT;

/**
 * Node socket error codes mapped to the gateway status they warrant. A timeout is a 504; every
 * other connection failure means the upstream could not be reached at all, which is a 502.
 */
const UPSTREAM_ERROR_STATUS: Record<string, number> = {
  ETIMEDOUT: 504,
  ESOCKETTIMEDOUT: 504,
  ECONNREFUSED: 502,
  ECONNRESET: 502,
  EHOSTUNREACH: 502,
  ENETUNREACH: 502,
  ENOTFOUND: 502,
  EAI_AGAIN: 502,
};

app.use(helmet());

// Reflecting the caller's origin is the development default; production must enumerate the
// allowed origins, which env.config.ts enforces.
app.use(
  cors({
    origin: envConfig.CORS_ORIGIN ?? true,
    credentials: true,
  }),
);

// Registered before the proxy so the gateway answers it directly.
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Api Gateway",
    message: "Gateway working fine",
  });
});

/**
 * Deliberately mounted without a path prefix.
 *
 * `app.use("/api/v1/auth", proxy)` looks equivalent but is not: express strips the mount path
 * from `req.url` before the middleware runs, and http-proxy-middleware forwards `req.url`
 * verbatim. The auth service mounts its routes at the full `/api/v1/auth/...`, so the mounted
 * form forwards `/register` and earns a 404 — and no `pathRewrite` can undo it, because by
 * then the prefix is already gone. `pathFilter` selects the same requests while leaving
 * `req.url` whole.
 *
 * The filter is a single plain string, not a glob and not an array. A plain string is matched
 * as a prefix, which covers `/api/v1/auth/register` and `/api/v1/auth/sessions/:id` alike. Do
 * not mix a plain path and a glob in one array: http-proxy-middleware rejects that combination
 * and swallows the resulting error, so every request silently falls through to the 404 below
 * instead of being proxied.
 *
 * No body parser is registered anywhere above this line, and none should be: parsing the body
 * here consumes the stream the proxy needs to forward.
 */
app.use(
  createProxyMiddleware({
    target: envConfig.AUTH_SERVICE_URL,
    changeOrigin: true,
    pathFilter: "/api/v1/auth",
    on: {
      /**
       * This listener owns the response for proxy failures, and must.
       *
       * Registering it suppresses http-proxy-middleware's built-in handler, which would end the
       * response with a plain-text body and break the JSON error contract. Deferring to express
       * instead is not an option: when httpxy reports the failure through the `error` event
       * rather than by rejecting, the middleware's `await proxy.web()` never settles, so its
       * `next(err)` never runs and the client hangs until it times out. Writing here is the only
       * point that reliably terminates the request.
       */
      error: (err: Error & { code?: string }, req, res) => {
        const status = UPSTREAM_ERROR_STATUS[err.code ?? ""] ?? 502;
        const message =
          status === 504
            ? "Upstream service timed out"
            : "Upstream service unavailable";

        logger.error(
          `Proxy error for ${req.method} ${req.url}: ${err.code ?? "unknown"} ${err.message}`,
        );

        // The websocket upgrade path hands us a raw socket, which has no writeHead.
        if (!("writeHead" in res)) {
          res.destroy();
          return;
        }

        if (res.headersSent) {
          res.end();
          return;
        }

        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: false, statusCode: status, message }));
      },
    },
  }),
);

app.use(() => {
  throw new ApiError({ message: "Api Not Found", statusCode: 404 });
});

app.use(
  createErrorMiddleware({
    logger,
    includeStack: envConfig.NODE_ENV === "development",
  }),
);

app.listen(PORT, () => {
  logger.info(`[Api Gateway] is listening on port ${PORT}`);
});
