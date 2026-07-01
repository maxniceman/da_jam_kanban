import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { asyncHandler } from "../../lib/asyncHandler";
import { parse } from "../../lib/validate";
import { notFound } from "../../lib/errors";

// mergeParams lets this nested router read :ticketId from the parent ticket route.
const router = Router({ mergeParams: true });

const bodySchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty"),
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const ticketId = req.params.ticketId;
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw notFound("Ticket not found.");

    // Chronological order (oldest first).
    const comments = await prisma.comment.findMany({
      where: { ticketId },
      orderBy: { createdAt: "asc" },
      include: { author: { select: { email: true } } },
    });

    res.json({
      comments: comments.map((c) => ({
        id: c.id,
        ticketId: c.ticketId,
        authorUserId: c.authorUserId,
        authorEmail: c.author.email,
        body: c.body,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const ticketId = req.params.ticketId;
    const { body } = parse(bodySchema, req.body);

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw notFound("Ticket not found.");

    const comment = await prisma.comment.create({
      data: { ticketId, authorUserId: req.user!.id, body: body.trim() },
      include: { author: { select: { email: true } } },
    });

    res.status(201).json({
      comment: {
        id: comment.id,
        ticketId: comment.ticketId,
        authorUserId: comment.authorUserId,
        authorEmail: comment.author.email,
        body: comment.body,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
      },
    });
  })
);

export default router;
