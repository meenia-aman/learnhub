import { registry } from "../../config/swagger.config.js";
import { commonResponses } from "../../docs/swagger.responses.js";
import { RegisterUserSchema } from "../../modules/auth/auth.schema.js";
import { UserRegisterResponseSchema } from "../../modules/auth/user.response.dto.js";
import { ApiSuccessResponseSchema } from "../../types/common.response.js";

registry.registerPath({
  method: "post",
  path: "/api/v1/auth/register",
  tags: ["Auth"],
  summary: "Register User",
  request: {
    body: {
      content: {
        "application/json": {
          schema: RegisterUserSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "User registered successfuly",
      content: {
        "application/json": {
          schema: ApiSuccessResponseSchema(UserRegisterResponseSchema),
        },
      },
    },
    ...commonResponses,
  },
});
