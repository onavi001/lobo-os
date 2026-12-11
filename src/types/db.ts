export type MembershipStatus = "vigente" | "por_vencer" | "vencida";
export type CheckinResult =
  | "vigente"
  | "pendiente"
  | "autorizada_por_recepcion"
  | "rechazada";
export type PaymentMethod = "efectivo" | "transferencia" | "tarjeta" | "otro";

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "efectivo", label: "Efectivo" },
  { value: "transferencia", label: "Transferencia" },
  { value: "tarjeta", label: "Tarjeta" },
  { value: "otro", label: "Otro" },
];

/** Fila de la vista `member_status`. */
export type MemberStatusRow = {
  id: string;
  full_name: string;
  phone: string | null;
  photo_url: string | null;
  member_code: string;
  active: boolean;
  current_end_date: string | null; // YYYY-MM-DD
  days_remaining: number | null;
  status: MembershipStatus;
  email: string | null;
};

export type MembershipRow = {
  id: string;
  member_id: string;
  start_date: string;
  end_date: string;
  amount: number;
  payment_method: PaymentMethod;
  notes: string | null;
  created_at: string;
  created_by: string | null;
};

export type CheckinRow = {
  id: string;
  member_id: string;
  checked_at: string;
  result: CheckinResult;
  days_overdue: number | null;
  resolved_at: string | null;
  resolved_by: string | null;
  renewal_membership_id: string | null;
};

export type StaffRole = "admin" | "recepcion";

export const STAFF_ROLES: { value: StaffRole; label: string }[] = [
  { value: "recepcion", label: "Recepción" },
  { value: "admin", label: "Administrador" },
];

export type StaffRow = {
  user_id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  active: boolean;
  must_change_password: boolean;
  created_at: string;
};

export type AuditRow = {
  id: number;
  table_name: "members" | "memberships" | "staff" | "events" | "event_fights" | "coaches" | "coach_videos" | "event_videos";
  record_id: string;
  action: "insert" | "update" | "delete";
  changed_by: string | null;
  changed_at: string;
  changes: Record<string, unknown>;
};

export type ReminderKind = "renovacion" | "bienvenida";

export type ReminderRow = {
  id: string;
  member_id: string;
  channel: "whatsapp" | "correo";
  kind: ReminderKind;
  end_date: string | null;
  days_remaining: number | null;
  message: string;
  sent_by: string | null;
  sent_at: string;
};

// ── Sitio público ───────────────────────────────────────────

export type FightResult = "pendiente" | "victoria" | "derrota" | "empate" | "sin_decision";

export const FIGHT_RESULTS: { value: FightResult; label: string }[] = [
  { value: "pendiente", label: "Por pelear" },
  { value: "victoria", label: "Victoria" },
  { value: "derrota", label: "Derrota" },
  { value: "empate", label: "Empate" },
  { value: "sin_decision", label: "Sin decisión" },
];

export type FightRow = {
  id: string;
  event_id: string;
  position: number;
  fighter: string;
  opponent: string | null;
  discipline: string | null;
  weight_class: string | null;
  result: FightResult;
  method: string | null;
  /** Perfil del peleador, si se ligó (opcional). */
  profile_id: string | null;
  /** Solo en consultas públicas: el perfil ligado si está publicado. */
  profile?: { id: string } | null;
};

export type EventRow = {
  id: string;
  title: string;
  starts_at: string;
  venue: string;
  city: string | null;
  address: string | null;
  maps_url: string | null;
  description: string | null;
  tickets_info: string | null;
  tickets_url: string | null;
  poster_path: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type EventWithFights = EventRow & { event_fights: FightRow[] };

export type EventVideoRow = {
  id: string;
  event_id: string;
  title: string;
  url: string;
};

export type EventDetail = EventWithFights & { event_videos: EventVideoRow[] };

export type VideoRow = {
  id: string;
  coach_id: string;
  title: string;
  url: string;
  fought_on: string | null;
};

/** Perfil del sitio (tabla `coaches`): coach, peleador del gym o ambos. */
export type CoachRow = {
  id: string;
  is_coach: boolean;
  is_fighter: boolean;
  /** Títulos y campeonatos, uno por línea. */
  achievements: string | null;
  weight_class: string | null;
  full_name: string;
  nickname: string | null;
  title: string | null;
  disciplines: string | null;
  record: string | null;
  bio: string | null;
  personal_training: boolean;
  training_info: string | null;
  phone: string | null;
  instagram: string | null;
  /** Enlace completo https://www.facebook.com/… */
  facebook: string | null;
  /** Usuario sin @ */
  tiktok: string | null;
  /** Enlace completo https://www.youtube.com/… */
  youtube: string | null;
  photo_path: string | null;
  position: number;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type CoachWithVideos = CoachRow & { coach_videos: VideoRow[] };

/** Pelea de un perfil en eventos del gym (historial del peleador). */
export type ProfileFight = Omit<FightRow, "profile"> & {
  events: { id: string; title: string; starts_at: string };
};

export type ProfileDetail = CoachWithVideos & { fights: ProfileFight[] };

/** Lista de títulos (uno por línea) de un perfil. */
export function achievementList(p: Pick<CoachRow, "achievements">): string[] {
  return (p.achievements ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}
