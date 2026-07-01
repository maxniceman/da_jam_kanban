import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../lib/errors";

// Central error handler: maps known errors to clean HTTP responses with readable payloads.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Unique constraint violation -> 409.
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({
        error: { code: "CONFLICT", message: "A record with that value already exists." },
      });
    }
    // FK restrict violation -> 409 (blocked delete).
    if (err.code === "P2003") {
      return res.status(409).json({
        error: {
          code: "CONFLICT",
          message: "Operation blocked by a related record.",
        },
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        error: { code: "NOT_FOUND", message: "Record not found." },
      });
    }
  }

  console.error("[error] Unhandled:", err);
  return res.status(500).json({
    error: { code: "INTERNAL", message: "Something went wrong." },
  });
}
