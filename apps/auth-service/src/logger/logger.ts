import winston from "winston";
import { envConfig } from "../config/env.config.js";

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};
const level = () => {
  const env = envConfig.NODE_ENV;
  const isDevelopment = env === "development";
  return isDevelopment ? "debug" : "info";
};

const colors = {
  error: "red",
  warn: "yellow",
  info: "blue",
  debug: "cyan",
};
winston.addColors(colors);

const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: "DD MMM, YYYY - HH:mm:ss:SSS" }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return `[${timestamp}] ${level} : ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ""}`;
  }),
);

const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: "DD MMM, YYYY - HH:mm:ss:SSS" }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

export const logger = winston.createLogger({
  level: level(),
  levels,
  transports: [
    new winston.transports.Console({
      format: consoleFormat,
    }),
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      format: fileFormat,
    }),
    new winston.transports.File({
      filename: "logs/info.log",
      level: "info",
      format: fileFormat,
    }),
  ],
});
