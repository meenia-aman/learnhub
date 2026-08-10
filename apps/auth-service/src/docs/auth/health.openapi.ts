import { registry } from "../../config/swagger.config.js";
import { z } from "zod";

const HealthResponseSchema = z.object({
  status: z.string().openapi({ example: "ok" }),
  service: z.string().openapi({ example: "auth-service" }),
  message: z.string().openapi({ example: "auth-service working fine" }),
});

registry.registerPath({
  method: "get",
  path: "/api/v1/auth/health",
  tags: ["Auth"],
  summary: "Auth Service Health Check",
  responses: {
    200: {
      description: "Auth Service is healthy",
      content: {
        "application/json": {
          schema: HealthResponseSchema,
        },
      },
    },
  },
});
