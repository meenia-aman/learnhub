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
