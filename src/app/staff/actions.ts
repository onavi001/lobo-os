"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { GYM_NAME } from "@/lib/reminders";
import { PAYMENT_METHODS, type PaymentMethod, type ReminderKind } from "@/types/db";

/**
 * `values` devuelve lo que se envió cuando hay error: React limpia el formulario después de
 * cada envío y sin esto se perdería lo escrito.
 */
export type FormState = { error?: string; values?: Record<string, string> };

const UUID = /^[0-9a-f-]{36}$/i;
const CODE = /^[0-9A-Z]{4,12}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function fail(error: string, formData: FormData): FormState {
  const values: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string" && !k.startsWith("$ACTION")) values[k] = v;
  });
  return { error, values };
}

// ── Alertas de check-in ─────────────────────────────────────

// Los ids viajan en campos ocultos del formulario y no con `.bind(null, id)`: en Next 16.5, un
// formulario enviado antes de que la página termine de cargar con una acción de argumentos ligados
// deja la página en "Cargando…" y el servidor en un bucle.
export async function resolveCheckin(formData: FormData) {
  const checkinId = String(formData.get("checkin_id") ?? "");
  const result = String(formData.get("result") ?? "");
  if (!UUID.test(checkinId)) return;
  if (result !== "autorizada_por_recepcion" && result !== "rechazada") return;

  const { supabase } = await requireStaff();
  const { error } = await supabase.rpc("resolve_checkin", {
    p_checkin_id: checkinId,
    p_result: result,
  });
  if (error) console.error("[resolveCheckin]", error);
  refresh();
}

// ── Socios ──────────────────────────────────────────────────

type MemberFields = { full_name: string; phone: string | null; email: string | null };

function readMember(formData: FormData): { error: string } | { data: MemberFields } {
  const full_name = text(formData, "full_name").replace(/\s+/g, " ");
  const phone = text(formData, "phone").replace(/[^\d+]/g, "") || null;
  const email = text(formData, "email").toLowerCase() || null;
  if (!full_name) return { error: "El nombre es obligatorio." };
  if (phone && phone.replace("+", "").length < 10)
    return { error: "El teléfono debe tener al menos 10 dígitos." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "El correo no es válido." };
  return { data: { full_name, phone, email } };
}

export async function createMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = readMember(formData);
  if ("error" in parsed) return fail(parsed.error, formData);

  const { supabase } = await requireStaff();
  const { data, error } = await supabase.from("members").insert(parsed.data).select("id").single();
  if (error) {
    console.error("[createMember]", error);
    return fail("No se pudo guardar el socio.", formData);
  }
  redirect(`/staff/socios/${data.id}`);
}

export async function updateMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const memberId = String(formData.get("member_id") ?? "");
  if (!UUID.test(memberId)) return fail("Socio no válido.", formData);
  const parsed = readMember(formData);
  if ("error" in parsed) return fail(parsed.error, formData);

  const member_code = text(formData, "member_code").replace(/\s/g, "").toUpperCase();
  if (!CODE.test(member_code))
    return fail("El código debe tener de 4 a 12 letras o números.", formData);
  const active = formData.get("active") === "on";

  const { supabase } = await requireStaff();
  const { error } = await supabase
    .from("members")
    .update({ ...parsed.data, member_code, active })
    .eq("id", memberId);
  if (error) {
    console.error("[updateMember]", error);
    if (error.code === "23505") return fail("Ese código ya lo tiene otro socio.", formData);
    return fail("No se pudo guardar el socio.", formData);
  }
  refresh();
  return {};
}

// ── Pagos / renovación ──────────────────────────────────────

export async function renewMembership(_prev: FormState, formData: FormData): Promise<FormState> {
  const memberId = String(formData.get("member_id") ?? "");
  const rawCheckin = String(formData.get("checkin_id") ?? "");
  const checkinId = UUID.test(rawCheckin) ? rawCheckin : null;
  if (!UUID.test(memberId)) return fail("Socio no válido.", formData);

  const amount = Number(text(formData, "amount"));
  if (!Number.isFinite(amount) || amount < 0 || amount > 100000)
    return fail("Escribe un monto válido.", formData);

  const method = text(formData, "payment_method") as PaymentMethod;
  if (!PAYMENT_METHODS.some((m) => m.value === method))
    return fail("Elige el método de pago.", formData);

  const start = text(formData, "start_date");
  if (start && !DATE.test(start)) return fail("Fecha de inicio no válida.", formData);

  const { supabase } = await requireStaff();
  const { error } = await supabase.rpc("renew_membership", {
    p_member_id: memberId,
    p_amount: Math.round(amount * 100) / 100,
    p_payment_method: method,
    p_start_date: start || null,
    p_notes: text(formData, "notes") || null,
    p_checkin_id: checkinId,
  });
  if (error) {
    console.error("[renewMembership]", error);
    return fail("No se pudo registrar el pago.", formData);
  }
  redirect(checkinId ? "/staff" : `/staff/socios/${memberId}`);
}

// ── Recordatorios ───────────────────────────────────────────

export type ReminderState = { error?: string; sentTo?: string };

function cleanMessage(raw: unknown): string {
  // Los formularios envían los saltos de línea como \r\n; se guardan como \n.
  return String(raw ?? "").replace(/\r\n?/g, "\n").trim().slice(0, 1000);
}

async function memberForReminder(memberId: string) {
  const { supabase } = await requireStaff();
  const { data } = await supabase
    .from("member_status")
    .select("id, email, current_end_date, days_remaining")
    .eq("id", memberId)
    .maybeSingle<{ id: string; email: string | null; current_end_date: string | null; days_remaining: number | null }>();
  return { supabase, member: data };
}

/**
 * WhatsApp: el navegador abre el chat con el mensaje listo; aquí solo se registra quién lo hizo.
 * (La app no puede confirmar que la recepcionista tocó "Enviar" en WhatsApp.)
 */
export async function logWhatsappReminder(
  memberId: string,
  message: string,
  kind: ReminderKind = "renovacion",
) {
  const text = cleanMessage(message);
  if (!UUID.test(memberId) || !text || (kind !== "renovacion" && kind !== "bienvenida")) return;
  const { supabase, member } = await memberForReminder(memberId);
  if (!member) return;
  const { error } = await supabase.from("reminders").insert({
    member_id: memberId,
    channel: "whatsapp",
    kind,
    end_date: member.current_end_date,
    days_remaining: member.days_remaining,
    message: text,
  });
  if (error) console.error("[logWhatsappReminder]", error);
  refresh();
}

export async function sendEmailReminder(_prev: ReminderState, formData: FormData): Promise<ReminderState> {
  const memberId = String(formData.get("member_id") ?? "");
  const text = cleanMessage(formData.get("message"));
  if (!UUID.test(memberId)) return { error: "Socio no válido." };
  if (!text) return { error: "Escribe el mensaje." };

  const { supabase, member } = await memberForReminder(memberId);
  if (!member) return { error: "Socio no encontrado." };
  if (!member.email) return { error: "El socio no tiene correo registrado." };

  try {
    await sendEmail({ to: member.email, subject: `Tu mensualidad en ${GYM_NAME}`, text });
  } catch (err) {
    console.error("[sendEmailReminder]", err);
    return { error: "No se pudo enviar el correo. Revisa la configuración del correo del gym." };
  }

  const { error } = await supabase.from("reminders").insert({
    member_id: memberId,
    channel: "correo",
    end_date: member.current_end_date,
    days_remaining: member.days_remaining,
    message: text,
  });
  if (error) console.error("[sendEmailReminder:log]", error);
  refresh();
  return { sentTo: member.email };
}
