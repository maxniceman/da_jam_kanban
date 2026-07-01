import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { commentsApi } from "../api/endpoints";
import { Spinner } from "./Spinner";
import { ErrorBanner } from "./ui";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString();
}

export function CommentsPanel({ ticketId }: { ticketId: string }) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["comments", ticketId],
    queryFn: () => commentsApi.list(ticketId).then((r) => r.comments),
  });

  const mut = useMutation({
    mutationFn: (text: string) => commentsApi.create(ticketId, text),
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["comments", ticketId] });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (body.trim()) mut.mutate(body);
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
        Comments
      </h3>

      {isLoading ? (
        <Spinner label="Loading comments…" />
      ) : error ? (
        <ErrorBanner error={error} />
      ) : data && data.length > 0 ? (
        <ul className="space-y-3">
          {data.map((c) => (
            <li key={c.id} className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-400">{c.authorEmail}</span>
                <span>{formatDate(c.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-slate-200">{c.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">No comments yet. Start the conversation.</p>
      )}

      <form onSubmit={handleSubmit} className="space-y-2">
        <ErrorBanner error={mut.error} />
        <textarea
          className="input min-h-[70px]"
          placeholder="Add a comment…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <button
          type="submit"
          className="btn-primary w-full"
          disabled={mut.isPending || !body.trim()}
        >
          {mut.isPending ? "Posting…" : "Add comment"}
        </button>
      </form>
    </div>
  );
}
