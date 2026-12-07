import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { StaffRole } from "@/types/db";

export type CurrentStaff = {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  must_change_password: boolean;
};

// Una sola consulta por request aunque varias partes de la página la pidan.
const loadSession = cache(async () => {
  // Lo que sigue lee la hora (expiración del token, "hoy" en el gym): debe ocurrir por request,
  // no en el prerender de Cache Components.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { supabase, staff: null, signedIn: false };

  // RLS solo deja ver la tabla staff a cuentas de staff activas.
  const { data: staff } = await supabase
    .from("staff")
    .select("user_id, email, full_name, role, must_change_password")
    .eq("user_id", userId)
    .eq("active", true)
    .maybeSingle();

  const current: CurrentStaff | null = staff && {
    id: staff.user_id,
    email: staff.email,
    full_name: staff.full_name,
    role: staff.role,
    must_change_password: staff.must_change_password,
  };
  return { supabase, signedIn: true, staff: current };
});

/**
 * Verifica que haya una cuenta de staff ACTIVA y devuelve el cliente con su sesión.
 * Llamar en CADA página y server action del staff: el proxy solo es una revisión optimista.
 */
export async function requireStaff(opts: { allowPasswordChange?: boolean } = {}) {
  const { supabase, staff, signedIn } = await loadSession();
  if (!signedIn) redirect("/login");
  if (!staff) redirect("/sin-acceso"); // tiene cuenta pero no es staff o fue desactivada
  if (staff.must_change_password && !opts.allowPasswordChange) redirect("/staff/cuenta");
  return { supabase, staff };
}

export async function requireAdmin() {
  const ctx = await requireStaff();
  if (ctx.staff.role !== "admin") redirect("/staff");
  return ctx;
}

/** Nombres del staff por id, para mostrar quién hizo cada cosa. */
export const getStaffNames = cache(async (): Promise<Map<string, string>> => {
  const { supabase } = await requireStaff({ allowPasswordChange: true });
  const { data } = await supabase.from("staff").select("user_id, full_name");
  return new Map((data ?? []).map((s) => [s.user_id as string, s.full_name as string]));
});
