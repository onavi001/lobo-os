export const inputClass =
  "w-full rounded-xl border border-line bg-surface-raised px-3 py-2.5 text-fg outline-none placeholder:text-muted/60 focus:border-brand";

// Texto negro sobre naranja: blanco no pasa contraste AA.
export const primaryButtonClass =
  "rounded-xl bg-brand px-4 py-2.5 font-bold text-bg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50";

export const secondaryButtonClass =
  "rounded-xl border border-line bg-surface-raised px-4 py-2.5 font-semibold text-fg transition hover:border-muted active:scale-[0.98] disabled:opacity-50";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex w-full flex-col gap-1.5">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}
