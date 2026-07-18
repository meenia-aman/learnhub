import "dotenv/config";
import { defineConfig } from "prisma/config";
import { envConfig } from "./src/config/env.config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: envConfig.DATABASE_URL,
  },
});
