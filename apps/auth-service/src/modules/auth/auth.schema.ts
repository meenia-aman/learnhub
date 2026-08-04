import z from "zod";
import { Role } from "../../generated/prisma/enums.js";

const PasswordSchema = z
  .string()
  .min(8, {
    message: "Password must be alteast 8 characters long",
  })
  .max(64, {
    message: "Password cannot be more that 64 characters",
  });

const emailSchema = z
  .email()
  .max(255, {
    message: "Email cannot be more than 255 characters",
  })
  .trim()
  .toLowerCase();

export const RegisterUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: "Name must be atleast 2 characters long" })
      .max(50, {
        message: "Name cannot be more that 50 characters",
      }),
    email: emailSchema,
    password: PasswordSchema,
  })
  .strict();

export type RegisterUserSchemaType = z.infer<typeof RegisterUserSchema>;

export const LoginUserSchema = z.object({
  email: emailSchema,
  password: PasswordSchema,
});

export type LoginUserSchemaType = z.infer<typeof LoginUserSchema>;

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

/**
 * Shapes of the signed JWT payloads. Token payloads are parsed against these instead of
 * being cast, so a malformed or outdated token (for example one issued before sessions
 * existed, which carries no `sid`) fails here rather than reaching the database as
 * `undefined`. Deliberately not `.strict()` — jsonwebtoken adds its own `iat`/`exp` claims.
 */

export const AccessTokenPayloadSchema = z.object({
  data: z.object({
    id: z.uuid(),
    email: z.email(),
    role: z.enum(Role),
    sessionId: z.uuid(),
  }),
});

export type AccessTokenPayloadType = z.infer<typeof AccessTokenPayloadSchema>;

export const RefreshTokenPayloadSchema = z.object({
  id: z.uuid(),
  sid: z.uuid(),
  jti: z.string().min(1),
});

export type RefreshTokenPayloadType = z.infer<typeof RefreshTokenPayloadSchema>;
