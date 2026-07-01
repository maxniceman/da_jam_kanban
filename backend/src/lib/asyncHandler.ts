import { NextFunction, Request, Response } from "express";

// Wrap async route handlers so rejected promises reach the Express error middleware.
type Handler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

export const asyncHandler =
  (fn: Handler) => (req: Request, res: Response, next: NextFunction) =>
    fn(req, res, next).catch(next);
