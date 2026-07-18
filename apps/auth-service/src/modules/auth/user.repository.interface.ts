import { User } from "../../generated/prisma/client.js";
import { RegisterUserInput } from "./auth.types.js";

export interface IUserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: RegisterUserInput): Promise<User | null>;
}
