import { bearerAuth, registry } from "../../config/swagger.config.js";
import { SessionListResponseSchema } from "../../modules/session/session.response.dto.js";
import { ApiSuccessResponseSchema } from "../../types/common.response.js";
import { commonResponses } from "../swagger.responses.js";

registry.registerPath({
  method: "get",
  path: "/api/v1/auth/sessions",
  tags: ["Sessions"],
  summary: "List Active Sessions",
  description:
    "Returns every session of the authenticated user that has not been revoked and has not expired. The session the request was made from is flagged with isCurrent.",
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: {
      description: "Sessions fetched successfully",
      content: {
        "application/json": {
          schema: ApiSuccessResponseSchema(SessionListResponseSchema),
        },
      },
    },
    ...commonResponses,
  },
});
