import { GYM_TZ } from "@/lib/format";

export const GYM_NAME = "LOBO MMA";

/** "15 de diciembre" (fecha de calendario, sin conversión de zona horaria). */
function longDate(date: string): string {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function greetingName(fullName: string): string {
  const name = fullName.trim().split(/\s+/)[0];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

/** Bienvenida con el código de socio. En WhatsApp, *texto* se ve en negritas. */
export function welcomeMessage(m: { full_name: string; member_code: string }): string {
  return [
    `¡Hola ${greetingName(m.full_name)}! Te damos la bienvenida a ${GYM_NAME}.`,
    `Tu código de socio es: *${m.member_code}*`,
    "Cada vez que vengas, escríbelo en la pantalla de entrada de recepción (o escanea tu QR) para registrar tu asistencia. Es personal, no lo compartas.",
    "¡Nos vemos en el entrenamiento!",
  ].join("\n\n");
}

/** Mensaje sugerido según la situación del socio. La recepcionista puede editarlo antes de enviar. */
export function reminderMessage(m: {
  full_name: string;
  current_end_date: string | null;
  days_remaining: number | null;
}): string {
  const hello = `Hola ${greetingName(m.full_name)}`;
  const d = m.days_remaining;

  if (!m.current_end_date || d === null)
    return `${hello}, te esperamos en ${GYM_NAME}. Pasa a recepción para activar tu mensualidad.`;

  const date = longDate(m.current_end_date);
  if (d < 0)
    return `${hello}, tu mensualidad en ${GYM_NAME} venció el ${date} (hace ${plural(-d, "día", "días")}). Pasa a recepción para renovarla y seguir entrenando. ¡Te esperamos!`;

  const when =
    d === 0 ? "vence hoy" : d === 1 ? `vence mañana, ${date}` : `vence el ${date} (faltan ${plural(d, "día", "días")})`;
  return `${hello}, te recordamos que tu mensualidad en ${GYM_NAME} ${when}. Puedes renovarla en recepción. ¡Nos vemos en el entrenamiento!`;
}

/**
 * Número para wa.me: solo dígitos con código de país. Los números de 10 dígitos se asumen de México (+52).
 * Devuelve null si no parece un número válido.
 */
export function whatsappNumber(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `52${digits}`;
  if (digits.length === 12 && digits.startsWith("52")) return digits;
  if (digits.length === 13 && digits.startsWith("521")) return `52${digits.slice(3)}`;
  if (phone.trim().startsWith("+") && digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

export function whatsappUrl(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** "hace 2 días", "hoy", "ayer" respecto a la fecha del gym. */
export function relativeDay(ts: string, today: string): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: GYM_TZ }).format(new Date(ts));
  const diff = Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000,
  );
  if (diff <= 0) return "hoy";
  if (diff === 1) return "ayer";
  return `hace ${diff} días`;
}
