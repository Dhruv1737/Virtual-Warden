import crypto from "node:crypto";
import { getConfig } from "./config.js";

export function hashIp(ip) {
  return crypto.createHmac("sha256", getConfig().JOB_SECRET).update(ip).digest("hex");
}