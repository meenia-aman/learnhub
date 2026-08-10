import path from "node:path";
import winston from "winston";

/**
 * Severity order, lowest number wins. Matches the subset of RFC 5424 the services actually
 * use — winston's own default set includes levels (`http`, `verbose`, `silly`) that would
 * never be called and would only make the `level` option ambiguous.
 */
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
} as const;

const colors = {
  error: "red",
  warn: "yellow",
  info: "blue",
  debug: "cyan",
};

winston.addColors(colors);

/** The severity levels a logger from this package accepts. */
export type LogLevel = keyof typeof levels;

/** Re-exported so consumers can type a logger without depending on winston directly. */
export type Logger = winston.Logger;

/**
 * @description Options for {@link createLogger}.
 */
export type CreateLoggerOptions = {
  /**
   * Tags every line with the emitting service, so one aggregated log stream stays readable
   * once more than one service writes to it.
   */
  serviceName: string;
  /**
   * Minimum severity to emit. Use {@link levelForEnv} for the usual environment mapping.
   * @defaultValue `"info"`
   */
  level?: LogLevel;
  /**
   * Directory for `error.log` and `info.log`, resolved relative to `process.cwd()`.
   * @defaultValue `"logs"`
   */
  logDir?: string;
  /**
   * Whether to write log files at all. Turn off wherever the platform already collects
   * stdout — containers, Lambda, systemd — so logs are not written twice and the container
   * filesystem does not fill up.
   * @defaultValue `true`
   */
  fileTransports?: boolean;
};

/**
 * Human-readable, coloured, one line per entry. `service` is pulled out of the metadata so
 * it can be placed in the prefix rather than repeated in the trailing JSON blob.
 */
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: "DD MMM, YYYY - HH:mm:ss:SSS" }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
    const rest = Object.keys(meta).length ? JSON.stringify(meta) : "";
    return `[${timestamp}] ${level} [${service}] : ${message} ${rest}`;
  }),
);

/**
 * Machine-readable, one JSON object per line, for log shippers. `errors({ stack: true })`
 * is what makes a logged Error keep its stack instead of serialising to `{}`.
 */
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: "DD MMM, YYYY - HH:mm:ss:SSS" }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

/**
 * @description Builds a winston logger for one service.
 *
 * Takes its level and log directory as arguments rather than reading `process.env` directly:
 * this package sits below configuration in the dependency graph, and a logger that imported
 * the env module could not be used *by* the env module to report that the env is invalid.
 *
 * @param options - See {@link CreateLoggerOptions}.
 * @returns A configured winston logger.
 *
 * @example
 * ```ts
 * export const logger = createLogger({
 *   serviceName: envConfig.SERVICE_NAME,
 *   level: levelForEnv(envConfig.NODE_ENV),
 *   logDir: envConfig.LOG_DIR,
 * });
 * ```
 */
export const createLogger = ({
  serviceName,
  level = "info",
  logDir = "logs",
  fileTransports = true,
}: CreateLoggerOptions): Logger => {
  const transports: winston.transport[] = [
    new winston.transports.Console({ format: consoleFormat }),
  ];

  if (fileTransports) {
    transports.push(
      new winston.transports.File({
        filename: path.join(logDir, "error.log"),
        level: "error",
        format: fileFormat,
      }),
      new winston.transports.File({
        filename: path.join(logDir, "info.log"),
        level: "info",
        format: fileFormat,
      }),
    );
  }

  return winston.createLogger({
    level,
    levels,
    defaultMeta: { service: serviceName },
    transports,
    // A logger that kills the process on a failed write is worse than one that drops a line.
    exitOnError: false,
  });
};

/**
 * @description Maps a `NODE_ENV` value to a log level: debug while developing, info
 * everywhere else.
 *
 * Takes a plain string rather than importing the env union, which would invert the
 * dependency between this package and `@learnhub/config`.
 *
 * @param nodeEnv - The current `NODE_ENV`.
 * @returns `"debug"` in development, otherwise `"info"`.
 */
export const levelForEnv = (nodeEnv: string): LogLevel =>
  nodeEnv === "development" ? "debug" : "info";
