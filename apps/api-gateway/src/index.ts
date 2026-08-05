import express from "express";
import { envConfig } from "./config/env.config";
import { logger } from "./logger/logger";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

const PORT = envConfig.PORT;

app.use(
  "/api/v1/auth",
  createProxyMiddleware({
    target: envConfig.AUTH_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: {
      "^/api/v1/auth": "",
    },
  }),
);

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Api Gateway",
    message: "Gateway working fine",
  });
});

app.listen(PORT, () => {
  logger.info(`[Api Gateway] is listening on port ${PORT}`);
});
