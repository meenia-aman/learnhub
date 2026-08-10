import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import { envConfig } from "./env.config.js";

export const registry = new OpenAPIRegistry();

/**
 * @description The bearer scheme protected routes are documented with. Reference it as
 * `security: [{ [bearerAuth.name]: [] }]` on a registered path.
 */
export const bearerAuth = registry.registerComponent(
  "securitySchemes",
  "bearerAuth",
  {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
  },
);

export const generateOpenApiDocument = (): ReturnType<
  OpenApiGeneratorV3["generateDocument"]
> => {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  const document = generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "LearnHub Auth Service",
      version: "1.0.0",
      description: "Authentication Service APIs",
    },
    /**
     * Bare origins, with no path suffix. Every registered path already carries the full
     * `/api/v1/auth/...` prefix, and swagger concatenates the two — appending the prefix here
     * as well would produce `/api/v1/auth/api/v1/auth/register`.
     *
     * The gateway is listed first so "Try it out" exercises the real request path by default.
     */
    servers: [
      {
        url: `${envConfig.GATEWAY_URL}`,
        description: "API Gateway",
      },
      {
        url: `${envConfig.BASE_URL}`,
        description: "Auth service (direct)",
      },
    ],
  });

  return document;
};
