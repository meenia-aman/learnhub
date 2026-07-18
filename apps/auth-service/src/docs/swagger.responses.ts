import { ApiErrorResponseSchema } from "../types/common.response.js";

export const commonResponses = {
  400: {
    description: "Bad Request",
    content: {
      "application/json": {
        schema: ApiErrorResponseSchema,
      },
    },
  },

  401: {
    description: "Unauthorized",
    content: {
      "application/json": {
        schema: ApiErrorResponseSchema,
      },
    },
  },

  403: {
    description: "Forbidden",
    content: {
      "application/json": {
        schema: ApiErrorResponseSchema,
      },
    },
  },

  404: {
    description: "Not Found",
    content: {
      "application/json": {
        schema: ApiErrorResponseSchema,
      },
    },
  },

  500: {
    description: "Internal Server Error",
    content: {
      "application/json": {
        schema: ApiErrorResponseSchema,
      },
    },
  },
};
