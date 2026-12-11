import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { FIGHT_RESULTS, PAYMENT_METHODS, STAFF_ROLES, type AuditRow } from "@/types/db";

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
  // Sitio público
  title: "Título",
  starts_at: "Fecha",
  venue: "Lugar",
  city: "Ciudad",
  address: "Dirección",
  maps_url: "Mapa",
  description: "Descripción",
  tickets_info: "Boletos",
  tickets_url: "Enlace de boletos",
  poster_path: "Cartel",
  published: "Publicado",
  fighter: "Peleador",
  opponent: "Rival",
  discipline: "Disciplina",
  weight_class: "Peso",
  result: "Resultado",
  method: "Método",
  nickname: "Apodo",
  disciplines: "Disciplinas",
  record: "Récord",
  bio: "Sobre el coach",
  personal_training: "Entrenamiento personalizado",
  is_coach: "Coach",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  is_fighter: "Peleador del gym",
  achievements: "Títulos",
  profile_id: "Perfil ligado",
  training_info: "Detalles del entrenamiento",
  instagram: "Instagram",
  photo_path: "Foto",
  position: "Orden",
  url: "Enlace",
  fought_on: "Fecha de la pelea",
};

// Campos técnicos que no aportan al leer el historial.
const HIDDEN = new Set(["id", "user_id", "member_id", "event_id", "coach_id", "created_at", "created_by"]);

function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (key === "amount") return formatMoney(Number(value));
  if (key.endsWith("_date") || key === "fought_on") return formatDate(String(value));
  if (key === "starts_at") return formatDateTime(String(value));
  if (key.endsWith("_path")) return "imagen";
  if (key === "profile_id") return value ? "sí" : "no"; // el nombre ya aparece en "Peleador"
  if (key === "result") return FIGHT_RESULTS.find((r) => r.value === value)?.label ?? String(value);
  if (typeof value === "string" && value.length > 80) return `${value.slice(0, 80)}…`;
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
    if ((row.table_name === "events" || row.table_name === "coaches") && "published" in diff && Object.keys(diff).length === 1)
      return { title: diff.published.new ? "Lo publicó en el sitio" : "Lo quitó del sitio", details: [] };
    const what =
      {
        memberships: "Editó un pago",
        event_fights: "Editó una pelea",
        coach_videos: "Editó un video",
        event_videos: "Editó un video",
      }[row.table_name as string] ?? "Editó datos";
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
    events: { insert: "Creó el evento", delete: "Eliminó el evento" },
    event_fights: { insert: "Agregó una pelea", delete: "Quitó una pelea" },
    coaches: { insert: "Creó el perfil", delete: "Eliminó el perfil" },
    coach_videos: { insert: "Agregó un video", delete: "Quitó un video" },
    event_videos: { insert: "Agregó un video", delete: "Quitó un video" },
  } as const;
  return { title: titles[row.table_name][row.action], details: fields };
}
