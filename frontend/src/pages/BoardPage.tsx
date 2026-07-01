import { useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { teamsApi, ticketsApi } from "../api/endpoints";
import type { Ticket, TicketStatus } from "../types";
import { STATUS_COLUMNS } from "../types";
import { Spinner } from "../components/Spinner";
import { EmptyState, ErrorBanner, Modal } from "../components/ui";
import { TicketForm } from "../components/TicketForm";
import { TicketDrawer } from "../components/TicketDrawer";

export function BoardPage() {
  const qc = useQueryClient();
  const [filterTeam, setFilterTeam] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [moveError, setMoveError] = useState<unknown>(null);

  const teamsQuery = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.list().then((r) => r.teams),
  });
  const ticketsQuery = useQuery({
    queryKey: ["tickets", filterTeam],
    queryFn: () => ticketsApi.list(filterTeam || undefined).then((r) => r.tickets),
  });

  // Tracks whether a real drag just happened, so the trailing click doesn't open the drawer.
  const justDragged = useRef(false);

  const sensors = useSensors(
    // Small activation distance so a plain click opens the drawer instead of dragging.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const moveMut = useMutation({
    mutationFn: (vars: { id: string; status: TicketStatus }) =>
      ticketsApi.update(vars.id, { status: vars.status }),
    onError: (e) => {
      setMoveError(e);
      // Roll back optimistic change by refetching the source of truth.
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
    onSuccess: () => {
      setMoveError(null);
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
  });

  const tickets = ticketsQuery.data ?? [];
  const grouped = useMemo(() => {
    const map: Record<TicketStatus, Ticket[]> = { TODO: [], IN_PROGRESS: [], DONE: [] };
    for (const t of tickets) map[t.status].push(t);
    return map;
  }, [tickets]);

  const teams = teamsQuery.data ?? [];
  const noTeams = !teamsQuery.isLoading && teams.length === 0;

  function handleDragStart(e: DragStartEvent) {
    justDragged.current = true;
    const t = tickets.find((x) => x.id === e.active.id);
    setActiveTicket(t ?? null);
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveTicket(null);
    // Clear the guard after the synthetic click has had a chance to fire.
    setTimeout(() => (justDragged.current = false), 0);
    const ticketId = String(e.active.id);
    const overId = e.over?.id ? (String(e.over.id) as TicketStatus) : null;
    if (!overId) return;

    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket || ticket.status === overId) return;

    // Optimistic update across all cached ticket lists.
    qc.setQueriesData<Ticket[] | { tickets: Ticket[] }>(
      { queryKey: ["tickets"] },
      (old) => {
        if (!old) return old;
        const list = Array.isArray(old) ? old : old.tickets;
        const next = list.map((t) => (t.id === ticketId ? { ...t, status: overId } : t));
        return Array.isArray(old) ? next : { ...old, tickets: next };
      }
    );
    moveMut.mutate({ id: ticketId, status: overId });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl">Board</h1>
          <p className="mt-1 text-sm text-slate-400">
            Drag tickets between columns to change their status. Changes are saved instantly.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label className="label">Team</label>
            <select
              className="input min-w-[10rem]"
              value={filterTeam}
              onChange={(e) => setFilterTeam(e.target.value)}
            >
              <option value="">All teams</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <button
            className="btn-primary"
            disabled={noTeams}
            title={noTeams ? "Create a team first." : undefined}
            onClick={() => setShowCreate(true)}
          >
            + New ticket
          </button>
        </div>
      </div>

      <ErrorBanner error={moveError} />

      {noTeams ? (
        <EmptyState
          title="No teams yet"
          description="Create a team and some tickets to populate the board."
        />
      ) : ticketsQuery.isLoading ? (
        <Spinner label="Loading board…" />
      ) : ticketsQuery.error ? (
        <ErrorBanner error={ticketsQuery.error} />
      ) : (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="grid gap-4 md:grid-cols-3">
            {STATUS_COLUMNS.map((col) => (
              <Column key={col.key} status={col.key} label={col.label} count={grouped[col.key].length}>
                {grouped[col.key].map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    onOpen={() => {
                      if (!justDragged.current) setSelectedTicket(ticket.id);
                    }}
                  />
                ))}
                {grouped[col.key].length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-800 px-3 py-6 text-center text-xs text-slate-600">
                    Drop tickets here
                  </p>
                )}
              </Column>
            ))}
          </div>
          <DragOverlay>
            {activeTicket ? <TicketCardView ticket={activeTicket} dragging /> : null}
          </DragOverlay>
        </DndContext>
      )}

      <Modal open={showCreate} title="New ticket" onClose={() => setShowCreate(false)}>
        <TicketForm
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          defaultTeamId={filterTeam || undefined}
          onClose={() => setShowCreate(false)}
          onSaved={() => setShowCreate(false)}
        />
      </Modal>

      {selectedTicket && (
        <TicketDrawer
          ticketId={selectedTicket}
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          onClose={() => setSelectedTicket(null)}
        />
      )}
    </div>
  );
}

function Column({
  status,
  label,
  count,
  children,
}: {
  status: TicketStatus;
  label: string;
  count: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col gap-3 rounded-xl border p-3 transition-colors ${
        isOver ? "border-accent bg-accent/5" : "border-slate-800 bg-slate-900/30"
      }`}
    >
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">{label}</h2>
        <span className="badge">{count}</span>
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

function TicketCard({ ticket, onOpen }: { ticket: Ticket; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onOpen}
      className={`cursor-grab active:cursor-grabbing ${isDragging ? "opacity-40" : ""}`}
    >
      <TicketCardView ticket={ticket} />
    </div>
  );
}

function TicketCardView({ ticket, dragging }: { ticket: Ticket; dragging?: boolean }) {
  return (
    <div
      className={`card p-3 ${
        dragging ? "rotate-2 border-accent shadow-lg" : "hover:border-slate-700"
      }`}
    >
      <p className="text-sm font-medium text-slate-100">{ticket.title}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {ticket.teamName && <span className="badge">{ticket.teamName}</span>}
        {ticket.epicTitle && (
          <span className="badge bg-accent/15 text-accent-soft">{ticket.epicTitle}</span>
        )}
      </div>
    </div>
  );
}
