import { ZodError } from "zod";
import { ErrorType } from "../middleware/error.middleware.js";

/**
 * @description This Function simply takes the error from the zod and convert it int a standard
 * format so that we return a standard response in apis
 */
export const parseZodError = <T>(error: ZodError<T>): ErrorType[] => {
  return error.issues.map((e) => ({
    field: e.path.join("."),
    message: e.message,
  }));
};
