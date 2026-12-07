import { formatDate, formatMoney } from "@/lib/format";
import { PAYMENT_METHODS, STAFF_ROLES, type AuditRow } from "@/types/db";

const LABELS: Record<string, string> = {
  full_name: "Nombre",
  phone: "Teléfono",
  member_code: "Código",
  active: "Activo",
  photo_url: "Foto",
  start_date: "Inicia",
  end_date: "Vence",
  amount: "Monto",
  payment_method: "Método",
  notes: "Notas",
  email: "Correo",
  role: "Rol",
  must_change_password: "Contraseña temporal",
};

// Campos técnicos que no aportan al leer el historial.
const HIDDEN = new Set(["id", "user_id", "member_id", "created_at", "created_by"]);

function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (key === "amount") return formatMoney(Number(value));
  if (key.endsWith("_date")) return formatDate(String(value));
  if (key === "payment_method")
    return PAYMENT_METHODS.find((m) => m.value === value)?.label ?? String(value);
  if (key === "role") return STAFF_ROLES.find((r) => r.value === value)?.label ?? String(value);
  return String(value);
}

export type AuditEntry = { title: string; details: string[] };

/** Traduce una fila de audit_log a texto para el historial. */
export function describeAudit(row: AuditRow): AuditEntry {
  const c = row.changes;

  if (row.action === "update") {
    const diff = c as Record<string, { old: unknown; new: unknown }>;
    if (row.table_name === "members" && Object.keys(diff).length === 1 && "active" in diff)
      return { title: diff.active.new ? "Reactivó al socio" : "Dio de baja al socio", details: [] };
    if (row.table_name === "staff" && "must_change_password" in diff && diff.must_change_password.new === false)
      return { title: "Cambió su contraseña", details: [] };
    if (row.table_name === "staff" && "must_change_password" in diff)
      return { title: "Restableció la contraseña", details: [] };
    if (row.table_name === "staff" && "active" in diff)
      return { title: diff.active.new ? "Reactivó la cuenta" : "Desactivó la cuenta", details: [] };

    const details = Object.entries(diff)
      .filter(([k]) => !HIDDEN.has(k))
      .map(([k, v]) => `${LABELS[k] ?? k}: ${formatValue(k, v.old)} → ${formatValue(k, v.new)}`);
    const what = row.table_name === "memberships" ? "Editó un pago" : "Editó datos";
    return { title: what, details };
  }

  if (row.table_name === "memberships") {
    const p = c as Record<string, unknown>;
    const summary = `${formatValue("amount", p.amount)} · ${formatValue("payment_method", p.payment_method)} · ${formatValue("start_date", p.start_date)} → ${formatValue("end_date", p.end_date)}`;
    return { title: row.action === "insert" ? "Registró un pago" : "Eliminó un pago", details: [summary] };
  }

  const fields = Object.entries(c)
    .filter(([k, v]) => !HIDDEN.has(k) && k !== "active" && k !== "must_change_password" && v !== null)
    .map(([k, v]) => `${LABELS[k] ?? k}: ${formatValue(k, v)}`);
  const titles = {
    members: { insert: "Dio de alta al socio", delete: "Eliminó al socio" },
    staff: { insert: "Creó la cuenta", delete: "Eliminó la cuenta" },
  } as const;
  return { title: titles[row.table_name][row.action], details: fields };
}
