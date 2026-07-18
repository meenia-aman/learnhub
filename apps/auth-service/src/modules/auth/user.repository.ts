import { User } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { RegisterUserInput } from "./auth.types.js";
import { IUserRepository } from "./user.repository.interface.js";

export class UserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: {
        email,
      },
    });
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: {
        id,
      },
    });
  }

  async create(data: RegisterUserInput): Promise<User | null> {
    return prisma.user.create({
      data,
    });
  }
}
