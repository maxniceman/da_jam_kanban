import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { epicsApi, teamsApi } from "../api/endpoints";
import type { Epic } from "../types";
import { Spinner } from "../components/Spinner";
import { EmptyState, ErrorBanner, Modal } from "../components/ui";

export function EpicsPage() {
  const qc = useQueryClient();
  const [filterTeam, setFilterTeam] = useState<string>("");

  const teamsQuery = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.list().then((r) => r.teams),
  });

  const epicsQuery = useQuery({
    queryKey: ["epics", filterTeam],
    queryFn: () => epicsApi.list(filterTeam || undefined).then((r) => r.epics),
  });

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Epic | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);

  const deleteMut = useMutation({
    mutationFn: (id: string) => epicsApi.remove(id),
    onSuccess: () => {
      setActionError(null);
      qc.invalidateQueries({ queryKey: ["epics"] });
      qc.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (e) => setActionError(e),
  });

  const teams = teamsQuery.data ?? [];
  const noTeams = !teamsQuery.isLoading && teams.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl">Epics</h1>
          <p className="mt-1 text-sm text-slate-400">
            Each epic belongs to one team, chosen at creation. An epic can't be deleted while
            tickets reference it.
          </p>
        </div>
        <button
          className="btn-primary"
          disabled={noTeams}
          title={noTeams ? "Create a team first." : undefined}
          onClick={() => {
            setActionError(null);
            setShowCreate(true);
          }}
        >
          + New epic
        </button>
      </div>

      <div className="flex items-center gap-2">
        <label className="label mb-0">Filter by team</label>
        <select
          className="input max-w-xs"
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

      <ErrorBanner error={actionError} />

      {noTeams && (
        <EmptyState
          title="Create a team first"
          description="Epics must belong to a team. Add a team on the Teams page, then come back."
        />
      )}

      {epicsQuery.isLoading ? (
        <Spinner label="Loading epics…" />
      ) : epicsQuery.error ? (
        <ErrorBanner error={epicsQuery.error} />
      ) : epicsQuery.data && epicsQuery.data.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {epicsQuery.data.map((epic) => (
            <div key={epic.id} className="card flex flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg text-slate-100">{epic.title}</h3>
                  <span className="badge mt-1">{epic.teamName}</span>
                </div>
                <span className="badge">{epic.ticketCount} tickets</span>
              </div>
              {epic.description && (
                <p className="text-sm text-slate-400">{epic.description}</p>
              )}
              <div className="mt-auto flex gap-2 pt-2">
                <button className="btn-ghost flex-1" onClick={() => setEditing(epic)}>
                  Edit
                </button>
                <button
                  className="btn-danger flex-1"
                  title={
                    epic.ticketCount > 0
                      ? "Reassign or remove referencing tickets first."
                      : undefined
                  }
                  onClick={() => {
                    if (window.confirm(`Delete epic "${epic.title}"?`)) {
                      deleteMut.mutate(epic.id);
                    }
                  }}
                >
                  Delete
                </button>
              </div>
              {epic.ticketCount > 0 && (
                <p className="text-xs text-slate-500">
                  Referenced by {epic.ticketCount} ticket(s); reassign them to delete.
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        !noTeams && (
          <EmptyState
            title="No epics yet"
            description="Create an epic to group related tickets within a team."
          />
        )
      )}

      <Modal
        open={showCreate}
        title="New epic"
        onClose={() => setShowCreate(false)}
      >
        <EpicForm
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false);
            qc.invalidateQueries({ queryKey: ["epics"] });
            qc.invalidateQueries({ queryKey: ["teams"] });
          }}
        />
      </Modal>

      <Modal open={!!editing} title="Edit epic" onClose={() => setEditing(null)}>
        {editing && (
          <EpicForm
            teams={teams.map((t) => ({ id: t.id, name: t.name }))}
            epic={editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              qc.invalidateQueries({ queryKey: ["epics"] });
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function EpicForm({
  teams,
  epic,
  onClose,
  onSaved,
}: {
  teams: { id: string; name: string }[];
  epic?: Epic;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!epic;
  const [teamId, setTeamId] = useState(epic?.teamId ?? teams[0]?.id ?? "");
  const [title, setTitle] = useState(epic?.title ?? "");
  const [description, setDescription] = useState(epic?.description ?? "");
  const [error, setError] = useState<unknown>(null);

  const mut = useMutation({
    mutationFn: () =>
      isEdit
        ? epicsApi.update(epic!.id, { title, description: description || null })
        : epicsApi.create({ teamId, title, description: description || null }),
    onSuccess: onSaved,
    onError: (e) => setError(e),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    mut.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorBanner error={error} />
      <div>
        <label className="label">Team</label>
        <select
          className="input disabled:opacity-60"
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          disabled={isEdit}
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {isEdit && (
          <p className="mt-1 text-xs text-slate-500">
            An epic's team can't be changed after creation.
          </p>
        )}
      </div>
      <div>
        <label className="label">Title</label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label">Description (optional)</label>
        <textarea
          className="input min-h-[80px]"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className="btn-primary flex-1"
          disabled={mut.isPending || !title.trim() || !teamId}
        >
          {mut.isPending ? "Saving…" : isEdit ? "Save" : "Create epic"}
        </button>
      </div>
    </form>
  );
}
