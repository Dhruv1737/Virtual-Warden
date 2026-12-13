import { getConfig } from "./config.js";

// Pure check, easy to test: is this Origin header the same as our app URL?
export function isAllowedOrigin(originHeader, appUrl) {
  if (!originHeader) return false;
  try {
    return new URL(originHeader).origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
}

// Use in every POST, PATCH and DELETE route.
export function isSameOrigin(request) {
  return isAllowedOrigin(request.headers.get("origin"), getConfig().APP_URL);
}

export function getIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : "local";
}