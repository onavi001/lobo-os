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
  table_name: "members" | "memberships" | "staff";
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
