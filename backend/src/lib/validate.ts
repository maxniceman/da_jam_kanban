import { ZodSchema } from "zod";
import { badRequest } from "./errors";

// Parse + validate an unknown payload against a zod schema, raising AppError(400) on failure.
export function parse<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message,
    }));
    throw badRequest("Validation failed", details);
  }
  return result.data;
}

// Normalize an email: trim + lowercase for case-insensitive comparison/uniqueness.
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

// Normalize a team name for case-insensitive uniqueness.
export const normalizeName = (name: string): string => name.trim().toLowerCase();
