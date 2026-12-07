import { describeAudit } from "@/lib/audit";
import { formatDateTime } from "@/lib/format";
import type { AuditRow } from "@/types/db";

export function AuditList({ rows, names }: { rows: AuditRow[]; names: Map<string, string> }) {
  if (rows.length === 0) return <p className="text-muted">Sin cambios registrados.</p>;

  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {rows.map((row) => {
        const { title, details } = describeAudit(row);
        const who = row.changed_by ? (names.get(row.changed_by) ?? "Cuenta eliminada") : "Sistema";
        return (
          <li key={row.id} className="flex flex-col gap-1 px-4 py-3">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold">{who}</span>
              <span>{title.charAt(0).toLowerCase() + title.slice(1)}</span>
              <span className="ml-auto text-sm text-muted">{formatDateTime(row.changed_at)}</span>
            </p>
            {details.map((d) => (
              <p key={d} className="text-sm text-muted">
                {d}
              </p>
            ))}
          </li>
        );
      })}
    </ol>
  );
}
