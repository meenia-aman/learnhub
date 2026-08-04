import { bearerAuth, registry } from "../../config/swagger.config.js";
import { RevokeSessionResponseSchema } from "../../modules/session/session.response.dto.js";
import { SessionIdParamsSchema } from "../../modules/session/session.schema.js";
import { ApiSuccessResponseSchema } from "../../types/common.response.js";
import { commonResponses } from "../swagger.responses.js";

registry.registerPath({
  method: "delete",
  path: "/api/v1/auth/sessions/{sessionId}",
  tags: ["Sessions"],
  summary: "Revoke a Session",
  description:
    "Revokes one session of the authenticated user, logging out that device. Responds with 404 if the session does not exist or belongs to another user. Revoking the current session also clears the refresh token cookie.",
  security: [{ [bearerAuth.name]: [] }],
  request: {
    params: SessionIdParamsSchema,
  },
  responses: {
    200: {
      description: "Session revoked successfully",
      content: {
        "application/json": {
          schema: ApiSuccessResponseSchema(RevokeSessionResponseSchema),
        },
      },
    },
    ...commonResponses,
  },
});
