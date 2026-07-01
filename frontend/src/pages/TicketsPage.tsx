import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { teamsApi, ticketsApi } from "../api/endpoints";
import { STATUS_LABEL } from "../types";
import { Spinner } from "../components/Spinner";
import { EmptyState, ErrorBanner, Modal } from "../components/ui";
import { TicketForm } from "../components/TicketForm";
import { TicketDrawer } from "../components/TicketDrawer";

export function TicketsPage() {
  const [filterTeam, setFilterTeam] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const teamsQuery = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.list().then((r) => r.teams),
  });
  const ticketsQuery = useQuery({
    queryKey: ["tickets", filterTeam],
    queryFn: () => ticketsApi.list(filterTeam || undefined).then((r) => r.tickets),
  });

  const teams = teamsQuery.data ?? [];
  const noTeams = !teamsQuery.isLoading && teams.length === 0;
  const tickets = ticketsQuery.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl">Tickets</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage all tickets. Click a row to view details, edit, or comment.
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

      {noTeams ? (
        <EmptyState
          title="No teams yet"
          description="Create a team before adding tickets."
        />
      ) : ticketsQuery.isLoading ? (
        <Spinner label="Loading tickets…" />
      ) : ticketsQuery.error ? (
        <ErrorBanner error={ticketsQuery.error} />
      ) : tickets.length === 0 ? (
        <EmptyState title="No tickets yet" description="Create your first ticket to get started." />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Epic</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setSelected(t.id)}
                  className="cursor-pointer border-b border-slate-800/60 last:border-0 hover:bg-slate-800/30"
                >
                  <td className="px-4 py-3 font-medium text-slate-100">{t.title}</td>
                  <td className="px-4 py-3 text-slate-400">{t.teamName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-400">{t.epicTitle ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="badge">{STATUS_LABEL[t.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showCreate} title="New ticket" onClose={() => setShowCreate(false)}>
        <TicketForm
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          defaultTeamId={filterTeam || undefined}
          onClose={() => setShowCreate(false)}
          onSaved={() => setShowCreate(false)}
        />
      </Modal>

      {selected && (
        <TicketDrawer
          ticketId={selected}
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
