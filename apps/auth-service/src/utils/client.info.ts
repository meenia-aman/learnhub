import type { Request } from "express";
import { UAParser } from "ua-parser-js";
import type { ClientInfo } from "../modules/session/session.types.js";

/**
 * @description Utilities for describing the device behind a request, so a user can
 * recognise their own sessions in a "where you're logged in" screen.
 */

/**
 * User-Agent is an unbounded, attacker-controlled header and the column it lands in is a
 * Postgres `text`. Cap both values before they are persisted and rendered back to a user.
 */
const MAX_USER_AGENT_LENGTH = 512;
const MAX_DEVICE_NAME_LENGTH = 100;

const truncate = (value: string, maxLength: number): string => {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
};

/**
 * @description Turns a raw User-Agent into something a human recognises, e.g.
 * "Chrome on macOS". Falls back to whichever half could be identified, then to null.
 */
const parseDeviceName = (userAgent: string): string | null => {
  const { browser, os, device } = new UAParser(userAgent).getResult();

  const client = browser.name ?? device.model ?? null;
  const platform = os.name ?? device.vendor ?? null;

  if (client && platform) {
    return truncate(`${client} on ${platform}`, MAX_DEVICE_NAME_LENGTH);
  }

  const deviceName = client ?? platform;
  return deviceName ? truncate(deviceName, MAX_DEVICE_NAME_LENGTH) : null;
};

/**
 * @description Extracts the device details stored alongside a session.
 *
 * Note that `req.ip` is the socket address unless `trust proxy` is configured. If this
 * service is ever put behind a proxy, set `trust proxy` to the specific hop count or
 * subnet — never `true`, which would let any client spoof `X-Forwarded-For` and poison
 * the IP address shown to users here.
 */
export const getClientInfo = (req: Request): ClientInfo => {
  const rawUserAgent = req.get("user-agent");
  const userAgent = rawUserAgent
    ? truncate(rawUserAgent, MAX_USER_AGENT_LENGTH)
    : null;

  return {
    userAgent,
    ipAddress: req.ip ?? null,
    deviceName: userAgent ? parseDeviceName(userAgent) : null,
  };
};
