import type { ReactNode } from "react";
import { ApiError } from "../api/client";

// Renders a readable error message (incl. field-level validation details).
export function ErrorBanner({ error }: { error: unknown }) {
  if (!error) return null;
  let message = "Something went wrong.";
  let details: { path: string; message: string }[] | undefined;
  if (error instanceof ApiError) {
    message = error.message;
    details = error.details;
  } else if (error instanceof Error) {
    message = error.message;
  }
  return (
    <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      <p>{message}</p>
      {details && details.length > 0 && (
        <ul className="mt-1 list-inside list-disc text-xs text-red-300/80">
          {details.map((d, i) => (
            <li key={i}>
              {d.path ? `${d.path}: ` : ""}
              {d.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <p className="font-display text-lg text-slate-200">{title}</p>
      {description && <p className="max-w-md text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// Lightweight centered modal.
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-lg p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg">{title}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
