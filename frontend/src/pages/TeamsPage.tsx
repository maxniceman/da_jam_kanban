import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { teamsApi } from "../api/endpoints";
import type { Team } from "../types";
import { Spinner } from "../components/Spinner";
import { EmptyState, ErrorBanner, Modal } from "../components/ui";

export function TeamsPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.list().then((r) => r.teams),
  });

  const [name, setName] = useState("");
  const [createError, setCreateError] = useState<unknown>(null);
  const [editing, setEditing] = useState<Team | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);

  const createMut = useMutation({
    mutationFn: (n: string) => teamsApi.create(n),
    onSuccess: () => {
      setName("");
      setCreateError(null);
      qc.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (e) => setCreateError(e),
  });

  const renameMut = useMutation({
    mutationFn: (vars: { id: string; name: string }) =>
      teamsApi.rename(vars.id, vars.name),
    onSuccess: () => {
      setEditing(null);
      setActionError(null);
      qc.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (e) => setActionError(e),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => teamsApi.remove(id),
    onSuccess: () => {
      setActionError(null);
      qc.invalidateQueries({ queryKey: ["teams"] });
    },
    onError: (e) => setActionError(e),
  });

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    createMut.mutate(name);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">Teams</h1>
        <p className="mt-1 text-sm text-slate-400">
          Tickets and epics are grouped by team. A team can't be deleted while it still has
          epics or tickets.
        </p>
      </div>

      <form onSubmit={handleCreate} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label" htmlFor="team-name">
            New team name
          </label>
          <input
            id="team-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Platform"
          />
        </div>
        <button type="submit" className="btn-primary" disabled={createMut.isPending || !name.trim()}>
          {createMut.isPending ? "Adding…" : "Add team"}
        </button>
      </form>
      <ErrorBanner error={createError} />
      <ErrorBanner error={actionError} />

      {isLoading ? (
        <Spinner label="Loading teams…" />
      ) : error ? (
        <ErrorBanner error={error} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="No teams yet"
          description="Create your first team above to start organizing epics and tickets."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((team) => {
            const blocked = team.epicCount > 0 || team.ticketCount > 0;
            return (
              <div key={team.id} className="card flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg text-slate-100">{team.name}</h3>
                </div>
                <div className="flex gap-2">
                  <span className="badge">{team.ticketCount} tickets</span>
                  <span className="badge">{team.epicCount} epics</span>
                </div>
                <div className="mt-auto flex gap-2 pt-2">
                  <button className="btn-ghost flex-1" onClick={() => setEditing(team)}>
                    Rename
                  </button>
                  <button
                    className="btn-danger flex-1"
                    title={
                      blocked
                        ? "Remove this team's tickets and epics before deleting it."
                        : undefined
                    }
                    onClick={() => {
                      if (
                        window.confirm(`Delete team "${team.name}"? This cannot be undone.`)
                      ) {
                        deleteMut.mutate(team.id);
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
                {blocked && (
                  <p className="text-xs text-slate-500">
                    Has {team.ticketCount} ticket(s) and {team.epicCount} epic(s); empty it
                    first to delete.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} title="Rename team" onClose={() => setEditing(null)}>
        {editing && (
          <RenameForm
            initial={editing.name}
            pending={renameMut.isPending}
            error={actionError}
            onSubmit={(newName) => renameMut.mutate({ id: editing.id, name: newName })}
          />
        )}
      </Modal>
    </div>
  );
}

function RenameForm({
  initial,
  pending,
  error,
  onSubmit,
}: {
  initial: string;
  pending: boolean;
  error: unknown;
  onSubmit: (name: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
      className="space-y-4"
    >
      <ErrorBanner error={error} />
      <div>
        <label className="label">Team name</label>
        <input className="input" value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={pending || !value.trim()}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
