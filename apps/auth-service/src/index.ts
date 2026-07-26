import "./docs/openapi.ts";
import "./docs/index.js";

import express from "express";
import { envConfig } from "./config/env.config.js";
import { logger } from "./logger/logger.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import ApiError from "./utils/api.error.js";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import swaggerui from "swagger-ui-express";
import { generateOpenApiDocument } from "./config/swagger.config.js";
import cors from "cors";
import router from "./routes/route.js";

const PORT = envConfig.PORT;

const app = express();

const document = generateOpenApiDocument();

app.use(helmet());

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(cookieParser());
app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use("/docs", swaggerui.serve, swaggerui.setup(document));

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: `${envConfig.SERVICE_NAME}`,
    message: `${envConfig.SERVICE_NAME} working fine`,
  });
});

app.use("/api", router);

app.use(() => {
  throw new ApiError({ message: "Api Not Found", statusCode: 404 });
});

app.use(errorMiddleware);

app.listen(PORT, () => {
  logger.info(`[${envConfig.BASE_URL}] listening on port: ${PORT}`);
});
