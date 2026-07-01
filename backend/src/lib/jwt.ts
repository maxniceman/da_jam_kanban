import jwt from "jsonwebtoken";
import { env } from "../env";

export interface AuthPayload {
  sub: string; // user id
  email: string;
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: Math.floor(env.authTokenTtlMs / 1000),
  });
}

export function verifyAuthToken(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    if (typeof decoded.sub === "string" && typeof decoded.email === "string") {
      return { sub: decoded.sub, email: decoded.email };
    }
    return null;
  } catch {
    return null;
  }
}
