import { bearerAuth, registry } from "../../config/swagger.config.js";
import { RevokeAllSessionsResponseSchema } from "../../modules/session/session.response.dto.js";
import { ApiSuccessResponseSchema } from "../../types/common.response.js";
import { commonResponses } from "../swagger.responses.js";

registry.registerPath({
  method: "delete",
  path: "/api/v1/auth/sessions",
  tags: ["Sessions"],
  summary: "Logout From All Devices",
  description:
    "Revokes every active session of the authenticated user, including the current one, and clears the refresh token cookie.",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: {
      description: "Logged out from all devices successfully",
      content: {
        "application/json": {
          schema: ApiSuccessResponseSchema(RevokeAllSessionsResponseSchema),
        },
      },
    },
    ...commonResponses,
  },
});
