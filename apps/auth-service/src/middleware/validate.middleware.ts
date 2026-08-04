import type { ZodType } from "zod";
import type { Request, Response, NextFunction } from "express";
import ApiResponse from "../utils/api.response.js";
import { parseZodError } from "../utils/zod.errorparser.js";

/**
 *@description Validate middleware take the zodSchema and validate the requested data,
 * by default it is selected to body and for other type like query and params we can pass another
 * variable name as type as validateType
 */

type validateType = "body" | "query" | "params" | "cookies";
export const validate =
  <T>(schema: ZodType<T>, type: validateType = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const data = req[type];
    const zodValidation = schema.safeParse(data);

    if (!zodValidation?.success) {
      const errors = parseZodError(zodValidation.error);

      ApiResponse.error({
        statusCode: 400,
        message: "Validation error",
        errors,
      });
    }
    req[type] = zodValidation.data;
    next();
  };
