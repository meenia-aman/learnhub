import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import { envConfig } from "./env.config.js";

export const registry = new OpenAPIRegistry();

export const generateOpenApiDocument = (): ReturnType<
  OpenApiGeneratorV3["generateDocument"]
> => {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  const document = generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "LearnHub Auth Service",
      version: "1.0.0",
      description: "Authentication Service APIs",
    },
    servers: [
      {
        url: `${envConfig.BASE_URL}`,
      },
    ],
  });

  return document;
};
