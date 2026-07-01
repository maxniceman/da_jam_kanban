import { FormEvent, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { epicsApi, ticketsApi } from "../api/endpoints";
import type { Ticket, TicketStatus } from "../types";
import { STATUS_COLUMNS } from "../types";
import { ErrorBanner } from "./ui";

// Create/edit form. Epic options are constrained to the selected team so the
// same-team rule can never be violated from the UI (the backend enforces it too).
export function TicketForm({
  teams,
  ticket,
  defaultTeamId,
  onClose,
  onSaved,
}: {
  teams: { id: string; name: string }[];
  ticket?: Ticket;
  defaultTeamId?: string;
  onClose: () => void;
  onSaved: (t: Ticket) => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!ticket;

  const [teamId, setTeamId] = useState(ticket?.teamId ?? defaultTeamId ?? teams[0]?.id ?? "");
  const [epicId, setEpicId] = useState<string>(ticket?.epicId ?? "");
  const [title, setTitle] = useState(ticket?.title ?? "");
  const [description, setDescription] = useState(ticket?.description ?? "");
  const [status, setStatus] = useState<TicketStatus>(ticket?.status ?? "TODO");
  const [error, setError] = useState<unknown>(null);

  // Epics for the currently selected team only.
  const epicsQuery = useQuery({
    queryKey: ["epics", teamId],
    queryFn: () => epicsApi.list(teamId).then((r) => r.epics),
    enabled: !!teamId,
  });

  // If the team changes and the chosen epic no longer belongs to it, clear it.
  useEffect(() => {
    if (!epicId) return;
    const stillValid = epicsQuery.data?.some((e) => e.id === epicId);
    if (epicsQuery.data && !stillValid) setEpicId("");
  }, [teamId, epicsQuery.data, epicId]);

  const mut = useMutation({
    mutationFn: () => {
      const payload = {
        teamId,
        title,
        description: description || null,
        status,
        epicId: epicId || null,
      };
      return isEdit
        ? ticketsApi.update(ticket!.id, payload).then((r) => r.ticket)
        : ticketsApi.create(payload).then((r) => r.ticket);
    },
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ["tickets"] });
      qc.invalidateQueries({ queryKey: ["teams"] });
      qc.invalidateQueries({ queryKey: ["epics"] });
      onSaved(t);
    },
    onError: (e) => setError(e),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    mut.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorBanner error={error} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Team</label>
          <select className="input" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value as TicketStatus)}
          >
            {STATUS_COLUMNS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Epic (optional)</label>
        <select
          className="input"
          value={epicId}
          onChange={(e) => setEpicId(e.target.value)}
          disabled={!teamId || (epicsQuery.data?.length ?? 0) === 0}
        >
          <option value="">— No epic —</option>
          {epicsQuery.data?.map((ep) => (
            <option key={ep.id} value={ep.id}>
              {ep.title}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          Only epics from the selected team are available.
        </p>
      </div>

      <div>
        <label className="label">Title</label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div>
        <label className="label">Description (optional)</label>
        <textarea
          className="input min-h-[90px]"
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
          {mut.isPending ? "Saving…" : isEdit ? "Save changes" : "Create ticket"}
        </button>
      </div>
    </form>
  );
}
