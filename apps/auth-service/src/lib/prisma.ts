import { PrismaPg } from "@prisma/adapter-pg";
import { envConfig } from "../config/env.config.js";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: envConfig.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });
