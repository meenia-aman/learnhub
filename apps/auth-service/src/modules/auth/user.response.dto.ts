import z from "zod";
import { Role, User } from "../../generated/prisma/client.js";

export const UserResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: z.enum(Role),
  createdAt: z.date(),
});

export const getUserResponse = (user: User) => {
  return {
    id: user.id,
    name: user.name || "",
    email: user.email,
    createdAt: user.createdAt,
    role: user.role,
  };
};

export const UserRegisterResponseSchema = z.object({
  user: UserResponseSchema,
});

export type UserRegisterResponseDto = z.infer<
  typeof UserRegisterResponseSchema
>;

export const getUserRegisterResponse = (
  user: User,
): UserRegisterResponseDto => {
  return {
    user: getUserResponse(user),
  };
};

export const UserLoginResponseSchema = z.object({
  user: UserResponseSchema,
  accessToken: z.string(),
});

export type UserLoginResponseSchemaType = z.infer<
  typeof UserLoginResponseSchema
>;

export const getUserLoginResponse = (
  user: User,
  accessToken: string,
): UserLoginResponseSchemaType => {
  return {
    user: getUserResponse(user),
    accessToken,
  };
};

export const RefreshAccessTokenResponseSchema = z.object({
  accessToken: z.string(),
});

export type RefreshAccessTokenResponseSchemaType = z.infer<
  typeof RefreshAccessTokenResponseSchema
>;
