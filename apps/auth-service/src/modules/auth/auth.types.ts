import { Role } from "../../generated/prisma/enums.js";

export type RegisterUserInput = {
  email: string;
  passwordHash: string;
  name: string;
};

/**
 * @description The caller behind an authenticated request, resolved from the access token
 * by `requireAuth` and attached to `req.user`.
 */
export type AuthenticatedUser = {
  id: string;
  email: string;
  role: Role;
  sessionId: string;
};
