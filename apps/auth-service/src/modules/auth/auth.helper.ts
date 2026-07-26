import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { envConfig } from "../../config/env.config.js";
import { CookieOptions } from "express";
import ms from "ms";
import type { StringValue } from "ms";
import { Role } from "../../generated/prisma/enums.js";

export const hashPassword = async (password: string) => {
  return await argon2.hash(password);
};

export const comparePassword = async (hash: string, password: string) => {
  return await argon2.verify(hash, password);
};

type JWTPayload = {
  id: string;
  role: Role;
  email: string;
};

export const createAccessToken = (data: JWTPayload): string => {
  const token = jwt.sign(
    {
      data: data,
    },
    envConfig.ACCESS_TOKEN_SECRET,
    { expiresIn: envConfig.ACCESS_TOKEN_EXPIRES_IN as StringValue },
  );
  return token;
};

export const createRefreshToken = (id: string): string => {
  const token = jwt.sign(
    {
      id,
    },
    envConfig.REFRESH_TOKEN_SECRET,
    { expiresIn: envConfig.REFRESH_TOKEN_EXPIRES_IN_DAYS as StringValue },
  );
  return token;
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, envConfig.REFRESH_TOKEN_SECRET) as { id: string };
};

export const getCookieOptions = (expiresIn: string): CookieOptions => {
  return {
    httpOnly: true,
    secure: envConfig.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: ms(expiresIn as StringValue),
  };
};
