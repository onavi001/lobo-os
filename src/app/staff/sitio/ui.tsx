"use client";

import { useTransition } from "react";
import { CheckIcon, PauseIcon } from "@/components/icons";

export function PublishedBadge({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-vigente/15 px-2 py-0.5 text-xs font-semibold text-vigente">
      <CheckIcon className="size-3.5" /> Publicado
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface-raised px-2 py-0.5 text-xs font-semibold text-muted">
      <PauseIcon className="size-3.5" /> Borrador
    </span>
  );
}

/** Botón de borrar con confirmación. */
export function DeleteButton({
  action,
  confirmText,
  children,
  className = "",
}: {
  action: () => Promise<void>;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(confirmText)) start(() => action());
      }}
      className={`text-sm text-vencida hover:underline disabled:opacity-50 ${className}`}
    >
      {pending ? "Borrando…" : children}
    </button>
  );
}

export function SavedNote({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <p role="status" className="text-sm font-semibold text-vigente">
      Guardado. Ya se ve en el sitio si está publicado.
    </p>
  );
}

export function ErrorNote({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-vencida">
      {error}
    </p>
  );
}
