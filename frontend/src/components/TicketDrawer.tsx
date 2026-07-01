import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ticketsApi } from "../api/endpoints";
import { STATUS_LABEL } from "../types";
import { Spinner } from "./Spinner";
import { CommentsPanel } from "./CommentsPanel";
import { TicketForm } from "./TicketForm";
import { ErrorBanner } from "./ui";

export function TicketDrawer({
  ticketId,
  teams,
  onClose,
}: {
  ticketId: string;
  teams: { id: string; name: string }[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [deleteError, setDeleteError] = useState<unknown>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["ticket", ticketId],
    queryFn: () => ticketsApi.get(ticketId).then((r) => r.ticket),
  });

  const deleteMut = useMutation({
    mutationFn: () => ticketsApi.remove(ticketId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tickets"] });
      qc.invalidateQueries({ queryKey: ["teams"] });
      qc.invalidateQueries({ queryKey: ["epics"] });
      onClose();
    },
    onError: (e) => setDeleteError(e),
  });

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/60" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-slate-800 bg-slate-950 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg">Ticket details</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200" aria-label="Close">
            ✕
          </button>
        </div>

        {isLoading ? (
          <Spinner label="Loading ticket…" />
        ) : error ? (
          <ErrorBanner error={error} />
        ) : data ? (
          <div className="space-y-6">
            {editing ? (
              <TicketForm
                teams={teams}
                ticket={data}
                onClose={() => setEditing(false)}
                onSaved={() => {
                  setEditing(false);
                  qc.invalidateQueries({ queryKey: ["ticket", ticketId] });
                }}
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl text-slate-100">{data.title}</h3>
                  <span className="badge shrink-0">{STATUS_LABEL[data.status]}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="badge">Team: {data.teamName ?? "—"}</span>
                  <span className="badge">Epic: {data.epicTitle ?? "None"}</span>
                </div>
                {data.description ? (
                  <p className="whitespace-pre-wrap text-sm text-slate-300">{data.description}</p>
                ) : (
                  <p className="text-sm text-slate-500">No description.</p>
                )}
                <p className="text-xs text-slate-600">
                  Created {new Date(data.createdAt).toLocaleString()}
                </p>
                <ErrorBanner error={deleteError} />
                <div className="flex gap-2 pt-2">
                  <button className="btn-ghost flex-1" onClick={() => setEditing(true)}>
                    Edit
                  </button>
                  <button
                    className="btn-danger flex-1"
                    onClick={() => {
                      if (window.confirm("Delete this ticket and its comments?")) {
                        deleteMut.mutate();
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}

            <hr className="border-slate-800" />
            <CommentsPanel ticketId={ticketId} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
