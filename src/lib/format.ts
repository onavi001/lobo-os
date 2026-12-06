export const GYM_TZ = "America/Mexico_City";

/** Fecha de hoy en el gym, YYYY-MM-DD. */
export function todayMx(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: GYM_TZ }).format(new Date());
}

/** Fecha de calendario (YYYY-MM-DD) → "6 dic 2026". No se convierte de zona horaria. */
export function formatDate(date: string | null): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Timestamp → hora local del gym, "7:05 p.m.". */
export function formatTime(ts: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: GYM_TZ,
  }).format(new Date(ts));
}

/** Timestamp → "6 dic, 7:05 p.m." en hora del gym. */
export function formatDateTime(ts: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: GYM_TZ,
  }).format(new Date(ts));
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(amount);
}

/**
 * Vista previa de la fecha fin: un mes calendario, inclusiva.
 * Debe coincidir con `public.period_end` en SQL (la base es la fuente de verdad).
 */
export function periodEnd(start: string): string {
  const [y, m, d] = start.split("-").map(Number);
  const lastDayNextMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const end = new Date(Date.UTC(y, m, Math.min(d, lastDayNextMonth)));
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
}

export function daysLabel(days: number | null): string {
  if (days === null) return "Sin pagos";
  if (days < 0) return `Venció hace ${-days} ${-days === 1 ? "día" : "días"}`;
  if (days === 0) return "Vence hoy";
  return `${days} ${days === 1 ? "día" : "días"}`;
}
