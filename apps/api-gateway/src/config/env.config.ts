import z from "zod";
import dotenv from "dotenv";

import { ZodError } from "zod";

export type ErrorType = {
  field: string;
  message: string;
};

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

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "testing", "production"])
    .default("development"),
  PORT: z.coerce
    .number({
      error: "Port number must be a number",
    })
    .min(1)
    .max(65535)
    .default(3000),
  AUTH_SERVICE_URL: z.string().min(1, "AUTH_SERVICE_URL is required"),
});

dotenv.config();
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formattedError = parseZodError(parsed.error);
  console.error({
    message: "Invalid environment configuration",
    errors: formattedError,
  });

  process.exit(1);
}

export const envConfig = parsed.data;
