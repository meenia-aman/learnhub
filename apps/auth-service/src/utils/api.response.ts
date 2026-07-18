import type { Response } from "express";
import ApiError from "./api.error.js";

/**
 * @description A utility class to ensure consistent response structure across the API, including status code,
 * success indicator, message, and optional data payload. It provides a method to send
 * the formatted response to the client using the Express Response object.
 */

type Meta = Record<string, unknown>;

interface SuccessOptions<T> {
  res: Response;
  message: string;
  data?: T;
  statusCode?: number; // Optional, defaults to 200
  meta?: Meta; // Optional pagination/metadata
}

export default class ApiResponse<T = unknown> {
  statusCode: number;
  message: string;
  data: T | null;
  success: boolean;
  meta?: Meta;

  constructor({
    statusCode,
    message,
    data = null,
    meta,
  }: {
    statusCode: number;
    message: string;
    data?: T | null;
    meta?: Meta;
  }) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    this.meta = meta;
  }

  /**
   * @description Sends the standardized response to the client using the Express Response.
   * The response is formatted as JSON with statusCode, success, message, and data properties.
   *
   * @param  res - The Express Response object used to send the response.
   * @returns  The Express Response object with the JSON response sent.
   */

  static success<T>({
    res,
    message,
    data,
    statusCode = 200,
    meta,
  }: SuccessOptions<T>) {
    const response = new ApiResponse({ statusCode, message, data, meta });

    return res.status(statusCode).json({
      success: response.success,
      statusCode: response.statusCode,
      message: response.message,
      ...(data !== undefined && { data }),
      ...(meta && { meta: response.meta }),
    });
  }

  static error({
    statusCode,
    message,
    errors = [],
  }: {
    statusCode: number;
    message: string;
    errors?: any[];
  }): never {
    throw new ApiError({ statusCode, message, errors });
  }
}
