import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { asyncHandler } from "../../lib/asyncHandler";
import { parse } from "../../lib/validate";
import { badRequest, conflict, notFound } from "../../lib/errors";

const router = Router();

const createSchema = z.object({
  teamId: z.string().min(1, "Team is required"),
  title: z.string().trim().min(1, "Epic title is required"),
  description: z.string().trim().optional().nullable(),
});

// Update never changes teamId (moving epics between teams is out of scope).
const updateSchema = z.object({
  title: z.string().trim().min(1, "Epic title is required"),
  description: z.string().trim().optional().nullable(),
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const teamId = typeof req.query.teamId === "string" ? req.query.teamId : undefined;
    const epics = await prisma.epic.findMany({
      where: teamId ? { teamId } : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        team: { select: { id: true, name: true } },
        _count: { select: { tickets: true } },
      },
    });
    res.json({
      epics: epics.map((e) => ({
        id: e.id,
        teamId: e.teamId,
        teamName: e.team.name,
        title: e.title,
        description: e.description,
        ticketCount: e._count.tickets,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt,
      })),
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { teamId, title, description } = parse(createSchema, req.body);

    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) throw badRequest("Selected team does not exist.");

    const epic = await prisma.epic.create({
      data: {
        teamId,
        title: title.trim(),
        description: description?.trim() ? description.trim() : null,
      },
    });
    res.status(201).json({ epic });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { title, description } = parse(updateSchema, req.body);
    const epic = await prisma.epic.findUnique({ where: { id: req.params.id } });
    if (!epic) throw notFound("Epic not found.");

    const updated = await prisma.epic.update({
      where: { id: epic.id },
      data: {
        title: title.trim(),
        description: description?.trim() ? description.trim() : null,
      },
    });
    res.json({ epic: updated });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const epic = await prisma.epic.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { tickets: true } } },
    });
    if (!epic) throw notFound("Epic not found.");

    // Block deletion (no cascade) while tickets still reference this epic.
    if (epic._count.tickets > 0) {
      throw conflict(
        `Cannot delete this epic while ${epic._count.tickets} ticket(s) reference it. Reassign or remove those tickets first.`
      );
    }

    await prisma.epic.delete({ where: { id: epic.id } });
    res.status(204).send();
  })
);

export default router;
