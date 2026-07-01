import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { asyncHandler } from "../../lib/asyncHandler";
import { parse, normalizeName } from "../../lib/validate";
import { conflict, notFound } from "../../lib/errors";

const router = Router();

const nameSchema = z.object({
  name: z.string().trim().min(1, "Team name is required"),
});

// List all teams (newest first) with reference counts for the UI.
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const teams = await prisma.team.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { epics: true, tickets: true } } },
    });
    res.json({
      teams: teams.map((t) => ({
        id: t.id,
        name: t.name,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        epicCount: t._count.epics,
        ticketCount: t._count.tickets,
      })),
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name } = parse(nameSchema, req.body);
    const trimmed = name.trim();
    const nameNormalized = normalizeName(name);

    const existing = await prisma.team.findUnique({ where: { nameNormalized } });
    if (existing) throw conflict("A team with this name already exists.");

    const team = await prisma.team.create({ data: { name: trimmed, nameNormalized } });
    res.status(201).json({ team });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { name } = parse(nameSchema, req.body);
    const trimmed = name.trim();
    const nameNormalized = normalizeName(name);

    const team = await prisma.team.findUnique({ where: { id: req.params.id } });
    if (!team) throw notFound("Team not found.");

    const clash = await prisma.team.findUnique({ where: { nameNormalized } });
    if (clash && clash.id !== team.id) {
      throw conflict("A team with this name already exists.");
    }

    const updated = await prisma.team.update({
      where: { id: team.id },
      data: { name: trimmed, nameNormalized },
    });
    res.json({ team: updated });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const team = await prisma.team.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { epics: true, tickets: true } } },
    });
    if (!team) throw notFound("Team not found.");

    // Block deletion (no cascade) while the team still has epics or tickets.
    if (team._count.epics > 0 || team._count.tickets > 0) {
      throw conflict(
        `Cannot delete this team while it has ${team._count.tickets} ticket(s) and ${team._count.epics} epic(s). Remove them first.`
      );
    }

    await prisma.team.delete({ where: { id: team.id } });
    res.status(204).send();
  })
);

export default router;
