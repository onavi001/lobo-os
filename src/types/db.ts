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
};

export type CheckinRow = {
  id: string;
  member_id: string;
  checked_at: string;
  result: CheckinResult;
  days_overdue: number | null;
  resolved_at: string | null;
  renewal_membership_id: string | null;
};
