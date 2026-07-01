import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { asyncHandler } from "../../lib/asyncHandler";
import { parse } from "../../lib/validate";
import { badRequest, notFound } from "../../lib/errors";
import commentsRouter from "../comments/routes";

const router = Router();

const STATUSES = ["TODO", "IN_PROGRESS", "DONE"] as const;

const createSchema = z.object({
  teamId: z.string().min(1, "Team is required"),
  title: z.string().trim().min(1, "Ticket title is required"),
  description: z.string().trim().optional().nullable(),
  status: z.enum(STATUSES).optional(),
  epicId: z.string().min(1).optional().nullable(),
});

const updateSchema = z.object({
  teamId: z.string().min(1).optional(),
  title: z.string().trim().min(1, "Ticket title is required").optional(),
  description: z.string().trim().optional().nullable(),
  status: z.enum(STATUSES).optional(),
  epicId: z.string().min(1).optional().nullable(),
});

// Enforce: an epic referenced by a ticket must belong to the ticket's team.
async function assertEpicBelongsToTeam(epicId: string | null | undefined, teamId: string) {
  if (!epicId) return;
  const epic = await prisma.epic.findUnique({ where: { id: epicId } });
  if (!epic) throw badRequest("Selected epic does not exist.");
  if (epic.teamId !== teamId) {
    throw badRequest("The selected epic does not belong to the ticket's team.");
  }
}

function serialize(t: {
  id: string; teamId: string; epicId: string | null; title: string;
  description: string | null; status: string; createdByUserId: string;
  createdAt: Date; updatedAt: Date;
  team?: { name: string } | null; epic?: { title: string } | null;
}) {
  return {
    id: t.id,
    teamId: t.teamId,
    teamName: t.team?.name ?? null,
    epicId: t.epicId,
    epicTitle: t.epic?.title ?? null,
    title: t.title,
    description: t.description,
    status: t.status,
    createdByUserId: t.createdByUserId,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

const ticketInclude = {
  team: { select: { name: true } },
  epic: { select: { title: true } },
} as const;

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const teamId = typeof req.query.teamId === "string" ? req.query.teamId : undefined;
    const tickets = await prisma.ticket.findMany({
      where: teamId ? { teamId } : undefined,
      orderBy: { createdAt: "asc" },
      include: ticketInclude,
    });
    res.json({ tickets: tickets.map(serialize) });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: ticketInclude,
    });
    if (!ticket) throw notFound("Ticket not found.");
    res.json({ ticket: serialize(ticket) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = parse(createSchema, req.body);

    const team = await prisma.team.findUnique({ where: { id: data.teamId } });
    if (!team) throw badRequest("Selected team does not exist.");

    await assertEpicBelongsToTeam(data.epicId ?? null, data.teamId);

    const ticket = await prisma.ticket.create({
      data: {
        teamId: data.teamId,
        title: data.title.trim(),
        description: data.description?.trim() ? data.description.trim() : null,
        status: data.status ?? "TODO",
        epicId: data.epicId ?? null,
        createdByUserId: req.user!.id,
      },
      include: ticketInclude,
    });
    res.status(201).json({ ticket: serialize(ticket) });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const data = parse(updateSchema, req.body);
    const existing = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFound("Ticket not found.");

    // Resolve the effective team + epic after this update, then enforce same-team.
    const effectiveTeamId = data.teamId ?? existing.teamId;
    const effectiveEpicId =
      data.epicId !== undefined ? data.epicId : existing.epicId;

    if (data.teamId && data.teamId !== existing.teamId) {
      const team = await prisma.team.findUnique({ where: { id: data.teamId } });
      if (!team) throw badRequest("Selected team does not exist.");
    }

    await assertEpicBelongsToTeam(effectiveEpicId, effectiveTeamId);

    const ticket = await prisma.ticket.update({
      where: { id: existing.id },
      data: {
        teamId: effectiveTeamId,
        epicId: effectiveEpicId,
        title: data.title !== undefined ? data.title.trim() : undefined,
        description:
          data.description !== undefined
            ? data.description?.trim()
              ? data.description.trim()
              : null
            : undefined,
        status: data.status ?? undefined,
      },
      include: ticketInclude,
    });
    res.json({ ticket: serialize(ticket) });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFound("Ticket not found.");
    await prisma.ticket.delete({ where: { id: existing.id } });
    res.status(204).send();
  })
);

// Nested comments routes: /tickets/:ticketId/comments
router.use("/:ticketId/comments", commentsRouter);

export default router;
