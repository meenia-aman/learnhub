import { registry } from "../../config/swagger.config.js";
import { RefreshAccessTokenResponseSchema } from "../../modules/auth/user.response.dto.js";
import { ApiSuccessResponseSchema } from "../../types/common.response.js";
import { commonResponses } from "../swagger.responses.js";

registry.registerPath({
  method: "get",
  path: "/api/v1/auth/refresh",
  tags: ["Auth"],
  summary: "Refresh Access Token",
  responses: {
    200: {
      description: "AccessToken refreshed successfully",
      content: {
        "application/json": {
          schema: ApiSuccessResponseSchema(RefreshAccessTokenResponseSchema),
        },
      },
    },
    ...commonResponses,
  },
});
