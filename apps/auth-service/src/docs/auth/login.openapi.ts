import { registry } from "../../config/swagger.config.js";
import { LoginUserSchema } from "../../modules/auth/auth.schema.js";
import { UserLoginResponseSchema } from "../../modules/auth/user.response.dto.js";
import { ApiSuccessResponseSchema } from "../../types/common.response.js";
import { commonResponses } from "../swagger.responses.js";

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/login",
  tags: ["Auth"],
  summary: "Login User",
  description:
    "Authenticates the user and opens a new session. A user may hold at most MAX_SESSIONS_PER_USER active sessions (default 5); logging in beyond that revokes the least-recently-active one instead of refusing the login, so this endpoint does not fail on the limit.",
  request: {
    body: {
      content: {
        "application/json": {
          schema: LoginUserSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "User login successfully",
      content: {
        "application/json": {
          schema: ApiSuccessResponseSchema(UserLoginResponseSchema),
        },
      },
    },
    ...commonResponses,
  },
});
