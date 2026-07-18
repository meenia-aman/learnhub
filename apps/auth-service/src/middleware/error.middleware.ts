import type { NextFunction, Request, Response } from "express";
import { logger } from "../logger/logger.js";
import { envConfig } from "../config/env.config.js";
import { ErrorType } from "../types/error.types.js";

/**
 *@description Error Middleware with the custom error response type such as success,
 * statusCode, message , errors[], stack (Only send the error stack in case of development)
 * for debugging and also store the Error message and Error stack in the logger.
 */
export const errorMiddleware = (
  err: Error & {
    statusCode?: number;
    errors?: ErrorType[];
  },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";

  logger.error(`Error message ${message}. Error Stack ${err?.stack}`);

  res.status(statusCode).json({
    success: false,
    statusCode: statusCode,
    message: message,
    errors: err?.errors,
    stack: envConfig.NODE_ENV === "development" ? err.stack : undefined,
  });
};
