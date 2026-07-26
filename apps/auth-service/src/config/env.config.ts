import z from "zod";
import { parseZodError } from "../utils/zod.errorparser.js";

import dotenv from "dotenv";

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
    .default(3002),
  BASE_URL: z.string().min(1, "Base url is required"),
  DATABASE_URL: z.string().min(1, "Database url is required"),
  SERVICE_NAME: z.string().default("auth-service"),
  ACCESS_TOKEN_SECRET: z.string().min(1, "AccessToken is required"),
  REFRESH_TOKEN_SECRET: z.string().min(1, "AccessToken is required"),
  ACCESS_TOKEN_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/)
    .default("15M"),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z
    .string()
    .regex(/^\d+[smhd]$/)
    .default("7D"),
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
