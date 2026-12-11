"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { temporaryPassword } from "@/lib/password";
import { getAdminClient } from "@/lib/supabase/admin";
import { STAFF_ROLES, type StaffRole } from "@/types/db";

/** Si hay `credentials`, se muestran UNA sola vez al admin para que las entregue. */
export type StaffFormState = {
  error?: string;
  values?: { full_name?: string; email?: string; role?: string };
  credentials?: { full_name: string; email: string; password: string };
};

const UUID = /^[0-9a-f-]{36}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BAN_FOREVER = "876000h"; // ~100 años

export async function createStaff(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const full_name = String(formData.get("full_name") ?? "").trim().replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "recepcion") as StaffRole;
  const values = { full_name, email, role };

  if (!full_name) return { error: "Escribe el nombre.", values };
  if (!EMAIL.test(email)) return { error: "Escribe un correo válido.", values };
  if (!STAFF_ROLES.some((r) => r.value === role)) return { error: "Elige un rol.", values };

  const { supabase } = await requireAdmin();
  const password = temporaryPassword();

  // 1) Cuenta de acceso (requiere service role). No se envía correo: la contraseña la entrega el admin.
  const admin = getAdminClient();
  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (authError || !created.user) {
    console.error("[createStaff:auth]", authError);
    if (authError?.code === "email_exists" || authError?.status === 422)
      return { error: "Ya existe una cuenta con ese correo.", values };
    return { error: "No se pudo crear la cuenta.", values };
  }

  // 2) Perfil de staff con la sesión del admin: así la bitácora registra quién la creó.
  const { error } = await supabase
    .from("staff")
    .insert({ user_id: created.user.id, email, full_name, role });
  if (error) {
    console.error("[createStaff:staff]", error);
    await admin.auth.admin.deleteUser(created.user.id); // no dejar una cuenta huérfana
    return { error: "No se pudo crear la cuenta.", values };
  }

  refresh();
  return { credentials: { full_name, email, password } };
}

export async function resetStaffPassword(userId: string): Promise<StaffFormState> {
  if (!UUID.test(userId)) return { error: "Cuenta no válida." };
  const { supabase, staff: me } = await requireAdmin();
  if (userId === me.id) return { error: "Para tu propia cuenta usa “Cambiar contraseña”." };

  const { data: target } = await supabase
    .from("staff")
    .select("full_name, email")
    .eq("user_id", userId)
    .maybeSingle();
  if (!target) return { error: "Cuenta no encontrada." };

  const password = temporaryPassword();
  const { error: authError } = await getAdminClient().auth.admin.updateUserById(userId, {
    password,
  });
  if (authError) {
    console.error("[resetStaffPassword]", authError);
    return { error: "No se pudo restablecer la contraseña." };
  }
  await supabase.from("staff").update({ must_change_password: true }).eq("user_id", userId);

  refresh();
  return { credentials: { full_name: target.full_name, email: target.email, password } };
}

/** Recibe `user_id` y `active` ("true" | "false") en campos ocultos (no `.bind`, ver staff/actions.ts). */
export async function setStaffActive(formData: FormData) {
  const userId = String(formData.get("user_id") ?? "");
  const active = formData.get("active") === "true";
  if (!UUID.test(userId)) return;
  const { supabase, staff: me } = await requireAdmin();
  if (userId === me.id) return; // no desactivarse a sí mismo

  const { error } = await supabase.from("staff").update({ active }).eq("user_id", userId);
  if (error) {
    console.error("[setStaffActive]", error);
    return;
  }
  // Además de perder permisos (RLS), la cuenta no puede volver a iniciar sesión.
  const { error: banError } = await getAdminClient().auth.admin.updateUserById(userId, {
    ban_duration: active ? "none" : BAN_FOREVER,
  });
  if (banError) console.error("[setStaffActive:ban]", banError);
  refresh();
}
