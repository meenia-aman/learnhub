import { registry } from "../config/swagger.config.js";
import { commonResponses } from "./swagger.responses.js";

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/register",
  tags: ["Auth"],
  summary: "Register User",
  request: {
    body: {
      content: {
        // "application/json": {},
      },
    },
  },
  responses: {
    201: {
      description: "User registered successfully",
      content: {},
    },
    ...commonResponses,
  },
});
