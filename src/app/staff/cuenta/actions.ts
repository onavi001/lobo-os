"use server";

import { requireStaff } from "@/lib/auth";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";

export type PasswordState = { error?: string; done?: boolean };

export async function changeOwnPassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH)
    return { error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` };
  if (password !== confirm) return { error: "Las contraseñas no coinciden." };
  if (/^lobo-[a-z0-9]{4}-[a-z0-9]{4}$/.test(password))
    return { error: "Elige una contraseña distinta a la temporal." };

  const { supabase } = await requireStaff({ allowPasswordChange: true });
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[changeOwnPassword]", error);
    if (error.code === "same_password")
      return { error: "La nueva contraseña debe ser distinta a la actual." };
    if (error.code === "weak_password") return { error: "Esa contraseña es muy débil." };
    return { error: "No se pudo cambiar la contraseña." };
  }
  await supabase.rpc("password_changed");
  // La navegación la hace el cliente (ver password-form.tsx).
  return { done: true };
}
