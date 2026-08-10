import z from "zod";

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
